import type { Property } from '@/src/shared/types';
import type { ApiDate, PropertyDTO, PropertySellerDTO } from '@/backend/src/contracts/property';

/** A date as the API sends it: an ISO string (or, from older code paths, epoch ms). */
export type DateLike = ApiDate;

/** The seller as the API populates it on a listing (`sellerId` is the populated user): the API contract's. */
export type PropertySellerRecord = PropertySellerDTO;

/**
 * A listing as the API returns it: the API contract's `PropertyDTO` (Mongo's `_id`,
 * the populated seller in `sellerId`, dates as strings). Every field may be missing:
 * the same mapper also reads partial rows (an imported draft's preview, a market page row).
 */
export type PropertyRecord = PropertyDTO;

/**
 * Compile-time check: every field of the client `Property` is in the contract,
 * except `seller`, which the mapper builds from `sellerId`. A new client field
 * without a contract field fails the type-check here.
 */
type MissingFromContract = Exclude<keyof Property, keyof PropertyDTO | 'seller'>;
const contractCoversProperty: [MissingFromContract] extends [never] ? true : MissingFromContract = true;
void contractCoversProperty;

/** The body sent to create or update a listing. */
export type PropertyPayload = Record<string, unknown>;
