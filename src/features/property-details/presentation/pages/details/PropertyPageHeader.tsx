import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property, User } from '@/src/shared/types';
import { ArrowLeftIcon } from '@/src/shared/icons';
import { Breadcrumbs, generatePropertyBreadcrumbs } from '@/src/shared/components/seo';
import { useFastTap } from '@/src/shared/interaction/useFastTap';
import { useBreadcrumbCollapse } from './useBreadcrumbCollapse';
import HeaderStats from './HeaderStats';
import ActionDeck from './ActionDeck';

interface PropertyPageHeaderProps {
  property: Property;
  /** Only what the account button shows. */
  currentUser: Pick<User, 'id' | 'name' | 'avatarUrl' | 'gender' | 'avatarOptions'> | null | undefined;
  isFavorited: boolean;
  /** The owner's buttons, shown before the action deck. */
  ownerActions: React.ReactNode;
  onBack: () => void;
  onShare: () => void;
  onFavorite: () => void;
  onAccount: () => void;
}

/**
 * The sticky header: breadcrumbs (folding away on phones while scrolling down), then one
 * row with Back, the listing's stats and the actions. Padding stays tight at every width:
 * every pixel of a sticky bar is taken off the photo below for the whole page.
 */
const PropertyPageHeader: React.FC<PropertyPageHeaderProps> = ({ property, currentUser, isFavorited, ownerActions, onBack, onShare, onFavorite, onAccount }) => {
  const { t } = useTranslation('property');
  const collapsed = useBreadcrumbCollapse();
  // Back resolves on the finger lifting, not on the click: the button sits in the strip
  // the swipe-back gesture watches, where a cancelled touchmove also cancels the click.
  const backTapProps = useFastTap(onBack);

  return (
    <div data-thumb-rail-top-edge className="bg-white/80 backdrop-blur-sm shadow-sm sticky top-0 z-10" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <div className={`px-3 sm:px-4 overflow-hidden transition-all duration-300 ease-in-out hidden sm:block ${collapsed ? 'max-h-0 opacity-0 py-0' : 'max-h-20 opacity-100 pt-1.5 pb-0.5'}`}>
        <Breadcrumbs items={generatePropertyBreadcrumbs({ id: property.id, address: property.address, city: property.city, country: property.country })} />
      </div>

      <div className="px-2 xs:px-3 sm:px-4 py-1.5 sm:py-2 md:py-2.5 flex items-center justify-between gap-1 xs:gap-2">
        <button
          {...backTapProps}
          type="button"
          // `before:` is hit slop: a transparent box past the button's edges, so a thumb
          // landing just beside the arrow still hits it, without moving the layout.
          // 48px touch target on phones, 40px from `md` where the pointer is a mouse.
          className="relative flex items-center justify-start gap-1.5 sm:gap-2 text-primary font-semibold rounded-full text-sm sm:text-base min-h-[48px] md:min-h-[40px] min-w-[48px] px-2 -ml-2 touch-manipulation select-none transition-[transform,background-color] duration-150 active:scale-[0.96] active:bg-primary/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 before:content-[''] before:absolute before:-inset-x-2 before:-inset-y-1.5"
          aria-label={t('property:navigation.goBackToSearch')}
        >
          <ArrowLeftIcon className="w-5 h-5" />
          <span className="hidden xs:inline">{t('property:navigation.back')}</span>
        </button>

        <HeaderStats property={property} />

        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 md:gap-3">
          {ownerActions}
          <ActionDeck
            isSold={property.status === 'sold'}
            isFavorited={isFavorited}
            currentUser={currentUser}
            onShare={onShare}
            onFavorite={onFavorite}
            onAccount={onAccount}
          />
        </div>
      </div>
    </div>
  );
};

export default PropertyPageHeader;
