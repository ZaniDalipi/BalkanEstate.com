import React from 'react';
import { useTranslation } from 'react-i18next';
import { CITY_FIELD, CITY_LABEL, type CityFieldProps } from './cityFieldProps';

/** The panel order and the "show on the home page" switch. */
const CitySettingsFields: React.FC<CityFieldProps> = ({ draft, set }) => {
    const { t } = useTranslation(['admin']);
    return (
        <div className="grid grid-cols-2 gap-3">
            <div>
                <label className={CITY_LABEL} htmlFor="cs-order">{t('admin:cityShowcase.order', 'Order')}</label>
                <input id="cs-order" className={CITY_FIELD} value={draft.displayOrder} onChange={e => set({ displayOrder: e.target.value })} inputMode="numeric" />
            </div>
            <label className="flex items-end gap-2 pb-2 text-sm text-gray-700">
                <input type="checkbox" checked={draft.isActive} onChange={e => set({ isActive: e.target.checked })} />
                {t('admin:cityShowcase.active', 'Show on the home page')}
            </label>
        </div>
    );
};

export default CitySettingsFields;
