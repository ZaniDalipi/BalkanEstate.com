import React from 'react';
import { useTranslation } from 'react-i18next';

/** The title with the import and add buttons. */
const DestinationsHeader: React.FC<{ importing: boolean; handleImport: () => void; onAdd: () => void }> = ({ importing, handleImport, onAdd }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="flex items-start justify-between gap-3">
        <div>
            <h2 className="text-lg font-bold text-gray-900">
                {t('admin:villaDestinations.title', 'Villa Destinations')}
            </h2>
            <p className="text-sm text-gray-500">
                {t('admin:villaDestinations.subtitle', 'Places shown in the home-page villa showcase. Upload a photo to replace the stand-in city image.')}
            </p>
        </div>
        <div className="flex flex-shrink-0 gap-2">
            <button
                onClick={handleImport}
                disabled={importing}
                className="rounded-lg bg-neutral-100 px-3.5 py-2 text-sm font-semibold text-gray-700 hover:bg-neutral-200 disabled:opacity-50"
            >
                {importing
                    ? t('admin:villaDestinations.importing', 'Importing…')
                    : t('admin:villaDestinations.import', 'Import built-in places')}
            </button>
            <button
                onClick={onAdd}
                className="rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
                + {t('admin:villaDestinations.add', 'Add destination')}
            </button>
        </div>
    </div>
  );
};

export default DestinationsHeader;
