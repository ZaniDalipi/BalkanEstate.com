import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EyeIcon } from '@/src/shared/icons';
import { EyeSlashIcon } from '../auth-modal/authModalIcons';

const inputClasses = "peer w-full px-4 pt-6 pb-2 text-base border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all";
const labelClasses = "absolute left-4 top-2 text-xs text-neutral-500 transition-all peer-placeholder-shown:text-base peer-placeholder-shown:top-4 peer-focus:top-2 peer-focus:text-xs";

interface FloatingPasswordInputProps {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
}

/** A password field with a floating label and a show/hide button. */
const FloatingPasswordInput: React.FC<FloatingPasswordInputProps> = ({ id, label, value, onChange, disabled }) => {
    const { t } = useTranslation(['auth']);
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative">
            <input
                type={visible ? "text" : "password"}
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className={inputClasses}
                placeholder=" "
                required
                disabled={disabled}
                autoComplete="new-password"
            />
            <label htmlFor={id} className={labelClasses}>{label}</label>
            <button
                type="button"
                onClick={() => setVisible(!visible)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
                aria-label={visible ? t('auth:validation.hidePassword', 'Hide password') : t('auth:validation.showPassword', 'Show password')}
            >
                {visible ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
            </button>
        </div>
    );
};

export default FloatingPasswordInput;
