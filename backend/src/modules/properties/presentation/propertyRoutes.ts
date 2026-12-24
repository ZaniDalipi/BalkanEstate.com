import express from 'express';
import { createProperty } from './createPropertyController';
import { deleteProperty } from './deletePropertyController';
import { uploadImages } from './propertyImageController';
import {
  getPropertyPriceHistory,
  getAreaPrices,
  getPropertyAirQuality,
  getPropertySurroundings,
} from './propertyInsightController';
import { getProperty, getMyListings } from './propertyReadController';
import { markAsSold, markAsRented, markAsAvailable, renewProperty } from './propertyStatusController';
import { addRentalHistoryEntry, deleteRentalHistoryEntry } from './rentalHistoryController';
import { updateProperty, reassignPropertyRole } from './updatePropertyController';
import { optionalAuth, protect } from '../../../middleware/auth';
import { getMapClusters } from './mapClustersController';
import { getProperties } from './listingsController';
import { listingQuery } from './listingQuery';
import { visibleListing } from './visibleListing';
import { getFeatureMatches } from './featureMatchController';
import { upload } from '../../../middleware/upload';
import { mutationRateLimiter } from '../../../middleware/security';
import { validatePropertyId } from './propertyValidation';
import { withUploadErrors } from '../../../middleware/uploadErrors';
import { MAX_PROPERTY_IMAGES, MAX_PROPERTY_IMAGE_SIZE_BYTES } from '../../../config/uploadLimits';
import { indexNowOnSuccess } from './indexNowOnSuccess';
import { getNearbyListingEvents } from './nearbyEventsController';

const router = express.Router();

/**
 * @swagger
 * /api/properties:
 *   get:
 *     summary: Get all properties with filtering
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Items per page
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *         description: Filter by city
 *       - in: query
 *         name: propertyType
 *         schema:
 *           type: string
 *           enum: [apartment, house, land, commercial, other]
 *         description: Filter by property type
 *       - in: query
 *         name: listingType
 *         schema:
 *           type: string
 *           enum: [sale, rent]
 *         description: Filter by listing type (sale/rent)
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Minimum price
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Maximum price
 *       - in: query
 *         name: bedrooms
 *         schema:
 *           type: integer
 *         description: Minimum bedrooms
 *       - in: query
 *         name: bathrooms
 *         schema:
 *           type: integer
 *         description: Minimum bathrooms
 *     responses:
 *       200:
 *         description: List of properties
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 properties:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Property'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 */
router.get('/', listingQuery, getProperties);

// Which listings have every requested feature, read from the full listing text.
// Registered before '/:id' so the path is not taken for a property id.
router.get('/feature-matches', getFeatureMatches);

// How many listings are where on the map, for a view too full to draw one by one.
router.get('/map-clusters', listingQuery, getMapClusters);

// Open houses and auctions coming up near the visitor (before '/:id' too).
router.get('/events/nearby', getNearbyListingEvents);

/**
 * @swagger
 * /api/properties/{id}:
 *   get:
 *     summary: Get a single property by ID
 *     tags: [Properties]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Property ID
 *     responses:
 *       200:
 *         description: Property details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Property'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
// Signed in or not: a listing that is not public is shown to its seller and admins only.
router.get('/:id', optionalAuth, getProperty);

/**
 * @swagger
 * /api/properties:
 *   post:
 *     summary: Create a new property listing
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - description
 *               - price
 *               - propertyType
 *               - listingType
 *               - location
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               propertyType:
 *                 type: string
 *                 enum: [apartment, house, land, commercial, other]
 *               listingType:
 *                 type: string
 *                 enum: [sale, rent]
 *               location:
 *                 type: object
 *                 properties:
 *                   address:
 *                     type: string
 *                   city:
 *                     type: string
 *                   country:
 *                     type: string
 *               features:
 *                 type: object
 *                 properties:
 *                   bedrooms:
 *                     type: integer
 *                   bathrooms:
 *                     type: integer
 *                   area:
 *                     type: number
 *     responses:
 *       201:
 *         description: Property created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Property'
 *       400:
 *         description: Invalid input
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post('/', protect, mutationRateLimiter, indexNowOnSuccess(), createProperty);
router.put('/:id', protect, mutationRateLimiter, indexNowOnSuccess(), updateProperty);
router.delete('/:id', protect, mutationRateLimiter, indexNowOnSuccess({ deleted: true }), deleteProperty);
router.get('/my/listings', protect, getMyListings);
// Upload images - can be used with or without propertyId
const propertyImagesUpload = withUploadErrors(upload.array('images', MAX_PROPERTY_IMAGES), {
  field: 'images',
  maxFiles: MAX_PROPERTY_IMAGES,
  maxFileSizeBytes: MAX_PROPERTY_IMAGE_SIZE_BYTES,
});
router.post('/upload-images', protect, mutationRateLimiter, propertyImagesUpload, uploadImages);
router.post('/:propertyId/upload-images', protect, mutationRateLimiter, propertyImagesUpload, uploadImages);
router.patch('/:id/mark-sold', protect, mutationRateLimiter, indexNowOnSuccess(), markAsSold);
router.patch('/:id/mark-rented', protect, mutationRateLimiter, indexNowOnSuccess(), markAsRented);
router.patch('/:id/mark-available', protect, mutationRateLimiter, indexNowOnSuccess(), markAsAvailable);
router.patch('/:id/reassign-role', protect, mutationRateLimiter, reassignPropertyRole);
router.patch('/:id/renew', protect, mutationRateLimiter, indexNowOnSuccess(), renewProperty);
router.post('/:id/rental-history', protect, mutationRateLimiter, addRentalHistoryEntry);
router.delete('/:id/rental-history/:entryId', protect, mutationRateLimiter, deleteRentalHistoryEntry);
router.get('/:id/price-history', validatePropertyId, optionalAuth, visibleListing, getPropertyPriceHistory);
router.get('/:id/area-prices', validatePropertyId, optionalAuth, visibleListing, getAreaPrices);
router.get('/:id/air-quality', validatePropertyId, optionalAuth, visibleListing, getPropertyAirQuality);
router.get('/:id/surroundings', validatePropertyId, optionalAuth, visibleListing, getPropertySurroundings);

export default router;
