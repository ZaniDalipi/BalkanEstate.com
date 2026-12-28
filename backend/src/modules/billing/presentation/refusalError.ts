import { AppError } from '../../../shared/http';
import type { ListingRefusal } from '../domain/listingRefusal';

/** A refused place as the error every endpoint answers with. */
export const refusalError = ({ code, message, details }: ListingRefusal): AppError => new AppError(403, code, message, undefined, details);
