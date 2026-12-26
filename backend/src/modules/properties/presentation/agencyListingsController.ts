import type { Request, Response } from 'express';
import { query } from 'express-validator';
import { propertyLogger } from '../../../utils/logger';
import { getParam } from '../../../utils/validateParams';
import { listAgencyListings } from '../application/agencyListings';
import { AGENCY_LISTING_SORTS } from '../domain/agencyListingSearch';
import { numberWithin, oneOf, text } from '../domain/queryValues';
import { PUBLIC_STATUSES } from '../domain/searchConditions';
import { askedOf } from './listingQuery';

/** Checks the query of `getAgencyListings`; a value that cannot be used is left out. */
export const agencyListingQuery = [
  query('status').customSanitizer(oneOf(PUBLIC_STATUSES)),
  query('listingType').customSanitizer(oneOf(['sale', 'rent'])),
  query('sortBy').customSanitizer(oneOf(AGENCY_LISTING_SORTS)),
  ...['query', 'propertyType'].map((name) => query(name).customSanitizer(text)),
  ...['minPrice', 'maxPrice', 'beds'].map((name) => query(name).customSanitizer(numberWithin(0, 1e12))),
  ...['page', 'limit'].map((name) => query(name).customSanitizer(numberWithin(1, 1e6))),
];

/**
 * GET /api/agencies/:id/listings?status=active|sold|rented&listingType=sale|rent&page=1&limit=20
 *   &query=…&propertyType=…&minPrice=…&maxPrice=…&beds=…&sortBy=price_asc|price_desc|area_desc
 *
 * Public. Newest first unless `sortBy` says otherwise.
 */
export const getAgencyListings = async (req: Request, res: Response): Promise<void> => {
  try {
    const answer = await listAgencyListings(getParam(req, 'id'), askedOf(req));
    if (!answer) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }
    res.json(answer);
  } catch (error) {
    propertyLogger.error('Get agency listings error:', error);
    res.status(500).json({ message: 'Error fetching agency listings' });
  }
};
