import { Request, Response } from 'express';
import Property from '../infrastructure/models/Property';
import { Agent, Agency } from '../../agencies/models';
import { uploadPropertyImages } from '../../media';
import { propertyLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam, getParam } from '../../../shared/utils/validateParams';

// @desc    Upload property images
// @route   POST /api/properties/upload-images
// @route   POST /api/properties/:propertyId/upload-images (with property ID for organized folders)
// @access  Private
export const uploadImages = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      res.status(400).json({ message: 'No files uploaded' });
      return;
    }

    const files = req.files as Express.Multer.File[];
    const userId = req.user.id;

    // Get propertyId from route params or request body
    let propertyId: string | undefined = req.body.propertyId;
    const propertyIdParam = getParam(req, 'propertyId');
    if (propertyIdParam) {
      const paramId = getObjectIdParam(req, res, 'propertyId');
      if (!paramId) return;
      propertyId = paramId;
    }

    // If propertyId is provided, verify ownership
    let propertyTitle: string | undefined;
    if (propertyId) {
      const property = await Property.findById(propertyId);
      if (!property) {
        res.status(404).json({ message: 'Property not found' });
        return;
      }

      if (property.sellerId.toString() !== userId.toString()) {
        res.status(403).json({ message: 'Not authorized to upload images for this property' });
        return;
      }
      propertyTitle = property.title;
    }

    // Look up user's agency for watermarking
    let watermarkOptions: { agencyLogoUrl?: string } | undefined;
    const agent = await Agent.findOne({ userId });
    if (agent?.agencyId) {
      const agency = await Agency.findById(agent.agencyId).select('logo');
      if (agency?.logo) {
        watermarkOptions = { agencyLogoUrl: agency.logo };
      } else {
        // Still apply BalkanEstate watermark even without agency logo
        watermarkOptions = {};
      }
    } else {
      // Non-agency users still get BalkanEstate watermark
      watermarkOptions = {};
    }

    // Upload images using the centralized service (with watermarking)
    // Folder layout: see modules/media/domain/mediaNaming.ts
    const uploadedImages = await uploadPropertyImages(files, userId, propertyId, watermarkOptions, propertyTitle);

    res.json({
      images: uploadedImages,
      message: `Successfully uploaded ${uploadedImages.length} images`,
    });
  } catch (error: any) {
    propertyLogger.error('❌ Upload images error:', error);
    res.status(500).json({ message: 'Error uploading images' });
  }
};
