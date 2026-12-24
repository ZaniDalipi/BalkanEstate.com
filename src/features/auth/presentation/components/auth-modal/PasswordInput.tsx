import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { EyeIcon } from '@/src/shared/icons';
import { EyeSlashIcon } from './authModalIcons';
import { glassInputClasses } from './authInputStyles';

interface PasswordInputProps {
    id: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur: () => void;
    hasError: boolean;
    placeholder: string;
    autoComplete?: string;
}

/** A password field with a show/hide button. */
const PasswordInput: React.FC<PasswordInputProps> = ({ id, value, onChange, onBlur, hasError, placeholder, autoComplete }) => {
    const { t } = useTranslation(['auth']);
    const [visible, setVisible] = useState(false);
    return (
        <div className="relative">
            <input
                type={visible ? "text" : "password"}
                id={id}
                value={value}
                onChange={onChange}
                onBlur={onBlur}
                className={`${glassInputClasses(hasError)} pr-12`}
                placeholder={placeholder}
                autoComplete={autoComplete}
            />
            <button
                type="button"
                onClick={() => setVisible(!visible)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 focus:outline-none transition-colors p-1 rounded-lg hover:bg-white/50"
                aria-label={visible ? t('auth:validation.hidePassword', 'Hide password') : t('auth:validation.showPassword', 'Show password')}
            >
                {visible ? (
                    <EyeSlashIcon className="w-5 h-5" />
                ) : (
                    <EyeIcon className="w-5 h-5" />
                )}
            </button>
        </div>
    );
};

export default PasswordInput;
