import hpp from 'hpp';
import { Request, Response, NextFunction } from 'express';
import { apiLogger } from '../../infrastructure/logging/logger';

/**
 * HPP (HTTP Parameter Pollution) Protection
 */
export const hppProtection = hpp({
  whitelist: [
    // Allow array parameters for filtering
    'tags',
    'amenities',
    'features',
    'images',
    'propertyTypes',
    'languages',
  ],
});

/**
 * Express 5 parses `req.query` again on every read, so whatever a middleware
 * writes into it is lost. This keeps one parsed copy for the whole request;
 * without it the parameter-pollution and operator checks below do nothing.
 */
export const stableQuery = (req: Request, _res: Response, next: NextFunction): void => {
  Object.defineProperty(req, 'query', { value: { ...req.query }, writable: true, configurable: true, enumerable: true });
  next();
};

/** Keys that would reach into an object's prototype when a body is merged or spread. */
const PROTOTYPE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Renames every `$…` key at any depth and drops prototype keys. Values stay as
 * they are: a password may contain "$a" and a feed setting is a JSONPath.
 */
const cleanKeys = (value: unknown, onOperator: () => void): unknown => {
  if (Array.isArray(value)) return value.map((item) => cleanKeys(item, onOperator));
  if (value === null || typeof value !== 'object') return value;
  const clean: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (PROTOTYPE_KEYS.has(key)) { onOperator(); continue; }
    if (key.startsWith('$')) onOperator();
    clean[key.startsWith('$') ? `_${key.slice(1)}` : key] = cleanKeys(item, onOperator);
  }
  return clean;
};

/**
 * Keeps MongoDB operators out of the body and the query: `{ "email": { "$gt": "" } }`
 * must not reach a filter. Runs after the body parsers — before them there is
 * no body yet.
 */
export const mongoSanitization = (req: Request, _res: Response, next: NextFunction): void => {
  let found = false;
  const onOperator = () => { found = true; };
  if (req.body && typeof req.body === 'object') req.body = cleanKeys(req.body, onOperator);
  if (req.query && typeof req.query === 'object') {
    const clean = cleanKeys({ ...req.query }, onOperator);
    Object.defineProperty(req, 'query', { value: clean, writable: true, configurable: true, enumerable: true });
  }
  if (found) apiLogger.warn(`[SECURITY] Operator keys removed from a request | IP: ${req.ip} | Path: ${req.path} | Method: ${req.method}`);
  next();
};

/**
 * XSS Sanitization middleware
 * Sanitizes user input to prevent XSS attacks
 */
export const xssSanitizer = (req: Request, _res: Response, next: NextFunction): void => {
  // Fields that should NOT be sanitized (contain URLs, special content, or user text)
  const skipFields = new Set([
    'password', 'currentPassword', 'newPassword',
    'url', 'imageUrl', 'previewUrl', 'floorplanUrl', 'tourUrl',
    'virtualTour360Url', 'avatarUrl', 'publicId', 'images',
    'text', 'message', 'description', 'title', 'name', 'content', 'excerpt', // User-facing text fields - React handles XSS escaping
    // Residence explorer plain-text fields, rendered only as React text (never
    // as HTML). Escaping them stored "Owner's view" as "Owner&#x27;s view",
    // which React then displayed literally.
    'label', 'viewName', 'unitNumber', 'unitType', 'orientation', 'viewType', 'note',
    'bodyTemplate', 'footerHtml', 'headerHtml', 'subject', 'preheaderText', 'headerGradient', // Email template fields - contain intentional HTML edited by admins
    // Listing-feed setup: machine data the server parses and never renders —
    // a pasted JSON sample, the feed's settings (JSONPaths like $['a']['b'],
    // selectors like a[href*="x"]) and its field map. Escaping their quotes
    // made every pasted sample "Invalid JSON" and broke saved paths.
    'sampleJson', 'inlineJson', 'adapterConfig', 'fieldMap',
  ]);

  // Recursive function to sanitize strings
  const sanitize = (obj: any, key?: string): any => {
    // Skip fields that contain URLs or sensitive data
    if (key && skipFields.has(key)) {
      return obj;
    }

    if (typeof obj === 'string') {
      // Don't sanitize strings that look like URLs
      if (obj.startsWith('http://') || obj.startsWith('https://') || obj.startsWith('data:')) {
        return obj;
      }
      return obj
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/`/g, '&#96;');
      // Note: Removed slash replacement as it breaks URLs and is not needed for XSS prevention
    }
    if (Array.isArray(obj)) {
      return obj.map((item) => sanitize(item, key));
    }
    if (obj !== null && typeof obj === 'object') {
      const sanitized: Record<string, any> = {};
      for (const objKey in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, objKey)) {
          sanitized[objKey] = sanitize(obj[objKey], objKey);
        }
      }
      return sanitized;
    }
    return obj;
  };

  // Only sanitize body - query and params are read-only in newer Express
  if (req.body) {
    req.body = sanitize(req.body);
  }

  next();
};
