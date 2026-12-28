import { requireConfirmedChange } from '../modules/identity';
import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { protect } from '../middleware/auth';
import { checkAdminRole } from '../middleware/adminAuth';
import { acceptFile, acceptFiles } from '../modules/uploads';
import {
  developmentAuth,
  requireDevelopmentPermission,
} from '../middleware/developmentAuth';
import { checkoutBilling, getBilling, grantBilling } from '../controllers/residenceBillingController';
import { addEntrance, editEntrance, removeEntrance } from '../controllers/developmentEntranceController';
import {
  create,
  listMine,
  getOne,
  getStructure,
  update,
  publish,
  uploadCover,
  remove,
  addBuilding,
  addFloor,
  addUnit,
  getUnits,
  updateAvailability,
  updateUnit,
  deleteUnit,
  bulkUpdateUnits,
  exportUnitsCsv,
  importUnitsHandler,
  unitFacets,
  uploadUnitFloorplan,
  deleteUnitFloorplan,
  uploadUnitGallery,
  deleteUnitGalleryImage,
  updateUnitGallerySpots,
  reorderUnitGallery,
  listAudit,
  structureDeleteImpact,
  deleteStructureHandler,
  updateBuilding,
  updateFloor,
} from '../controllers/developmentController';
import {
  attach,
  detach,
  previewConflicts,
  bulkAttachListings,
  listControllableListings,
  unitPrefillFromListing,
} from '../controllers/developmentListingController';
import {
  upsertSceneImage,
  listScenes,
  getScene,
  saveDraft,
  publishScene,
  deleteScene,
  updateSceneMeta,
  unpublishScene,
} from '../controllers/developmentSceneController';
import { attachListing } from '../controllers/developmentSuggestionController';
import { deleteBuilderImage, linkBuilderBusinessHandler, uploadBuilderImage } from '../controllers/developmentBuilderController';
import { changeMainLight, deleteLightImage, uploadLightImage } from '../modules/sceneLights';
import { deleteTourRoom, updateTourRooms, uploadTourRoom } from '../modules/virtualTours';
import { deleteGalleryPhoto, reorderGalleryPhotos, uploadGalleryPhotos } from '../controllers/developmentGalleryController';

const router = express.Router();

const MAX_GALLERY_FILES = 10;
const galleryImages = (field: string) => acceptFiles('residence', field, MAX_GALLERY_FILES);
const singleImage = (field: string) => acceptFile('residence', field);

/**
 * Authored (dashboard) development routes.
 *
 * Anyone signed in may create a residence: it is free to set up, and the
 * Residence Pass rules apply when it is published (first publish starts a
 * free trial). Every other route is resource-scoped: after
 * `developmentAuth` resolves the caller's role on the development, each
 * mutation is guarded by the specific permission from the shared matrix.
 */

// Collection level
router.post('/', protect, create);
router.get('/', protect, listMine);

// Single development
router.get('/:developmentId', protect, developmentAuth, getOne);
router.get('/:developmentId/structure', protect, developmentAuth, getStructure);
router.post(
  '/:developmentId/cover',
  protect,
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  singleImage('cover'),
  uploadCover
);
// The builder's logo / banner (the text fields go through PATCH /:developmentId).
router.post(
  '/:developmentId/builder/:kind',
  protect,
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  singleImage('image'),
  uploadBuilderImage
);
// The residence's photo gallery (up to 15, besides the cover).
router.post(
  '/:developmentId/gallery',
  protect,
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  galleryImages('images'),
  uploadGalleryPhotos
);
router.patch('/:developmentId/gallery/order', protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('media.upload'), reorderGalleryPhotos);
router.delete('/:developmentId/gallery/:index', protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('media.upload'), deleteGalleryPhoto);
router.delete('/:developmentId/builder/:kind', protect, developmentAuth, requireDevelopmentPermission('media.upload'), deleteBuilderImage);
// The builder's company in the Business Directory (only a business the user owns).
router.put('/:developmentId/builder/business', protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('project.edit'), linkBuilderBusinessHandler);
router.patch(
  '/:developmentId',
  protect,
  developmentAuth,
  requireDevelopmentPermission('project.edit'),
  update
);
router.post(
  '/:developmentId/publish',
  protect,
  developmentAuth,
  requireDevelopmentPermission('publish'),
  publish
);
// Residence Pass: anyone with access reads the plan; only the owner (who
// holds `ownership.transfer`) pays; platform admins can grant.
router.get('/:developmentId/billing', protect, developmentAuth, getBilling);
router.post(
  '/:developmentId/billing/checkout',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('ownership.transfer'),
  checkoutBilling
);
router.post('/:developmentId/billing/grant', protect, checkAdminRole, requireConfirmedChange, developmentAuth, grantBilling);
// Deletion is owner-only; only `owner` holds `ownership.transfer`.
router.delete(
  '/:developmentId',
  protect,
  developmentAuth,
  requireDevelopmentPermission('ownership.transfer'),
  remove
);

