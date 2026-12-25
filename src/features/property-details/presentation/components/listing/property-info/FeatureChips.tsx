import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

const listed = (items: unknown): items is string[] => Array.isArray(items) && items.length > 0;

/** The special features and materials, as chips; nothing when there are none. */
export const FeatureChips: React.FC<{ specialFeatures: unknown; materials: unknown }> = ({ specialFeatures, materials }) => {
  const { t } = useTranslation(['property', 'agents']);
  if (!listed(specialFeatures) && !listed(materials)) return null;

  return (
    <div className="mt-6 pt-6 border-t border-neutral-200">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {listed(specialFeatures) && (
          <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/50">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-semibold text-neutral-800">{t('details.specialFeatures')}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {specialFeatures.map((feature) => (
                <span key={feature} className="px-2.5 py-1 text-xs font-medium rounded-full bg-amber-100 text-amber-700">
                  {feature}
                </span>
              ))}
            </div>
          </div>
        )}
        {listed(materials) && (
          <div className="p-4 rounded-xl bg-slate-50/50 border border-slate-200/50">
            <div className="flex items-center gap-2 mb-3">
              <SoftIcon name="cube" className="w-6 h-6" />
              <span className="font-semibold text-neutral-800">{t('details.materials')}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {materials.map((material) => (
                <span key={material} className="px-2.5 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700">
                  {material}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
