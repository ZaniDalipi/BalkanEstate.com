import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

export type ProfileTab = 'overview' | 'listings' | 'reviews';

interface Props {
  activeTab: ProfileTab;
  setActiveTab: (tab: ProfileTab) => void;
  listingCount: number;
  reviewCount: number;
}

/** The profile's three tabs, with the listing and review counts. */
const ProfileTabBar: React.FC<Props> = ({ activeTab, setActiveTab, listingCount, reviewCount }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="flex border-b border-gray-200 overflow-x-auto scrollbar-hide">
        <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 py-2.5 sm:py-3 md:py-4 px-2 sm:px-3 md:px-6 text-center font-semibold transition-colors min-w-[80px] sm:min-w-[100px] ${activeTab === 'overview' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
        >
            <div className="flex items-center justify-center gap-1 sm:gap-1.5 md:gap-2">
                <SoftIcon name="user" className="w-5 h-5 md:w-6 md:h-6" />
                <span className="text-[11px] sm:text-xs md:text-sm lg:text-base">{t('profilePage.tabs.overview')}</span>
            </div>
        </button>
        <button
            onClick={() => setActiveTab('listings')}
            className={`flex-1 py-2.5 sm:py-3 md:py-4 px-2 sm:px-3 md:px-6 text-center font-semibold transition-colors min-w-[80px] sm:min-w-[100px] ${activeTab === 'listings' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
        >
            <div className="flex items-center justify-center gap-1 sm:gap-1.5 md:gap-2">
                <SoftIcon name="home" className="w-5 h-5 md:w-6 md:h-6" />
                <span className="text-[11px] sm:text-xs md:text-sm lg:text-base">{t('profilePage.tabs.listings')} ({listingCount})</span>
            </div>
        </button>
        <button
            onClick={() => setActiveTab('reviews')}
            className={`flex-1 py-2.5 sm:py-3 md:py-4 px-2 sm:px-3 md:px-6 text-center font-semibold transition-colors min-w-[80px] sm:min-w-[100px] ${activeTab === 'reviews' ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'}`}
        >
            <div className="flex items-center justify-center gap-1 sm:gap-1.5 md:gap-2">
                <SoftIcon name="star" className="w-5 h-5 md:w-6 md:h-6" />
                <span className="text-[11px] sm:text-xs md:text-sm lg:text-base">{t('profilePage.tabs.reviews')} ({reviewCount})</span>
            </div>
        </button>
    </div>
  );
};

export default ProfileTabBar;