// Inventory
router.post(
  '/:developmentId/buildings',
  protect,
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  addBuilding
);
router.post(
  '/:developmentId/floors',
  protect,
  developmentAuth,
  requireDevelopmentPermission('floor.manage'),
  addFloor
);
router.patch(
  '/:developmentId/buildings/:buildingId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  updateBuilding
);
router.patch(
  '/:developmentId/floors/:floorId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('floor.manage'),
  updateFloor
);
// Entrances of a building (managed with the building).
router.post(
  '/:developmentId/buildings/:buildingId/entrances',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  addEntrance
);
router.patch(
  '/:developmentId/entrances/:entranceId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  editEntrance
);
router.delete(
  '/:developmentId/entrances/:entranceId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  removeEntrance
);
router.get(
  '/:developmentId/buildings/:buildingId/delete-impact',
  protect,
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  structureDeleteImpact('building')
);
router.delete(
  '/:developmentId/buildings/:buildingId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('building.manage'),
  deleteStructureHandler('building')
);
router.get(
  '/:developmentId/floors/:floorId/delete-impact',
  protect,
  developmentAuth,
  requireDevelopmentPermission('floor.manage'),
  structureDeleteImpact('floor')
);
router.delete(
  '/:developmentId/floors/:floorId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('floor.manage'),
  deleteStructureHandler('floor')
);
router.post(
  '/:developmentId/units',
  protect,
  developmentAuth,
  requireDevelopmentPermission('unit.manage'),
  addUnit
);
router.get('/:developmentId/units', protect, developmentAuth, getUnits);
// Static unit paths before /units/:unitId so they are not captured as an id.
router.get('/:developmentId/units/export.csv', protect, developmentAuth, exportUnitsCsv);
router.get('/:developmentId/units/facets', protect, developmentAuth, unitFacets);
// Spreadsheet import: permissions are checked per what the file creates/changes.
router.post('/:developmentId/units/import', protect, limiterFor('write'), developmentAuth, importUnitsHandler);
// Bulk edits: the handler requires availability.change and/or unit.manage
// depending on which fields the request changes (field-level authz).
router.post(
  '/:developmentId/units/bulk',
  protect,
  limiterFor('write'),
  developmentAuth,
  bulkUpdateUnits
);
// General unit edit: field-level authz in the handler (unit.manage for
// structure, price.change for price fields, availability.change for status).
router.patch(
  '/:developmentId/units/:unitId',
  protect,
  limiterFor('write'),
  developmentAuth,
  updateUnit
);
router.delete(
  '/:developmentId/units/:unitId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('unit.manage'),
  deleteUnit
);
router.post(
  '/:developmentId/units/:unitId/floorplan',
  protect,
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  singleImage('floorplan'),
  uploadUnitFloorplan
);
router.delete(
  '/:developmentId/units/:unitId/floorplan',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('unit.manage'),
  deleteUnitFloorplan
);
router.post(
  '/:developmentId/units/:unitId/gallery',
  protect,
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  galleryImages('images'),
  uploadUnitGallery
);
router.patch(
  '/:developmentId/units/:unitId/gallery/spots',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  updateUnitGallerySpots
);
router.patch(
  '/:developmentId/units/:unitId/gallery/order',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('media.upload'),
  reorderUnitGallery
);
router.delete(
  '/:developmentId/units/:unitId/gallery/:index',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('unit.manage'),
  deleteUnitGalleryImage
);
// The unit's 360° tour: one panorama per room.
const tourRooms = '/:developmentId/units/:unitId/tour-rooms';
router.post(tourRooms, protect, developmentAuth, requireDevelopmentPermission('media.upload'), acceptFile('panorama', 'panorama'), uploadTourRoom);
router.patch(tourRooms, protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('media.upload'), updateTourRooms);
router.delete(`${tourRooms}/:roomId`, protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('unit.manage'), deleteTourRoom);
router.get('/:developmentId/audit', protect, developmentAuth, requireDevelopmentPermission('team.manage'), listAudit);
router.patch(
  '/:developmentId/units/:unitId/availability',
  protect,
  developmentAuth,
  requireDevelopmentPermission('availability.change'),
  updateAvailability
);

