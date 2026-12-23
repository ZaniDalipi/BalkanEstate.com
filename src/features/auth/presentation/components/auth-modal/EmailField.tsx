import React from 'react';
import { useTranslation } from 'react-i18next';
import ValidationError from './ValidationError';
import { glassInputClasses } from './authInputStyles';
import type { AuthFields } from '../../hooks/useAuthFields';

/** The email field, shared by sign-in, sign-up and the reset form. */
const EmailField: React.FC<{ fields: AuthFields; id: string; className?: string }> = ({ fields, id, className }) => {
    const { t } = useTranslation(['auth']);
    return (
        <div className={className}>
            <input
                type="email"
                id={id}
                value={fields.email}
                onChange={e => fields.changeEmail(e.target.value)}
                onBlur={() => fields.blur('email')}
                className={glassInputClasses(!!fields.fieldErrors.email && !!fields.touched.email)}
                placeholder={t('auth:login.email')}
                autoComplete="email"
            />
            <ValidationError
                message={fields.fieldErrors.email}
                show={!!fields.touched.email && !!fields.fieldErrors.email}
            />
        </div>
    );
};

export default EmailField;
