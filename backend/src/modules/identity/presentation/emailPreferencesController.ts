import { Request, Response } from 'express';
import { User, IEmailPreferences, DEFAULT_EMAIL_PREFERENCES, OPTIONAL_EMAIL_PREFERENCE_KEYS, OptionalEmailPreferenceKey } from '../../users/models';
import { authLogger } from '../../../infrastructure/logging/logger';

// @desc    Get email preferences
// @route   GET /api/auth/email-preferences
// @access  Private
export const getEmailPreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user?._id) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    const user = await User.findById(req.user._id).select('emailPreferences');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Return default preferences if not set. Merged over the defaults so a
    // document written before a category existed reports that category's
    // default instead of `undefined`.
    const preferences: IEmailPreferences = {
      ...DEFAULT_EMAIL_PREFERENCES,
      ...(user.emailPreferences ? user.emailPreferences : {}),
      transactional: true,
    };

    res.json({ emailPreferences: preferences });
  } catch (error: any) {
    authLogger.error('Get email preferences error:', error);
    res.status(500).json({ message: 'Error getting email preferences' });
  }
};

// @desc    Update email preferences
// @route   PUT /api/auth/email-preferences
// @access  Private
export const updateEmailPreferences = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user?._id) {
      res.status(401).json({ message: 'Not authenticated' });
      return;
    }

    const body: Record<string, unknown> = (req.body && typeof req.body === 'object') ? req.body : {};

    // Only known, boolean-valued keys are accepted. Anything else (unknown key,
    // string "false", null) is rejected rather than coerced, so a malformed
    // client can never flip a preference by accident.
    const invalidKeys = OPTIONAL_EMAIL_PREFERENCE_KEYS.filter(
      key => key in body && typeof body[key] !== 'boolean',
    );
    if (invalidKeys.length > 0) {
      res.status(400).json({
        message: `Email preferences must be booleans: ${invalidKeys.join(', ')}`,
      });
      return;
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Fill in any category the stored document predates, then apply the patch.
    user.emailPreferences = {
      ...DEFAULT_EMAIL_PREFERENCES,
      ...(user.emailPreferences ? user.emailPreferences : {}),
    };

    for (const key of OPTIONAL_EMAIL_PREFERENCE_KEYS) {
      const value = body[key];
      if (typeof value === 'boolean') user.emailPreferences[key] = value;
    }
    // transactional is always true and cannot be changed
    user.emailPreferences.transactional = true;
    user.markModified('emailPreferences');

    await user.save();

    res.json({
      message: 'Email preferences updated successfully',
      emailPreferences: user.emailPreferences,
    });
  } catch (error: any) {
    authLogger.error('Update email preferences error:', error);
    res.status(500).json({ message: 'Error updating email preferences' });
  }
};

// @desc    Unsubscribe from emails via token (no auth required)
// @route   GET /api/auth/unsubscribe
// @access  Public
export const unsubscribeFromEmails = async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, type } = req.query;

    if (!token || typeof token !== 'string') {
      res.status(400).json({ message: 'Invalid unsubscribe token' });
      return;
    }

    const user = await User.findOne({ unsubscribeToken: token });

    if (!user) {
      res.status(404).json({ message: 'Invalid or expired unsubscribe link' });
      return;
    }

    // Initialize (or backfill) email preferences before mutating them
    user.emailPreferences = {
      ...DEFAULT_EMAIL_PREFERENCES,
      ...(user.emailPreferences ? user.emailPreferences : {}),
    };

    // A one-click link may only switch off a single known category, or all of
    // them. An unrecognised `type` falls back to 'all' rather than silently
    // doing nothing — the reader clicked "unsubscribe" and must end up opted out.
    const isOptionalKey = (value: unknown): value is OptionalEmailPreferenceKey =>
      typeof value === 'string'
      && (OPTIONAL_EMAIL_PREFERENCE_KEYS as readonly string[]).includes(value);

    const unsubscribeType: OptionalEmailPreferenceKey | 'all' = isOptionalKey(type) ? type : 'all';

    if (unsubscribeType === 'all') {
      for (const key of OPTIONAL_EMAIL_PREFERENCE_KEYS) {
        user.emailPreferences[key] = false;
      }
    } else {
      user.emailPreferences[unsubscribeType] = false;
    }

    // Transactional mail is never switched off by an unsubscribe link.
    user.emailPreferences.transactional = true;
    user.markModified('emailPreferences');

    await user.save();

    // Redirect to the app's notifications settings page with a success indicator
    const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
    const label = unsubscribeType === 'all' ? 'all' : unsubscribeType;
    res.redirect(`${frontendUrl}/account/notifications?unsubscribed=${encodeURIComponent(label)}`);
  } catch (error: any) {
    authLogger.error('Unsubscribe error:', error);
    res.status(500).json({ message: 'Error processing unsubscribe request' });
  }
};
