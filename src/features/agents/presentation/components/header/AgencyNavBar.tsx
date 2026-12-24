import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/src/shared/types/models';
import { ArrowLeftIcon, HeartIcon, PencilIcon, ShareIcon } from '@/src/shared/icons';
import { NotificationCenter } from '@/src/features/notifications';
import AccountButton from './AccountButton';
import AgencyBrandButton from './AgencyBrandButton';
import { useHeaderNav } from './useHeaderNav';

interface Props {
  agent: Agent;
  savedAgent: boolean;
  isOwner: boolean;
  onBack: () => void;
  onSaveAgent: () => void;
  onShareAgent: () => void;
  onOpenEditModal: () => void;
  headerGradient: string;
  hasCoverImage: string | false | undefined;
  onAgencyClick: () => void;
}

/** The top bar of an agency agent: the agency's cover as glass, back, the agency, and the actions. */
const AgencyNavBar: React.FC<Props> = ({
  agent, savedAgent, isOwner, headerGradient, hasCoverImage, onBack, onSaveAgent, onShareAgent, onOpenEditModal, onAgencyClick,
}) => {
  const { t } = useTranslation(['agents', 'nav']);
  const nav = useHeaderNav();
  return (
    <div className="sticky top-0 z-40">
        <div className="relative h-16 sm:h-[4.5rem]">
            {/* Background Layer - Blurred cover image extending to edges */}
            <div className="absolute inset-0 overflow-hidden">
                {hasCoverImage ? (
                    <>
                        {/* Heavily blurred background fill for sides */}
                        <img
                            src={agent.agencyCoverImage}
                            alt=""
                            className="absolute inset-0 w-full h-full object-cover scale-110 blur-md"
                        />
                        {/* Glass overlay */}
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md" />
                        {/* Subtle gradient shimmer */}
                        <div className="absolute inset-0 bg-gradient-to-r from-white/[0.03] via-white/[0.08] to-white/[0.03]" />
                    </>
                ) : (
                    <>
                        <div className={`absolute inset-0 ${headerGradient}`} />
                        <div className="absolute inset-0 backdrop-blur-sm bg-black/10" />
                    </>
                )}

                {/* Bottom border glow */}
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            </div>

            {/* Navigation Content */}
            <div className="relative h-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-full">
                    {/* Back Button */}
                    <button
                        onClick={onBack}
                        className="flex items-center gap-1.5 text-white/80 hover:text-white font-medium transition-all group bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1.5 rounded-xl border border-white/[0.08]"
                    >
                        <ArrowLeftIcon className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                        <span className="hidden sm:inline text-sm">{t('profilePage.header.back')}</span>
                    </button>

                    <AgencyBrandButton agent={agent} onClick={onAgencyClick} />

                    {/* Actions - Glass buttons */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                        {isOwner && (
                            <button
                                onClick={onOpenEditModal}
                                className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-white/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] rounded-xl transition-all border border-white/[0.08]"
                            >
                                <PencilIcon className="w-4 h-4" />
                                <span className="hidden md:inline text-xs font-medium">{t('profilePage.header.editProfile')}</span>
                            </button>
                        )}
                        <button
                            onClick={onSaveAgent}
                            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-white/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] rounded-xl transition-all border border-white/[0.08]"
                        >
                            <HeartIcon className={`w-4 h-4 ${savedAgent ? 'fill-red-400 text-red-400' : ''}`} />
                            <span className="hidden md:inline text-xs font-medium">{savedAgent ? t('profilePage.header.saved') : t('profilePage.header.save')}</span>
                        </button>
                        <button
                            onClick={onShareAgent}
                            className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 text-white/80 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] rounded-xl transition-all border border-white/[0.08]"
                        >
                            <ShareIcon className="w-4 h-4" />
                            <span className="hidden md:inline text-xs font-medium">{t('profilePage.header.share')}</span>
                        </button>

                        {/* Divider */}
                        <div className="hidden sm:block w-px h-6 bg-white/20 mx-0.5" />

                        {/* Global Nav Actions */}
                        <button
                            onClick={nav.onSubscribe}
                            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-primary/80 hover:bg-primary text-white rounded-xl transition-all text-xs font-semibold border border-white/[0.08]"
                        >
                            <span>{t('nav:subscribe')}</span>
                        </button>
                        <button
                            onClick={nav.onNewListing}
                            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 bg-secondary/80 hover:bg-secondary text-white rounded-xl transition-all text-xs font-semibold border border-white/[0.08]"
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

export default AgencyNavBar;
