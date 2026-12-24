import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff } from 'lucide-react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { Button } from '@/src/features/developments/presentation/components/ui/button';
import { useFollow, useFollowAfterSignIn } from '../../hooks';
import { DEFAULT_FOLLOW_PREFS } from '../../../domain/followForm';
import { GLASS_CARD } from './story/glassButtons';
import { FollowPrefsForm } from './follow/FollowPrefsForm';
import { useFollowForm } from './follow/useFollowForm';

interface FollowCardProps {
  slug: string;
  developmentName: string;
}

const CARD = `${GLASS_CARD} rounded-2xl p-6`;

/**
 * Follow a residence and manage alert preferences + match filters (panel 5).
 * Signed-in only; validates filter ranges before saving and surfaces errors.
 */
export const FollowCard: React.FC<FollowCardProps> = ({ slug, developmentName }) => {
  const { t } = useTranslation('developments');
  const { state } = useAppContext();
  const isAuthed = !!state.isAuthenticated;

  const { following, follow, isKnown, save, isSaving, unfollow, isUnfollowing } = useFollow(slug, isAuthed);
  const form = useFollowForm({ follow, save });

  const onFollow = () => form.onSave(DEFAULT_FOLLOW_PREFS);
  const signInToFollow = useFollowAfterSignIn(slug, { isAuthed, isKnown, following }, onFollow);
  const title = t('follow.title', { name: developmentName });

  if (!isAuthed) {
    return (
      <div className={CARD}>
        <div className="mb-2 flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" aria-hidden="true" />
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">{t('follow.signedOutHint')}</p>
        <Button onClick={signInToFollow}>{t('follow.signIn')}</Button>
      </div>
    );
  }

  return (
    <div className={CARD}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {following ? (
            <Bell className="h-5 w-5 text-primary" aria-hidden="true" />
          ) : (
            <BellOff className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          )}
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
        </div>
        {following ? (
          <Button variant="ghost" size="sm" onClick={() => unfollow()} disabled={isUnfollowing}>
            {t('follow.unfollow')}
          </Button>
        ) : (
          <Button size="sm" onClick={onFollow} disabled={isSaving}>
            <Bell className="mr-1 h-4 w-4" aria-hidden="true" />
            {t('follow.follow')}
          </Button>
        )}
      </div>

      {!following && <p className="text-sm text-muted-foreground">{t('follow.hint')}</p>}
      {following && <FollowPrefsForm form={form} isSaving={isSaving} />}
    </div>
  );
};
