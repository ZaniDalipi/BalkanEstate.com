import passport from 'passport';
import { Strategy as GoogleStrategy, Profile as GoogleProfile, VerifyCallback } from 'passport-google-oauth20';
// @ts-ignore - passport-apple doesn't have TypeScript definitions
import AppleStrategy from 'passport-apple';
import User from '../models/User';
import { signInWithProvider, type ExternalProfile } from '../modules/identity';

// Track which strategies are enabled
export const oauthStrategies = {
  google: false,
  apple: false,
};

// Helper function to get high-resolution Google profile picture
const getGoogleAvatarUrl = (photoUrl: string | undefined): string | undefined => {
  if (!photoUrl) return undefined;
  // Google URLs end with =s96-c (96px) by default. Replace with larger size.
  // Remove the size parameter to get the original, or set a larger size
  return photoUrl.replace(/=s\d+-c$/, '=s400-c');
};

/** The account for this profile, or `false`: the sign-in failed and the website says so. */
const finish = (profile: ExternalProfile, done: (error: Error | null, user?: Express.User | false) => void): void => {
  signInWithProvider(profile).then(
    (result) => done(null, result.ok === false ? false : result.user),
    (error: Error) => done(error),
  );
};

// Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  oauthStrategies.google = true;
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${process.env.BACKEND_URL || 'http://localhost:5001'}/api/auth/google/callback`,
        scope: ['profile', 'email'],
      },
      (_accessToken: string, _refreshToken: string, profile: GoogleProfile, done: VerifyCallback) => {
        const email = profile.emails?.[0];
        finish({
          provider: 'google',
          id: profile.id,
          email: email?.value,
          isEmailVerified: email?.verified === true,
          name: profile.displayName || profile.name?.givenName,
          avatarUrl: getGoogleAvatarUrl(profile.photos?.[0]?.value),
        }, done);
      }
    )
  );
}

// Apple OAuth Strategy
if (
  process.env.APPLE_CLIENT_ID &&
  process.env.APPLE_TEAM_ID &&
  process.env.APPLE_KEY_ID &&
  process.env.APPLE_PRIVATE_KEY_PATH
) {
  oauthStrategies.apple = true;
  passport.use(
    new AppleStrategy(
      {
        clientID: process.env.APPLE_CLIENT_ID,
        teamID: process.env.APPLE_TEAM_ID,
        keyID: process.env.APPLE_KEY_ID,
        privateKeyLocation: process.env.APPLE_PRIVATE_KEY_PATH,
        callbackURL: `${process.env.BACKEND_URL || 'http://localhost:5001'}/api/auth/apple/callback`,
        scope: ['name', 'email'],
      },
      (_accessToken: unknown, _refreshToken: unknown, _idToken: unknown, profile: any, done: any) => {
        finish({
          provider: 'apple',
          id: profile.id,
          email: profile.email,
          isEmailVerified: profile.emailVerified === true,
          name: `${profile.name?.firstName || ''} ${profile.name?.lastName || ''}`.trim(),
        }, done);
      }
    )
  );
}

// Serialize user for the session
passport.serializeUser((user: any, done: (err: any, id?: any) => void) => {
  done(null, user.id);
});

// Deserialize user from the session
passport.deserializeUser(async (id: string, done: (err: any, user?: any) => void) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

export default passport;
