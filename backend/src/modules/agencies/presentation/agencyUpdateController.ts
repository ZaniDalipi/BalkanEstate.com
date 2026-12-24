import { Request, Response } from 'express';
import Agency from '../infrastructure/models/Agency';
import { IUser } from '../../users/models';
import { uploadImage, deleteImage, isMediaStorageConfigured, mediaStorageNotConfiguredMessage } from '../../media';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { agencyLogger } from '../../../infrastructure/logging/logger';

// @desc    Update agency profile
// @route   PUT /api/agencies/:id
// @access  Private
export const updateAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is owner or admin
    const userId = String((req.user as IUser)._id);
    const isOwner = agency.ownerId.toString() === userId;
    const isAdmin = agency.admins && agency.admins.some(adminId => adminId.toString() === userId);

    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Not authorized to update this agency. Only the owner or agency admins can edit.' });
      return;
    }

    // Whitelist of updatable fields - prevents overwriting protected fields
    const {
      name, description, website, phone, email, address,
      city, country, zipCode, lat, lng,
      facebookUrl, instagramUrl, linkedinUrl, twitterUrl,
      yearsInBusiness, specialties, registrationNumber,
      certifications, languages, businessHours,
      coverGradient, coverImage,
      logoPosition, coverPosition,
    } = req.body;

    // Validation
    if (name !== undefined) {
      const trimmed = typeof name === 'string' ? name.trim() : '';
      if (!trimmed) {
        res.status(400).json({ message: 'Agency name is required' });
        return;
      }
      if (trimmed.length > 200) {
        res.status(400).json({ message: 'Agency name must be under 200 characters' });
        return;
      }
    }

    if (description !== undefined && typeof description === 'string' && description.length > 5000) {
      res.status(400).json({ message: 'Description must be under 5000 characters' });
      return;
    }

    // Validate URL fields
    const urlFields: Record<string, string | undefined> = { website, facebookUrl, instagramUrl, linkedinUrl, twitterUrl };
    for (const [fieldName, value] of Object.entries(urlFields)) {
      if (value && typeof value === 'string' && value.trim()) {
        try {
          new URL(value);
        } catch {
          res.status(400).json({ message: `Invalid URL for ${fieldName}` });
          return;
        }
      }
    }

    // Validate coordinates
    if (lat !== undefined && lat !== null && lat !== 0) {
      const latNum = Number(lat);
      if (isNaN(latNum) || latNum < -90 || latNum > 90) {
        res.status(400).json({ message: 'Latitude must be between -90 and 90' });
        return;
      }
    }
    if (lng !== undefined && lng !== null && lng !== 0) {
      const lngNum = Number(lng);
      if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
        res.status(400).json({ message: 'Longitude must be between -180 and 180' });
        return;
      }
    }

    // Apply only whitelisted fields
    if (name !== undefined) agency.name = name.trim();
    if (description !== undefined) agency.description = description;
    if (website !== undefined) agency.website = website;
    if (email !== undefined) agency.email = email;
    if (city !== undefined) agency.city = city;
    if (country !== undefined) agency.country = country;
    if (zipCode !== undefined) agency.zipCode = zipCode;
    if (lat !== undefined) agency.lat = Number(lat);
    if (lng !== undefined) agency.lng = Number(lng);
    if (facebookUrl !== undefined) agency.facebookUrl = facebookUrl;
    if (instagramUrl !== undefined) agency.instagramUrl = instagramUrl;
    if (linkedinUrl !== undefined) agency.linkedinUrl = linkedinUrl;
    if (twitterUrl !== undefined) agency.twitterUrl = twitterUrl;
    if (yearsInBusiness !== undefined) agency.yearsInBusiness = Number(yearsInBusiness);
    if (specialties !== undefined) agency.specialties = specialties;
    if (registrationNumber !== undefined) (agency as any).registrationNumber = typeof registrationNumber === 'string' ? registrationNumber.trim() : registrationNumber;
    if (certifications !== undefined) agency.certifications = certifications;
    if (languages !== undefined) agency.languages = languages;
    if (businessHours !== undefined) agency.businessHours = businessHours;
    if (coverGradient !== undefined) (agency as any).coverGradient = coverGradient;
    if (coverImage !== undefined) (agency as any).coverImage = coverImage;
    if (logoPosition !== undefined && typeof logoPosition === 'object') {
      const rawLx = Number(logoPosition.x);
      const rawLy = Number(logoPosition.y);
      const lx = Math.max(0, Math.min(100, isNaN(rawLx) ? 50 : rawLx));
      const ly = Math.max(0, Math.min(100, isNaN(rawLy) ? 50 : rawLy));
      (agency as any).logoPosition = { x: lx, y: ly };
    }
    if (coverPosition !== undefined && typeof coverPosition === 'object') {
      const rawCx = Number(coverPosition.x);
      const rawCy = Number(coverPosition.y);
      const cx = Math.max(0, Math.min(100, isNaN(rawCx) ? 50 : rawCx));
      const cy = Math.max(0, Math.min(100, isNaN(rawCy) ? 50 : rawCy));
      (agency as any).coverPosition = { x: cx, y: cy };
    }

    // Handle invitation code regeneration
    if (req.body.generateInvitationCode) {
      const { generateSecureRandomString } = await import('../../../shared/utils/secureRandom');
      const randomCode = generateSecureRandomString(6);
      const nameCode = agency.name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase();
      agency.invitationCode = `AGY-${nameCode}-${randomCode}`;
    }

    // Handle encrypted fields - force mark as modified so the encryption
    // pre-save hook re-encrypts them (after post-findOne decryption,
    // isModified() may return false for unchanged values)
    if (phone !== undefined) {
      agency.phone = phone;
      agency.markModified('phone');
    }
    if (address !== undefined) {
      agency.address = address;
      agency.markModified('address');
    }

    await agency.save();

    await agency.populate('ownerId', 'name email phone avatarUrl avatarOptions gender');
    await agency.populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName');

    res.json({ agency });
  } catch (error: any) {
    agencyLogger.error('Update agency error:', error);

    // Handle specific Mongoose errors with descriptive messages
    if (error.code === 11000) {
      res.status(409).json({ message: 'An agency with this name or slug already exists' });
    } else if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e: any) => e.message);
      res.status(400).json({ message: messages.join('. ') });
    } else {
      res.status(500).json({ message: 'Error updating agency' });
    }
  }
};

