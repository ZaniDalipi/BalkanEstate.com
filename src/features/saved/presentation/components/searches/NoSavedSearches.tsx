import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import GlassPanel from './GlassPanel';

/** Empty state: offers the example search and a way to start searching. */
const NoSavedSearches: React.FC<{ onSaveExample: () => void; isSaving: boolean }> = ({ onSaveExample, isSaving }) => {
  const { t } = useTranslation(['saved']);
  return (
    <GlassPanel title={t('empty.title')} text={t('empty.description')}>
      <div
        className="mt-6 p-4 rounded-xl border border-white/50 max-w-md mx-auto flex items-center justify-between"
        style={{ background: 'rgba(255,255,255,0.5)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
      >
        <p className="font-semibold text-neutral-700">{t('example.label')}: {t('example.name')}</p>
        <button
          onClick={onSaveExample}
          disabled={isSaving}
          className="px-4 py-2 bg-secondary text-white font-medium rounded-xl shadow-sm hover:bg-opacity-90 transition-colors text-sm"
        >
          + {t('example.save')}
        </button>
      </div>
      <button
        onClick={() => navigate(paths.search())}
        className="mt-8 px-6 py-3 bg-primary text-white font-medium rounded-xl shadow-md hover:bg-primary-dark transition-colors"
      >
        {t('empty.startSearch')}
      </button>
    </GlassPanel>
  );
};

export default NoSavedSearches;
