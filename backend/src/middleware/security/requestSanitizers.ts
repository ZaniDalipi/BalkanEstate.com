import hpp from 'hpp';
import { Request, Response, NextFunction } from 'express';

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
 * MongoDB Query Sanitization
 * Custom implementation that prevents NoSQL injection attacks
 * without modifying read-only Express properties
 */
const sanitizeNoSQLInjection = (obj: any, path = ''): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (typeof obj === 'string') {
    // Check for MongoDB operators in string values
    if (obj.includes('$') && /\$[a-zA-Z]/.test(obj)) {
      return obj.replace(/\$/g, '_');
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item, index) => sanitizeNoSQLInjection(item, `${path}[${index}]`));
  }

  if (typeof obj === 'object') {
    const sanitized: Record<string, any> = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        // Block keys starting with $ (MongoDB operators)
        if (key.startsWith('$')) {
          sanitized[`_${key.slice(1)}`] = sanitizeNoSQLInjection(obj[key], `${path}.${key}`);
        } else {
          sanitized[key] = sanitizeNoSQLInjection(obj[key], `${path}.${key}`);
        }
      }
    }
    return sanitized;
  }

  return obj;
};

export const mongoSanitization = (req: Request, _res: Response, next: NextFunction): void => {
  // Sanitize request body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeNoSQLInjection(req.body, 'body');
  }
  // Sanitize query parameters to prevent operator injection via ?key[$gt]=
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeNoSQLInjection({ ...req.query }, 'query');
    for (const key of Object.keys(req.query)) {
      (req.query as any)[key] = sanitizedQuery[key];
    }
  }
  next();
};

/** Renames every `$…` key at any depth; values, `$` signs included, stay as they are. */
const renameOperatorKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(renameOperatorKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key.startsWith('$') ? `_${key.slice(1)}` : key, renameOperatorKeys(item)]),
  );
};

/**
 * Keeps MongoDB operators out of a request body: `{ "email": { "$gt": "" } }`
 * must not reach a query. Runs after the body parsers, because before them
 * there is no body yet (`mongoSanitization` runs that early and so only ever
 * sees the query). Only keys are changed: a password may well contain `$a`.
 */
export const bodyOperatorSanitizer = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body && typeof req.body === 'object') req.body = renameOperatorKeys(req.body);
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
