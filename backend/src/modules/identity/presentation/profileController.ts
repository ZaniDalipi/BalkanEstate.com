import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { uploadImage, deleteImage, isMediaStorageConfigured } from '../../media';
import { authLogger } from '../../../infrastructure/logging/logger';
import { readProfile, readPublicKey } from '../domain/accountFields';
import { answerAppError } from '../../../shared/http/coded';

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { name, phone, city, country, address, avatarUrl, gender } = readProfile(req.body);

    const currentUser = req.user as IUser;
    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Update only allowed fields
    // Note: agencyName, agencyId, agentId, and licenseNumber can only be set through:
    // - Signup with invitation code
    // - switchRole (becoming an agent)
    // - joinAgencyByInvitationCode (joining an agency)
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (city) user.city = city;
    if (country) user.country = country;
    if (address !== undefined) user.address = address;
    if (avatarUrl) user.avatarUrl = avatarUrl;

    // When gender changes, adapt saved avatarOptions for the new gender
    if (gender && gender !== user.gender) {
      user.gender = gender;
      if (user.avatarOptions) {
        try {
          const opts = JSON.parse(user.avatarOptions);
          const isFemale = gender === 'female';
          const MALE_HAIRS = ['shortFlat', 'shortRound', 'shortWaved', 'shortCurly', 'theCaesar', 'theCaesarAndSidePart', 'sides', 'dreads01', 'frizzle'];
          const FEMALE_HAIRS = ['longButNotTooLong', 'straight01', 'straight02', 'bob', 'bun', 'curly', 'curvy', 'bigHair', 'miaWallace', 'straightAndStrand', 'fro'];
          const validHairs = isFemale ? FEMALE_HAIRS : MALE_HAIRS;
          if (!validHairs.includes(opts.top)) {
            opts.top = isFemale ? 'longButNotTooLong' : 'shortFlat';
          }
          if (isFemale) {
            opts.facialHair = '';
          }
          user.avatarOptions = JSON.stringify(opts);
        } catch {
          // If avatarOptions is invalid, leave it as-is
        }
      }
    } else if (gender) {
      user.gender = gender;
    }

    await user.save();

    res.json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl ?? null,
        avatarOptions: user.avatarOptions ?? null,
        gender: user.gender,
        city: user.city,
        country: user.country,
        address: user.address,
        agencyName: user.agencyName,
        agencyId: user.agencyId,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        licenseVerified: user.licenseVerified,
        isSubscribed: user.isSubscribed,
      },
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    authLogger.error('Update profile error:', error);
    res.status(500).json({ message: 'Error updating profile' });
  }
};

// @desc    Set user's public key for E2E encryption
// @route   POST /api/auth/set-public-key
// @access  Private
export const setPublicKey = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { publicKey } = req.body;

    if (!publicKey) {
      res.status(400).json({ message: 'Public key is required' });
      return;
    }

    if (!readPublicKey(publicKey)) {
      res.status(400).json({ message: 'Invalid public key format' });
      return;
    }

    // Update user's public key
    const user = await User.findByIdAndUpdate(
      (req.user as IUser)._id,
      { publicKey },
      { new: true, runValidators: true, context: 'query' }
    );

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.json({
      message: 'Public key set successfully',
    });
  } catch (error: any) {
    authLogger.error('Set public key error:', error);
    res.status(500).json({ message: 'Error setting public key' });
  }
};

// @desc    Upload user avatar
// @route   POST /api/auth/upload-avatar
// @access  Private
export const uploadAvatar = async (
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
      res.status(500).json({
        message: 'Image upload service is currently unavailable.',
      });
      return;
    }

    const userId = String((req.user as IUser)._id);
    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Delete old avatar if exists
    if (user.avatarPublicId) {
      try {
        await deleteImage(user.avatarPublicId);
      } catch (deleteError) {
        // Continue with upload even if deletion fails
      }
    }

    // Upload avatar → users/{userId}/avatar/{photoId}/
    const uploadResult = await uploadImage(req.file.buffer, {
      userId,
      type: 'avatar',
      maxWidth: 400,  // Avatars don't need to be large
      maxHeight: 400,
    });

    // Update user with new avatar URL and publicId, clear generated avatar options
    user.avatarUrl = uploadResult.url;
    user.avatarPublicId = uploadResult.publicId;
    user.avatarOptions = undefined;
    await user.save();

    res.json({
      avatarUrl: uploadResult.url,
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl,
        avatarOptions: null,
        gender: user.gender,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agencyId: user.agencyId,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        licenseVerified: user.licenseVerified,
        isSubscribed: user.isSubscribed,
      }
    });
  } catch (error: any) {
    authLogger.error('Upload avatar error:', error);
    res.status(500).json({ message: 'Error uploading avatar' });
  }
};

// @desc    Save generated avatar options (DiceBear customization)
// @route   POST /api/auth/save-avatar-options
// @access  Private
export const saveAvatarOptions = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    let { avatarOptions } = req.body;
    if (!avatarOptions) {
      res.status(400).json({ message: 'avatarOptions is required' });
      return;
    }

    if (JSON.stringify(avatarOptions).length > 4_000) {
      res.status(400).json({ message: 'avatarOptions is too large' });
      return;
    }

    // Accept both object and string formats for flexibility
    if (typeof avatarOptions === 'object') {
      avatarOptions = JSON.stringify(avatarOptions);
    } else if (typeof avatarOptions === 'string') {
      // Validate that the string is valid JSON
      try {
        JSON.parse(avatarOptions);
      } catch {
        res.status(400).json({ message: 'avatarOptions must be valid JSON' });
        return;
      }
    } else {
      res.status(400).json({ message: 'avatarOptions must be a JSON string or object' });
      return;
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Save avatar options and clear uploaded photo (user chose generated avatar)
    user.avatarOptions = avatarOptions;
    user.avatarUrl = undefined;
    if (user.avatarPublicId) {
      try {
        const { deleteImage } = require('../../media');
        await deleteImage(user.avatarPublicId);
      } catch {
        // Non-blocking: continue even if storage deletion fails
      }
      user.avatarPublicId = undefined;
    }
    await user.save();

    res.json({
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: null,
        avatarOptions: user.avatarOptions,
        gender: user.gender,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agencyId: user.agencyId,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        licenseVerified: user.licenseVerified,
        isSubscribed: user.isSubscribed,
      }
    });
  } catch (error: any) {
    authLogger.error('Save avatar options error:', error);
    res.status(500).json({ message: 'Error saving avatar options' });
  }
};
