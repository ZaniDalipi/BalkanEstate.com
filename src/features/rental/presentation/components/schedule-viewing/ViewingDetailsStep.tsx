import React from 'react';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import type { ScheduleViewingState } from '../../hooks/schedule-viewing/useScheduleViewing';

/** Step 2: name, email, phone and a message, with their errors. */
const ViewingDetailsStep: React.FC<{ v: ScheduleViewingState }> = ({ v }) => {
    const { t, name, setName, email, setEmail, phone, setPhone, message, setMessage, fieldErrors, setFieldErrors } = v;
    return (
        <div className="space-y-4">
            <p className="text-sm text-neutral-500">
                {t('rental:viewing.enterDetails', 'Enter your contact details so the owner can confirm.')}
            </p>
            <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">{t('rental:viewing.name', 'Full Name')} <span className="text-red-500">*</span></label>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => { setName(e.target.value); setFieldErrors(prev => ({ ...prev, name: '' })); }}
                    className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
                        fieldErrors.name ? 'border-red-300 bg-red-50' : 'border-neutral-200'
                    }`}
                    placeholder={t('rental:viewing.placeholders.name', 'John Doe')}
                />
                {fieldErrors.name && <p className="text-xs text-red-500 mt-1">{fieldErrors.name}</p>}
            </div>
            <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">{t('rental:viewing.email', 'Email')} <span className="text-red-500">*</span></label>
                <input
                    type="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setFieldErrors(prev => ({ ...prev, email: '' })); }}
                    className={`w-full px-3 py-2.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all ${
                        fieldErrors.email ? 'border-red-300 bg-red-50' : 'border-neutral-200'
                    }`}
                    placeholder={t('rental:viewing.placeholders.email', 'john@example.com')}
                />
                {fieldErrors.email && <p className="text-xs text-red-500 mt-1">{fieldErrors.email}</p>}
            </div>
            <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">{t('rental:viewing.phone', 'Phone')} <span className="text-neutral-400">({t('rental:viewing.optional', 'optional')})</span></label>
                <PhoneInput
                    value={phone}
                    onChange={setPhone}
                />
            </div>
            <div>
                <label className="block text-xs font-medium text-neutral-600 mb-1">{t('rental:viewing.message', 'Message')} <span className="text-neutral-400">({t('rental:viewing.optional', 'optional')})</span></label>
                <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2.5 text-sm border border-neutral-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    placeholder={t('rental:viewing.messagePlaceholder', 'Any questions or preferences...')}
                />
            </div>
        </div>
    );
};

export default ViewingDetailsStep;