// Existing-listing attachment (highest-priority feature)
router.post(
  '/:developmentId/units/:unitId/listings/preview',
  protect,
  developmentAuth,
  requireDevelopmentPermission('listing.attach'),
  previewConflicts
);
router.post(
  '/:developmentId/units/:unitId/listings',
  protect,
  developmentAuth,
  requireDevelopmentPermission('listing.attach'),
  attach
);
router.delete(
  '/:developmentId/units/:unitId/listings/:listingId',
  protect,
  developmentAuth,
  requireDevelopmentPermission('listing.detach'),
  detach
);
router.post(
  '/:developmentId/listings/bulk-attach',
  protect,
  developmentAuth,
  requireDevelopmentPermission('listing.attach'),
  bulkAttachListings
);
// Associate a listing with the development (no specific unit) — used by the
// "attach to this nearby development" suggestion.
router.post(
  '/:developmentId/attach-listing',
  protect,
  developmentAuth,
  requireDevelopmentPermission('listing.attach'),
  attachListing
);
// Unit fields copied from one of the caller's own listings (unit editor).
router.get(
  '/:developmentId/listings/:listingId/unit-prefill',
  protect,
  developmentAuth,
  requireDevelopmentPermission('unit.manage'),
  unitPrefillFromListing
);
// The caller's controllable listings, for the scene editor's listing picker.
router.get(
  '/:developmentId/attachable-listings',
  protect,
  developmentAuth,
  requireDevelopmentPermission('listing.attach'),
  listControllableListings
);

// Interactive scenes (visual map / floor-plan editor)
router.get('/:developmentId/scenes', protect, developmentAuth, listScenes);
router.post(
  '/:developmentId/scenes',
  protect,
  developmentAuth,
  requireDevelopmentPermission('scene.edit'),
  singleImage('image'),
  upsertSceneImage
);
router.get('/:developmentId/scenes/:sceneId', protect, developmentAuth, getScene);
router.patch(
  '/:developmentId/scenes/:sceneId',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('scene.edit'),
  updateSceneMeta
);
router.patch(
  '/:developmentId/scenes/:sceneId/draft',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('scene.edit'),
  saveDraft
);
router.post(
  '/:developmentId/scenes/:sceneId/publish',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('publish'),
  publishScene
);
router.post(
  '/:developmentId/scenes/:sceneId/unpublish',
  protect,
  limiterFor('write'),
  developmentAuth,
  requireDevelopmentPermission('publish'),
  unpublishScene
);
router.delete(
  '/:developmentId/scenes/:sceneId',
  protect,
  developmentAuth,
  requireDevelopmentPermission('scene.edit'),
  deleteScene
);
// The view at other times of day (golden hour, night with the lights on…).
router.patch('/:developmentId/scenes/:sceneId/light', protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('scene.edit'), changeMainLight);
router.put(
  '/:developmentId/scenes/:sceneId/lights/:light',
  protect,
  developmentAuth,
  requireDevelopmentPermission('scene.edit'),
  requireDevelopmentPermission('media.upload'),
  singleImage('image'),
  uploadLightImage
);
router.delete('/:developmentId/scenes/:sceneId/lights/:light', protect, limiterFor('write'), developmentAuth, requireDevelopmentPermission('scene.edit'), deleteLightImage);

export default router;
