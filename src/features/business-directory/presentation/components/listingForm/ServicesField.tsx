import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ADD_BUTTON, FIELD_LABEL } from './formStyles';

interface ServicesFieldProps {
  services: string[] | undefined;
  /** Adds a service; false when it was not added. */
  onAdd: (service: string) => boolean;
  onRemove: (service: string) => void;
}

/** The services offered: typed one at a time (Enter adds), shown as removable chips. */
const ServicesField: React.FC<ServicesFieldProps> = ({ services, onAdd, onRemove }) => {
  const { t } = useTranslation('businessDirectory');
  const [input, setInput] = useState('');
  const add = () => { if (onAdd(input)) setInput(''); };
  return (
    <div>
      <label className={FIELD_LABEL}>{t('form.fields.services')}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          maxLength={100}
          className="flex-1 px-4 py-2.5 border border-neutral-300 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
          placeholder={t('form.placeholders.service')}
        />
        <button type="button" onClick={add} className={ADD_BUTTON}>{t('form.addService')}</button>
      </div>
      {services && services.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {services.map(service => (
            <span key={service} className="inline-flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary rounded-lg text-sm font-medium">
              {service}
              <button type="button" onClick={() => onRemove(service)} className="hover:text-red-500 transition-colors" aria-label={`Remove ${service}`}>
                &times;
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ServicesField;