// @desc    Upload agency logo
// @route   POST /api/agencies/:id/upload-logo
// @access  Private
export const uploadAgencyLogo = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    if (!isMediaStorageConfigured()) {
      agencyLogger.error(mediaStorageNotConfiguredMessage());
      res.status(500).json({ message: 'Image upload service not configured' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Check ownership or admin status
    const isOwner = agency.ownerId.toString() === userId;
    const isAdmin = agency.admins && agency.admins.some(adminId => adminId.toString() === userId);

    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Not authorized to update this agency' });
      return;
    }

    agencyLogger.info('Uploading logo for agency:', agency._id);

    // Delete old logo if exists
    if (agency.logoPublicId) {
      try {
        await deleteImage(agency.logoPublicId);
      } catch (deleteError) {
        agencyLogger.info('Could not delete old logo:', deleteError);
      }
    }

    // Upload logo using the media service
    // Path: balkan-estate/agencies/{agencyId}/logo/
    const uploadResult = await uploadImage(req.file.buffer, {
      userId,
      agencyId: String(agency._id),
      type: 'agency-logo',
      maxWidth: 400,
      maxHeight: 400,
    });

    // Update agency with new logo URL and publicId
    agency.logo = uploadResult.url;
    agency.logoPublicId = uploadResult.publicId;
    await agency.save();

    agencyLogger.info('✅ Logo uploaded successfully:', uploadResult.url);

    res.json({ logo: uploadResult.url, agency });
  } catch (error: any) {
    agencyLogger.error('Upload agency logo error:', error);
    res.status(500).json({ message: 'Error uploading logo' });
  }
};

// @desc    Upload agency cover image
// @route   POST /api/agencies/:id/upload-cover
// @access  Private
export const uploadAgencyCover = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    if (!isMediaStorageConfigured()) {
      agencyLogger.error(mediaStorageNotConfiguredMessage());
      res.status(500).json({ message: 'Image upload service not configured' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Check ownership or admin status
    const isOwner = agency.ownerId.toString() === userId;
    const isAdmin = agency.admins && agency.admins.some(adminId => adminId.toString() === userId);

    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Not authorized to update this agency' });
      return;
    }

    agencyLogger.info('Uploading cover for agency:', agency._id);

    // Delete old cover if exists
    if (agency.coverImagePublicId) {
      try {
        await deleteImage(agency.coverImagePublicId);
      } catch (deleteError) {
        agencyLogger.info('Could not delete old cover:', deleteError);
      }
    }

    // Upload cover using the media service
    // Path: balkan-estate/agencies/{agencyId}/cover/
    const uploadResult = await uploadImage(req.file.buffer, {
      userId,
      agencyId: String(agency._id),
      type: 'agency-cover',
      maxWidth: 1920,
      maxHeight: 600,
    });

    // Update agency with new cover URL and publicId
    agency.coverImage = uploadResult.url;
    agency.coverImagePublicId = uploadResult.publicId;
    await agency.save();

    agencyLogger.info('✅ Cover uploaded successfully:', uploadResult.url);

    res.json({ coverImage: uploadResult.url, agency });
  } catch (error: any) {
    agencyLogger.error('Upload agency cover error:', error);
    res.status(500).json({ message: 'Error uploading cover image' });
  }
};
