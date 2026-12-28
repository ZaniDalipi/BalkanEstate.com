import Property, { type IProperty } from '../../../models/Property';
import User from '../../../models/User';
import { reserveOnlineAgain, type Reservation } from '../../billing';

type Rented = Pick<IProperty, '_id' | 'sellerId' | 'price' | 'rentPeriod' | 'rentedAt' | 'rentedUntil' | 'currentTenantName' | 'currentRentalNotes'>
  & { status?: string; createdAsRole?: string };

const PER_MONTH: Record<string, number> = { weekly: 4.33, daily: 30 };

const pastRental = (listing: Rented, endDate: Date) => ({
  startDate: listing.rentedAt, endDate, monthlyRent: listing.price * (PER_MONTH[listing.rentPeriod ?? ''] ?? 1),
  ...(listing.currentTenantName ? { tenantName: listing.currentTenantName } : {}), ...(listing.currentRentalNotes ? { notes: listing.currentRentalNotes } : {}),
});

const close = async (listing: Rented, status: Record<string, unknown>, endDate: Date): Promise<void> => {
  const { modifiedCount } = await Property.updateOne({ _id: listing._id, status: 'rented' }, {
    $set: status,
    $unset: { rentedAt: 1, rentedUntil: 1, currentTenantName: 1, currentRentalNotes: 1 },
    ...(listing.rentedAt ? { $push: { rentalHistory: pastRental(listing, endDate) } } : {}),
  });
  if (modifiedCount === 1) await User.updateOne({ _id: listing.sellerId }, { $inc: { listingsCount: 1 } });
};

/** The owner says it is available again. Refused while there is no place for it. */
export const makeAvailable = async (listing: Rented, availableFrom: Date): Promise<Reservation> => {
  const place = await reserveOnlineAgain(listing);
  if (place.ok === false) return place;
  try {
    await close(listing, { status: 'active', availableFrom }, new Date());
  } catch (error) {
    await place.release();
    throw error;
  }
  await place.keep();
  return place;
};

/**
 * The rental period is over. It goes online by itself if there is a place for
 * it; if not, it stays with the owner, hidden, and comes back with a plan.
 */
export const endPassedRental = async (listing: Rented, now = new Date()): Promise<'online' | 'hidden'> => {
  const place = await reserveOnlineAgain(listing);
  const endDate = listing.rentedUntil ?? now;
  if (place.ok === false) {
    await close(listing, { status: 'draft', availableFrom: now, planHiddenAt: now, planHiddenStatus: 'active' }, endDate);
    return 'hidden';
  }
  await close(listing, { status: 'active', availableFrom: now }, endDate);
  await place.keep();
  return 'online';
};
