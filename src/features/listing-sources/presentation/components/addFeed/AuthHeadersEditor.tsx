import React from 'react';
import { useTranslation } from 'react-i18next';
import type { HeaderRow } from '../../../domain/feedDetection';

/** Extra request headers of a custom API: name/value rows, added and removed. */
const AuthHeadersEditor: React.FC<{
  rows: HeaderRow[];
  onChange: (rows: HeaderRow[]) => void;
  addLabel: string;
}> = ({ rows, onChange, addLabel }) => {
  const { t } = useTranslation();
  const set = (idx: number, field: 'key' | 'value', val: string) => {
    const next = rows.map((r, i) => (i === idx ? { ...r, [field]: val } : r));
    onChange(next);
  };
  const remove = (idx: number) => onChange(rows.filter((_, i) => i !== idx));
  const add = () => onChange([...rows, { key: '', value: '' }]);

  return (
    <div className="space-y-2">
      {rows.map((row, idx) => (
        <div key={idx} className="flex gap-2 items-center">
          <input
            type="text"
            value={row.key}
            onChange={(e) => set(idx, 'key', e.target.value)}
            placeholder={t('listingFeeds:ui.addFeedWizard.headerName', 'Header name')}
            className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/30"
          />
          <input
            type="text"
            value={row.value}
            onChange={(e) => set(idx, 'value', e.target.value)}
            placeholder={t('listingFeeds:ui.addFeedWizard.value', 'Value')}
            className="flex-[2] px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/30"
          />
          <button
            type="button"
            onClick={() => remove(idx)}
            className="text-gray-400 hover:text-red-500 text-lg leading-none px-1"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={add}
        className="text-sm text-primary hover:text-primary-dark font-medium"
      >
        + {addLabel}
      </button>
    </div>
  );
};

export default AuthHeadersEditor;
