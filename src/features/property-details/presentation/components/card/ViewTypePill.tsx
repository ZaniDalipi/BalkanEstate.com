import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { viewTypeDisplay } from './luxuryDisplay';

/** The view a luxury villa has, on its photo. */
const ViewTypePill: React.FC<{ viewType?: string }> = ({ viewType }) => {
  const { t } = useTranslation('property');
  const view = viewType ? viewTypeDisplay(t)[viewType] : undefined;
  if (!view) return null;
  return (
    <div className="absolute bottom-3 left-3 z-20 pointer-events-none">
      <span className="bg-black/50 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-[4px] rounded-full flex items-center gap-1 shadow">
        <SoftIcon name={view.icon} className="w-4 h-4" />
        {view.label}
      </span>
    </div>
  );
};

export default ViewTypePill;
