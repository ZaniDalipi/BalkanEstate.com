import { useContinueAfterSignIn } from '@/src/features/auth/hooks/useContinueAfterSignIn';

interface FollowStatus {
  isAuthed: boolean;
  /** The server has said whether the user already follows it. */
  isKnown: boolean;
  following: boolean;
}

/**
 * "Sign in to follow" without losing the residence: once the user is signed in
 * and back on it, follows the residence they asked to follow (see
 * useContinueAfterSignIn). Waits for the follow status, so an existing follow
 * (and its settings) is never overwritten.
 */
export function useFollowAfterSignIn(slug: string, { isAuthed, isKnown, following }: FollowStatus, follow: () => void) {
  const askToSignIn = useContinueAfterSignIn({
    kind: 'follow-residence',
    key: slug,
    isAuthed,
    isReady: isKnown,
    onContinue: () => {
      if (!following) follow();
    },
  });
  return () => askToSignIn();
}
