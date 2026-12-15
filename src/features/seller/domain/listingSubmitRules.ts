/**
 * Rules applied when a listing is sent: the seller's listing allowance, when
 * the distances need working out again, and reading the server's refusal.
 */
import type { Property } from '@/src/shared/types';
import type { SubscriptionPlan } from '@/src/shared/types/user.types';
import { PLAN_LISTING_LIMITS } from '@/src/shared/utils/subscriptionHelpers';
import type { ListingDistances } from './listingPayload';

/** Free sellers may keep this many listings active. */
const FREE_LISTING_LIMIT = 3;
/** A pro plan's monthly allowance when neither the subscription nor the plan says. */
const DEFAULT_MONTHLY_ALLOWANCE = 20;
/** Distances this far or further mean "not found". */
const NO_DISTANCE_KM = 999;

const PRO_TIERS = new Set(['pro', 'agency_agent', 'agency_owner']);

/** The parts of the seller's account the allowance reads. */
export interface ListingAllowanceUser {
    subscriptionPlan?: string;
    subscription?: {
        tier?: string;
        plan?: string;
        listingsLimit?: number;
        monthResetDate?: unknown;
        listingsCreatedThisMonth?: number;
        activeListingsCount?: number;
    };
}

/**
 * Whether a new listing would go over the seller's allowance. Mirrors the
 * server: a pro plan counts the listings created this calendar month (none
 * yet when the month has turned since the last reset); free counts the active
 * listings.
 */
export const listingLimitReached = (user: ListingAllowanceUser, now: Date): boolean => {
    const sub = user.subscription;
    const tier = sub?.tier || 'free';
    const plan = (user.subscriptionPlan || sub?.plan) as SubscriptionPlan | undefined;

    if (plan && PRO_TIERS.has(tier)) {
        const allowance = sub?.listingsLimit || PLAN_LISTING_LIMITS[plan] || DEFAULT_MONTHLY_ALLOWANCE;
        const resetAt = sub?.monthResetDate ? new Date(sub.monthResetDate as string) : undefined;
        const isNewMonth = !resetAt
            || now.getMonth() !== resetAt.getMonth()
            || now.getFullYear() !== resetAt.getFullYear();
        const createdThisMonth = isNewMonth ? 0 : (sub?.listingsCreatedThisMonth || 0);
        return createdThisMonth >= allowance;
    }

    const freeLimit = sub?.listingsLimit || FREE_LISTING_LIMIT;
    return (sub?.activeListingsCount || 0) >= freeLimit;
};

/** Where the listing is; a pin moved by more than ~10 m counts as moved. */
export interface ListingPlace {
    address: string;
    city: string;
    country: string;
    lat: number;
    lng: number;
}

/** A new listing, or an edit whose address or pin changed, needs its distances worked out. */
export const placeChanged = (before: Property | null, place: ListingPlace): boolean =>
    !before
    || before.address !== place.address
    || before.city !== place.city
    || before.country !== place.country
    || Math.abs((before.lat || 0) - place.lat) > 0.0001
    || Math.abs((before.lng || 0) - place.lng) > 0.0001;

/** The distances worth keeping: "not found" (999 km or more) is left out. */
export const usableDistances = (found: Required<Record<keyof ListingDistances, number>>): ListingDistances => {
    const keep = (km: number) => (km < NO_DISTANCE_KM ? km : undefined);
    return {
        distanceToCenter: keep(found.distanceToCenter),
        distanceToSea: keep(found.distanceToSea),
        distanceToSchool: keep(found.distanceToSchool),
        distanceToHospital: keep(found.distanceToHospital),
    };
};

/** The distances an edited listing already has. */
export const distancesOf = (property: Property): ListingDistances => ({
    distanceToCenter: property.distanceToCenter,
    distanceToSea: property.distanceToSea,
    distanceToSchool: property.distanceToSchool,
    distanceToHospital: property.distanceToHospital,
});

/** A refusal from the server, as the http client reports it. */
export interface ListingRefusal {
    code?: string;
    message?: string;
    details?: {
        errors?: unknown;
        created?: number;
        monthlyAllowance?: number;
    };
}

/** One rejected field. */
export interface FieldFailure {
    field?: string;
    message?: string;
}

/** The rejected fields, when the server named any. */
export const fieldFailuresOf = (err: ListingRefusal): FieldFailure[] =>
    (Array.isArray(err.details?.errors) ? err.details.errors as FieldFailure[] : []);

/**
 * What to tell the seller: the rejected fields one per line ("field: why"),
 * or the server's message. A bare "Validation failed" told the seller nothing
 * about which field to fix.
 */
export const refusalMessage = (err: ListingRefusal, failures: FieldFailure[], fallback: string): string =>
    failures.length > 0
        ? failures
            .map(({ field, message }) => (field ? `${field}: ${message}` : message))
            .filter(Boolean)
            .join('\n')
        : err.message || fallback;

/** The "used N of M this month" counts, when the server sent both. */
export const monthlyLimitCounts = (err: ListingRefusal): { used: number; limit: number } | null => {
    const used = err.details?.created ?? err.details?.monthlyAllowance;
    const limit = err.details?.monthlyAllowance;
    return used != null && limit != null ? { used, limit } : null;
};
