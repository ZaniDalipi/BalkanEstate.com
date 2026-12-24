import React from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeftIcon, HeartIcon, PencilIcon, ShareIcon } from '@/src/shared/icons';
import { NotificationCenter } from '@/src/features/notifications';
import AccountButton from './AccountButton';
import { useHeaderNav } from './useHeaderNav';

interface Props {
  savedAgent: boolean;
  isOwner: boolean;
  onBack: () => void;
  onSaveAgent: () => void;
  onShareAgent: () => void;
  onOpenEditModal: () => void;
}

/** The top bar of an independent agent: back to agents, the badge, and the actions. */
const IndependentNavBar: React.FC<Props> = ({ savedAgent, isOwner, onBack, onSaveAgent, onShareAgent, onOpenEditModal }) => {
  const { t } = useTranslation(['agents', 'nav']);
  const nav = useHeaderNav();
  return (
    <div className="sticky top-0 z-40">
        {/* Dark gradient bar for independent agents */}
        <div className="relative bg-gradient-to-r from-gray-800 to-gray-900">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-0 sm:h-14">
                <div className="flex items-center justify-between sm:h-full gap-2">
                    {/* Back Button */}
                    <button
                        onClick={onBack}
                        className="flex items-center gap-1.5 sm:gap-2 text-white/90 hover:text-white font-medium transition-colors group flex-shrink-0"
                    >
                        <ArrowLeftIcon className="w-4 h-4 sm:w-5 sm:h-5 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-sm sm:text-base">{t('profilePage.header.backToAgents')}</span>
                    </button>

                    {/* Independent Agent Badge - hidden on mobile */}
                    <div className="hidden sm:flex items-center gap-3">
                        <div className="bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full">
                            <span className="text-white font-semibold text-sm">{t('profilePage.header.independentAgent')}</span>
                        </div>
                    </div>

                    {/* Actions - icons only on mobile */}
                    <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                        {isOwner && (
                            <button
                                onClick={onOpenEditModal}
                                className="flex items-center gap-2 p-2 sm:px-3 sm:py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                                title={t('profilePage.header.editProfile')}
                            >
                                <PencilIcon className="w-5 h-5" />
                                <span className="hidden md:inline text-sm font-medium">{t('profilePage.header.editProfile')}</span>
                            </button>
                        )}
                        <button
                            onClick={onSaveAgent}
                            className="flex items-center gap-2 p-2 sm:px-3 sm:py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                            title={savedAgent ? t('profilePage.header.saved') : t('profilePage.header.save')}
                        >
                            <HeartIcon className={`w-5 h-5 ${savedAgent ? 'fill-red-400 text-red-400' : ''}`} />
                            <span className="hidden md:inline text-sm font-medium">{savedAgent ? t('profilePage.header.saved') : t('profilePage.header.save')}</span>
                        </button>
                        <button
                            onClick={onShareAgent}
                            className="flex items-center gap-2 p-2 sm:px-3 sm:py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                            title={t('profilePage.header.share')}
                        >
                            <ShareIcon className="w-5 h-5" />
                            <span className="hidden md:inline text-sm font-medium">{t('profilePage.header.share')}</span>
                        </button>

                        {/* Divider */}
                        <div className="hidden sm:block w-px h-6 bg-white/20 mx-0.5" />

                        {/* Global Nav Actions */}
                        <button
                            onClick={nav.onSubscribe}
                            className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-primary/80 hover:bg-primary text-white rounded-lg transition-all text-sm font-semibold"
                        >
                            {t('nav:subscribe')}
                        </button>
                        <button
                            onClick={nav.onNewListing}
                            className="hidden md:flex items-center gap-1.5 px-3 py-2 bg-secondary/80 hover:bg-secondary text-white rounded-lg transition-all text-sm font-semibold"
                        >
                            + {t('nav:newListing')}
                        </button>
                        <NotificationCenter />
                        <AccountButton onClick={nav.onAccount} />
                    </div>
                </div>
            </div>
        </div>
    </div>
  );
};

export default IndependentNavBar;
