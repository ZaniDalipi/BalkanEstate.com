import { Request, Response } from 'express';
import Property from '../infrastructure/models/Property';
import PriceHistory from '../infrastructure/models/PriceHistory';
import { getSeasonalAirQuality, AirQualityUnavailableError, getSurroundingsWithin, SurroundingsUnavailableError } from '../../geo';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { encodeId } from '../../../shared/utils/idObfuscation';
import { AREA_RADII_KM, MIN_NEIGHBOURS, MAX_NEIGHBOURS, boundingBox, distanceMeters, basisFor, fallbackTypesFor, normalizePrice, valueOf, toNeighbour, buildTrend, buildStats, pricePerSqm, type AreaListing } from '../domain/areaPricesService';
import { buildZoneDynamics } from '../domain/zoneDynamicsService';
import { hasUsableLocation } from '../../../shared/utils/coordinates';

// @desc    Get price history for a property
// @route   GET /api/properties/:id/price-history
// @access  Public
export const getPropertyPriceHistory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const property = await Property.findById(id)
      .select('price originalPrice priceReducedAt priceIntervals sqft createdAt listingType rentPeriod status soldAt')
      .lean();

    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    const rawHistory = await PriceHistory.find({ propertyId: id })
      .sort({ changedAt: 1 })
      .lean();

    // lean() returns _id (ObjectId); map to id string so the frontend type is satisfied
    const history = rawHistory.map((h) => ({
      id: String(h._id),
      propertyId: String(h.propertyId),
      price: h.price,
      previousPrice: h.previousPrice,
      changeType: h.changeType,
      percentageChange: h.percentageChange,
      changedAt: (h.changedAt as Date).toISOString(),
    }));

    // IProperty has all these fields; the .select() limits what lean() returns,
    // so cast to the known subset rather than using any.
    const p = property as typeof property & {
      originalPrice?: number;
      priceReducedAt?: Date;
      priceIntervals?: Array<{ price: number; startDate: Date; endDate?: Date; label?: string }>;
      sqft: number;
      listingType: string;
      rentPeriod?: string;
    };

    res.json({
      history,
      currentPrice: p.price,
      originalPrice: p.originalPrice,
      priceReducedAt: p.priceReducedAt ? p.priceReducedAt.toISOString() : undefined,
      priceIntervals: p.priceIntervals ?? [],
      sqft: p.sqft,
      createdAt: p.createdAt ? (p.createdAt as Date).toISOString() : undefined,
      listingType: p.listingType,
      rentPeriod: p.rentPeriod,
      status: p.status,
    });
  } catch (error: unknown) {
    propertyLogger.error('Get price history error:', error);
    res.status(500).json({ message: 'Error fetching price history' });
  }
};

// @desc    Seasonal air quality (European AQI, PM2.5) at a property's location
// @route   GET /api/properties/:id/air-quality
// @access  Public
export const getPropertyAirQuality = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const property = await Property.findById(id).select('lat lng').lean();
    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    const { lat, lng } = property as { lat?: number; lng?: number };
    if (!hasUsableLocation(lat, lng)) {
      res.json({ status: 'no-location' });
      return;
    }

    const report = await getSeasonalAirQuality(lat as number, lng as number);
    if (report.seasons.every((s) => s.aqi === null && s.pm25 === null)) {
      res.json({ status: 'no-data' });
      return;
    }
    res.json({ status: 'ok', seasons: report.seasons });
  } catch (error: unknown) {
    if (error instanceof AirQualityUnavailableError) {
      res.status(503).json({ message: 'Air quality data is temporarily unavailable' });
      return;
    }
    propertyLogger.error('Get air quality error:', error);
    res.status(500).json({ message: 'Error fetching air quality' });
  }
};

// @desc    Estimated noise (day/night) and street traffic around a property,
//          from OpenStreetMap roads, railways, airports and nightlife
// @route   GET /api/properties/:id/surroundings
// @access  Public
export const getPropertySurroundings = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const property = await Property.findById(id).select('lat lng').lean();
    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    const { lat, lng } = property as { lat?: number; lng?: number };
    if (!hasUsableLocation(lat, lng)) {
      res.json({ status: 'no-location' });
      return;
    }

    const lookup = await getSurroundingsWithin(lat as number, lng as number);
    if (lookup.status === 'pending') {
      // Still being looked up; the page asks again shortly.
      res.set('Retry-After', '2');
      res.json({ status: 'pending' });
      return;
    }
    res.json({ status: 'ok', ...lookup.report });
  } catch (error: unknown) {
    if (error instanceof SurroundingsUnavailableError) {
      res.status(503).json({ message: 'Noise and traffic data is temporarily unavailable' });
      return;
    }
    propertyLogger.error('Get surroundings error:', error);
    res.status(500).json({ message: 'Error fetching surroundings' });
  }
};

