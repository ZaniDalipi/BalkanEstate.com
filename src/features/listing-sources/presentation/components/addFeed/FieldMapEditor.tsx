import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface Props {
  fieldMap: Record<string, string>;
  onChange: (fieldMap: Record<string, string>) => void;
  /** Kept by the wizard, so it stays open after going back to the first step. */
  open: boolean;
  onToggle: () => void;
}

/** Which source field fills each listing property: collapsed, editable, removable. */
const FieldMapEditor: React.FC<Props> = ({ fieldMap, onChange, open, onToggle }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <span className="text-sm font-semibold text-gray-700 inline-flex items-center gap-1.5">
          <SoftIcon name="wrench" className="w-5 h-5" />
          {t('listingFeeds:ui.addFeedWizard.fieldMapping', 'Field mapping (')}{Object.keys(fieldMap).length} {t('listingFeeds:ui.addFeedWizard.fields', 'fields)')}
        </span>
        <span className="text-lg text-gray-400 leading-none">{open ? '▼' : '▶'}</span>
      </button>

      {open && (
        <div className="border-t border-gray-200 px-4 py-3 space-y-2.5 bg-gray-50 max-h-72 overflow-y-auto">
          {Object.entries(fieldMap).map(([prop, sourcePath]) => (
            <div key={prop} className="flex gap-2 items-end">
              <label className="flex-1">
                <span className="text-xs font-mono font-medium text-gray-600 block mb-1">{prop}</span>
                <input
                  type="text"
                  value={sourcePath}
                  onChange={(e) => onChange({ ...fieldMap, [prop]: e.target.value })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm font-mono focus:ring-1 focus:ring-primary/50"
                  placeholder={t('listingFeeds:ui.addFeedWizard.eGTitleImages0', 'e.g., title, images[0], $.item.name')}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const next = { ...fieldMap };
                  delete next[prop];
                  onChange(next);
                }}
                className="px-2 py-1.5 text-red-600 hover:bg-red-50 rounded text-lg leading-none font-semibold"
                title={t('listingFeeds:ui.addFeedWizard.removeThisField', 'Remove this field')}
              >
                ×
              </button>
            </div>
          ))}
          <p className="text-xs text-gray-500 mt-3 pt-2 border-t border-gray-300">
            <SoftIcon name="lightbulb" className="inline-block w-4 h-4 mr-1 align-[-3px]" />
            {t('listingFeeds:ui.addFeedWizard.useJsonpathNotationForNested', 'Use JSONPath notation for nested data:')} <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">$.images[0].url</code> {t('listingFeeds:ui.addFeedWizard.orBareKeysForTop', 'or bare keys for top-level:')}  <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">image_url</code>
          </p>
        </div>
      )}
    </div>
  );
};

export default FieldMapEditor;
