import React from 'react';
import { LogoIcon } from '@/src/shared/icons';

/** The plain card with the logo that the account pages (reset, verify) sit in. */
const AuthCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="min-h-screen flex items-center justify-center bg-primary/5 p-4" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
        <div className="max-w-md w-full bg-white rounded-2xl shadow-md p-8">
            <div className="flex justify-center mb-6">
                <LogoIcon className="w-12 h-12" />
            </div>
            {children}
        </div>
    </div>
);

export default AuthCard;