// @desc    Prices of the homes around a property: nearby listings, recent
//          sales and the area's €/m² trend
// @route   GET /api/properties/:id/area-prices
// @access  Public
export const getAreaPrices = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const subject = await Property.findById(id)
      .select('lat lng price sqft listingType propertyType rentPeriod')
      .lean();

    if (!subject) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    const basis = basisFor(subject.listingType, subject.rentPeriod);
    const closedStatus = basis.listingType === 'rent' ? 'rented' : 'sold';
    const subjectPrice = normalizePrice(subject.price, subject.rentPeriod, basis);
    const subjectValue = valueOf(subjectPrice, subject.sqft, basis);
    const hasLocation = Number.isFinite(subject.lat) && Number.isFinite(subject.lng);

    const findWithin = async (radiusKm: number, types: string[] | null): Promise<AreaListing[]> => {
      const box = boundingBox(subject.lat, subject.lng, radiusKm);
      const filter: Record<string, unknown> = {
        _id: { $ne: subject._id },
        listingType: basis.listingType,
        status: { $in: ['active', closedStatus] },
        price: { $gt: 0 },
        lat: { $gte: box.minLat, $lte: box.maxLat },
        lng: { $gte: box.minLng, $lte: box.maxLng },
        // Villas an admin has not approved are not public anywhere else either.
        villaApprovalStatus: { $nin: ['pending', 'rejected'] },
      };
      if (types) filter.propertyType = { $in: types };
      // Like with like: nightly lets against nightly lets, monthly and weekly
      // lets against each other (an unset period is monthly).
      if (basis.rentUnit) filter.rentPeriod = basis.rentUnit === 'night' ? 'daily' : { $ne: 'daily' };

      const rows = (await Property.find(filter)
        // Only the rent and start of past lets — never tenant names or notes.
        .select('title address city price sqft beds propertyType status lat lng imageUrl createdAt soldAt rentedAt rentPeriod rentalHistory.startDate rentalHistory.monthlyRent')
        .limit(500)
        .lean()) as unknown as AreaListing[];

      // The box's corners reach past the radius; keep the circle. Rows without
      // usable coordinates are dropped too — the map cannot place them.
      return rows.filter((r) =>
        Number.isFinite(r.lat) && Number.isFinite(r.lng) &&
        distanceMeters(subject.lat, subject.lng, r.lat, r.lng) <= radiusKm * 1000);
    };

    let listings: AreaListing[] = [];
    let radiusKm: number = AREA_RADII_KM[AREA_RADII_KM.length - 1];
    let sameTypeOnly = true;

    if (hasLocation) {
      for (const r of AREA_RADII_KM) {
        listings = await findWithin(r, [subject.propertyType]);
        radiusKm = r;
        if (listings.length >= MIN_NEIGHBOURS) break;
      }
      // Too few of the same kind even at the widest radius: widen the types
      // rather than show an empty section.
      if (listings.length < MIN_NEIGHBOURS) {
        const wider = await findWithin(radiusKm, fallbackTypesFor(subject.propertyType));
        if (wider.length > listings.length) {
          listings = wider;
          sameTypeOnly = false;
        }
      }
    }

    const neighbours = listings
      .map((l) => toNeighbour(l, subject.lat, subject.lng, basis))
      .sort((a, b) => a.distanceM - b.distanceM);

    res.json({
      center: { lat: subject.lat, lng: subject.lng },
      radiusKm,
      listingType: basis.listingType,
      rentUnit: basis.rentUnit,
      metric: basis.metric,
      propertyType: subject.propertyType,
      sameTypeOnly,
      subject: {
        // Public ids, like every other listing response (the page links with them).
        id: encodeId(String(subject._id)),
        price: subjectPrice,
        sqft: subject.sqft,
        pricePerSqm: pricePerSqm(subjectPrice, subject.sqft),
        value: subjectValue,
      },
      stats: buildStats(neighbours, subjectValue),
      trend: buildTrend(listings, basis),
      dynamics: buildZoneDynamics(neighbours),
      neighbours: neighbours.slice(0, MAX_NEIGHBOURS).map((n) => ({ ...n, id: encodeId(n.id) })),
    });
  } catch (error: unknown) {
    propertyLogger.error('Get area prices error:', error);
    res.status(500).json({ message: 'Error fetching area prices' });
  }
};
