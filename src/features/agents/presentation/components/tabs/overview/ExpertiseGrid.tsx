import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  specializations?: string[];
}

/** The agent's specialisations (with an icon each), or three typical ones when none are given. */
const ExpertiseGrid: React.FC<Props> = ({ specializations }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div>
        <h3 className="text-xl font-bold text-gray-900 mb-6">{t('profilePage.expertise.title')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {specializations && specializations.length > 0 ? (
                specializations.map((spec) => (
                    <div key={spec} className="bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 transition-colors group hover:shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                                {spec.includes('Luxury') ? <SoftIcon name="crown" className="w-7 h-7" /> :
                                 spec.includes('Commercial') ? <SoftIcon name="store" className="w-7 h-7" /> :
                                 spec.includes('Investment') ? <SoftIcon name="moneybag" className="w-7 h-7" /> :
                                 <SoftIcon name="home" className="w-7 h-7" />}
                            </div>
                            <span className="font-semibold text-gray-800">{spec}</span>
                        </div>
                    </div>
                ))
            ) : (
                <>
                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-blue-100 rounded-lg">
                                <SoftIcon name="home" className="w-7 h-7" />
                            </div>
                            <span className="font-semibold text-gray-800">{t('profilePage.expertise.residential')}</span>
                        </div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-green-100 rounded-lg">
                                <SoftIcon name="user" className="w-7 h-7" />
                            </div>
                            <span className="font-semibold text-gray-800">{t('profilePage.expertise.firstTimeBuyers')}</span>
                        </div>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-purple-100 rounded-lg">
                                <SoftIcon name="landmark" className="w-7 h-7" />
                            </div>
                            <span className="font-semibold text-gray-800">{t('profilePage.expertise.propertyManagement')}</span>
                        </div>
                    </div>
                </>
            )}
        </div>
    </div>
  );
};

export default ExpertiseGrid;
