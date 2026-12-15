import React from 'react';
import type { AgencyEditForm } from '../../../../domain/agencyEditForm';

export const INPUT = 'w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors text-sm';

export type SetEditForm = React.Dispatch<React.SetStateAction<AgencyEditForm>>;

export interface EditSectionProps {
  form: AgencyEditForm;
  setForm: SetEditForm;
}

/** A labelled field of the edit dialog. */
export const Field: React.FC<{ label: React.ReactNode; className?: string; children: React.ReactNode }> = ({ label, className = 'text-xs font-medium text-slate-600 mb-1.5', children }) => (
  <div>
    <label className={`block ${className}`}>{label}</label>
    {children}
  </div>
);

/** A section heading with its coloured dot. */
export const SectionTitle: React.FC<{ dot: string; children: React.ReactNode }> = ({ dot, children }) => (
  <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2">
    <span className={`w-1.5 h-1.5 rounded-full ${dot}`}></span>
    {children}
  </h4>
);

/** A text input bound to one string field of the form. */
export const TextInput: React.FC<EditSectionProps & {
  field: 'name' | 'email' | 'website' | 'address' | 'city' | 'country' | 'zipCode' | 'facebookUrl' | 'instagramUrl' | 'linkedinUrl' | 'twitterUrl';
  type?: 'text' | 'email' | 'url';
  placeholder?: string;
  required?: boolean;
}> = ({ form, setForm, field, type = 'text', placeholder, required }) => (
  <input
    type={type}
    value={form[field]}
    onChange={e => { const value = e.target.value; setForm(prev => ({ ...prev, [field]: value })); }}
    className={INPUT}
    placeholder={placeholder}
    required={required}
  />
);
