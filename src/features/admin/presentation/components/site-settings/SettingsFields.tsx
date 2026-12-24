import React from 'react';
import { fieldsOf, textOf } from '../../../domain/siteSettingsFields';
import { useSiteSettingsFormContext } from './SiteSettingsFormContext';

const INPUT_CLASS =
  'w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm transition-shadow';

const FieldLabel: React.FC<{ label: string; description?: string }> = ({ label, description }) => (
  <>
    <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
    {description && (
      <p className="text-xs text-gray-500 mb-1.5">{description}</p>
    )}
  </>
);

/** A one-line text setting. */
export const SettingsField: React.FC<{
  label: string;
  field: string;
  placeholder?: string;
  type?: string;
  description?: string;
}> = ({ label, field, placeholder = '', type = 'text', description }) => {
  const { form, updateField } = useSiteSettingsFormContext();
  return (
    <div>
      <FieldLabel label={label} description={description} />
      <input
        type={type}
        value={textOf(form, field)}
        onChange={e => updateField(field, e.target.value)}
        placeholder={placeholder}
        className={INPUT_CLASS}
      />
    </div>
  );
};

/** A multi-line text setting. */
export const SettingsTextarea: React.FC<{ label: string; field: string; rows?: number; description?: string }> = ({
  label, field, rows = 3, description,
}) => {
  const { form, updateField } = useSiteSettingsFormContext();
  return (
    <div>
      <FieldLabel label={label} description={description} />
      <textarea
        value={textOf(form, field)}
        onChange={e => updateField(field, e.target.value)}
        rows={rows}
        className={INPUT_CLASS}
      />
    </div>
  );
};

/** A colour in a settings group: a picker and its hex text. */
export const SettingsColorField: React.FC<{ label: string; parent: string; field: string }> = ({ label, parent, field }) => {
  const { form, updateNestedField } = useSiteSettingsFormContext();
  const value = textOf(fieldsOf(form)[parent], field);
  return (
    <div className="flex items-center gap-3 bg-gray-50 rounded-lg p-3">
      <input
        type="color"
        value={value || '#000000'}
        onChange={e => updateNestedField(parent, field, e.target.value)}
        className="w-10 h-10 rounded-lg border border-gray-300 cursor-pointer p-0.5"
      />
      <div className="flex-1 min-w-0">
        <label className="block text-xs font-medium text-gray-600 mb-0.5">{label}</label>
        <input
          type="text"
          value={value}
          onChange={e => updateNestedField(parent, field, e.target.value)}
          className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm font-mono bg-white"
        />
      </div>
    </div>
  );
};

/** A social profile link (in `socialLinks`). */
export const SettingsSocialField: React.FC<{ label: string; field: string; placeholder: string }> = ({ label, field, placeholder }) => {
  const { form, updateNestedField } = useSiteSettingsFormContext();
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type="url"
        value={textOf(form.socialLinks, field)}
        onChange={e => updateNestedField('socialLinks', field, e.target.value)}
        placeholder={placeholder}
        className={INPUT_CLASS}
      />
    </div>
  );
};
