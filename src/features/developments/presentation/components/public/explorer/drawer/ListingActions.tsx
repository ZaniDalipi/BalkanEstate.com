import React, { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, CalendarDays, GitCompareArrows, Heart, MessageSquare } from 'lucide-react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useIsSavedHome, useToggleSavedHome } from '@/src/features/saved';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useProperty } from '@/src/features/properties';
import { SocialShare } from '@/src/shared/components/marketing/SocialShare';
import { cn } from '@/src/shared/utils/cn';
import { OpenHouseSection } from '@/src/features/open-houses';
import { comparedIdsNow, isComparisonFull, useCompareActions, useIsCompared } from '@/src/features/comparison';
import { GLASS_BUTTON } from '../../story/glassButtons';
import { dialogActions } from '@/src/app/store/dialogsStore';

const PropertyInquiryModal = lazy(() => import('@/src/features/inquiries/PropertyInquiryModal.lazy'));
const ScheduleViewingModal = lazy(() => import('@/src/features/rental/ScheduleViewingModal.lazy'));

interface ListingActionsProps {
  listingId: string;
  /** False for sold / rented units: no inquiry or viewing. */
  pursuable: boolean;
  onModalChange: (open: boolean) => void;
}

const secondary = GLASS_BUTTON.secondary;

/** Platform actions for a unit's primary listing (inquiry, viewing, save, compare, share, open). */
export const ListingActions: React.FC<ListingActionsProps> = ({ listingId, pursuable, onModalChange }) => {
  const { t } = useTranslation('developments');
  const { state } = useAppContext();
  const toggleSavedHome = useToggleSavedHome();
  const { property } = useProperty(listingId, { enabled: !!listingId, enablePolling: false });
  const [modal, setModal] = useState<'inquiry' | 'viewing' | null>(null);
  const setOpen = (m: typeof modal) => {
    setModal(m);
    onModalChange(m !== null);
  };

  const saved = useIsSavedHome(property?.id);
  const compared = useIsCompared(listingId);
  const compare = useCompareActions();
  const requireAuth = () => {
    if (state.isAuthenticated) return true;
    dialogActions.openAuth();
    return false;
  };
  const onSave = () => property && requireAuth() && void toggleSavedHome(property).catch(() => undefined);
  const onCompare = () => {
    if (compared) compare.remove(listingId);
    else if (isComparisonFull(comparedIdsNow()))
      dialogActions.showAlert({ type: 'warning', title: t('explorer.compareLimitTitle', 'Comparison limit'), message: t('explorer.compareLimit', 'You can compare up to 5 homes.') });
    else compare.add(listingId);
  };

  return (
    <div className="space-y-3">
      {pursuable && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={!property} onClick={() => setOpen('inquiry')} className={`${GLASS_BUTTON.primary} min-h-[48px] px-3`}>
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            {t('explorer.drawer.inquire', 'Send inquiry')}
          </button>
          <button type="button" disabled={!property} onClick={() => setOpen('viewing')} className={cn(secondary, 'min-h-[48px] disabled:opacity-60')}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {t('explorer.drawer.scheduleViewing', 'Schedule viewing')}
          </button>
        </div>
      )}
      {pursuable && property && (
        // Only when the owner planned an open house; renders nothing otherwise.
        <OpenHouseSection
          property={property}
          viewer={{
            name: state.currentUser?.name ?? '',
            email: state.currentUser?.email ?? '',
            phone: state.currentUser?.phone ?? '',
            isSignedIn: state.isAuthenticated,
          }}
          onRequestViewing={() => setOpen('viewing')}
          onAskSeller={() => setOpen('inquiry')}
        />
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onSave} disabled={!property} aria-pressed={saved} className={secondary}>
          <Heart className={cn('h-4 w-4', saved && 'fill-red-500 text-red-500')} aria-hidden="true" />
          {saved ? t('explorer.drawer.saved', 'Saved') : t('explorer.drawer.save', 'Save')}
        </button>
        <button type="button" onClick={onCompare} aria-pressed={compared} className={secondary}>
          <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
          {compared ? t('explorer.drawer.compared', 'In comparison') : t('explorer.drawer.compare', 'Compare')}
        </button>
        {typeof window !== 'undefined' && (
          <SocialShare variant="dropdown" url={window.location.href} title={property?.title ?? document.title} image={property?.imageUrl} />
        )}
      </div>
      <button type="button" onClick={() => navigate(paths.property(listingId))} className={cn(secondary, 'w-full')}>
        {t('explorer.drawer.openListing', 'Open full listing')}
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </button>
      {property && modal && (
        <Suspense fallback={null}>
          {modal === 'inquiry' ? (
            <PropertyInquiryModal property={property} isOpen onClose={() => setOpen(null)} defaultName={state.currentUser?.name} defaultEmail={state.currentUser?.email} defaultPhone={state.currentUser?.phone} />
          ) : (
            <ScheduleViewingModal property={property} isOpen onClose={() => setOpen(null)} />
          )}
        </Suspense>
      )}
    </div>
  );
};
