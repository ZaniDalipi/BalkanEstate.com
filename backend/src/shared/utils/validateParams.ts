import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { resolveId } from './idObfuscation';
import { OBJECT_ID_PATTERN } from '../../contracts/ids';

/**
 * Extract a route param as a string.
 * Express types req.params values as string | string[]; this narrows to string.
 */
export const getParam = (req: Request, name: string): string => {
  return req.params[name] as string;
};

/**
 * Validate that a string is a valid MongoDB ObjectId.
 */
export const isValidObjectId = (id: string): boolean => {
  return mongoose.Types.ObjectId.isValid(id) && OBJECT_ID_PATTERN.test(id);
};

/**
 * Extract a route param and validate it as a MongoDB ObjectId.
 * Accepts both raw 24-char hex ObjectIds and obfuscated encoded IDs.
 * Returns the raw hex ObjectId if valid, or sends a 400 response and returns null.
 */
export const getObjectIdParam = (
  req: Request,
  res: Response,
  name: string
): string | null => {
  const value = req.params[name] as string;
  if (!value) {
    res.status(400).json({ message: `Invalid ${name} format` });
    return null;
  }

  // Try resolving: supports raw hex, encoded base64url, and slug suffixes
  const resolved = resolveId(value);
  if (resolved && isValidObjectId(resolved)) {
    return resolved;
  }

  res.status(400).json({ message: `Invalid ${name} format` });
  return null;
};

/** Longest city or country name accepted in a URL ("Bosnia and Herzegovina" is 22). */
export const MAX_PLACE_NAME_LENGTH = 80;

/**
 * A city or country name: letters in any script, with spaces, hyphens,
 * apostrophes and dots between them ("Herceg Novi", "Bosnia and Herzegovina").
 */
export const isValidPlaceName = (value: unknown): value is string =>
  typeof value === 'string' &&
  value.trim().length > 0 &&
  value.length <= MAX_PLACE_NAME_LENGTH &&
  /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(value);

/**
 * Extract a route param and validate it as a place name.
 * Returns the trimmed name, or sends a 400 response and returns null.
 */
export const getPlaceParam = (req: Request, res: Response, name: string): string | null => {
  const value = req.params[name];
  if (!isValidPlaceName(value)) {
    res.status(400).json({ success: false, message: `Invalid ${name}` });
    return null;
  }
  return value.trim();
};
