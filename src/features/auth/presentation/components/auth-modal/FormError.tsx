import React from 'react';
import { AlertIcon } from './authModalIcons';

/** The form's own error (the server's answer), above the fields. */
const FormError: React.FC<{ message: string | null; animated?: boolean }> = ({ message, animated = false }) => {
    if (!message) return null;
    return (
        <div role="alert" className={`mb-4 flex items-start gap-2 px-4 py-3 rounded-2xl bg-red-50/80 backdrop-blur-sm border border-red-200/50${animated ? ' animate-in slide-in-from-top-2 duration-300' : ''}`}>
            <AlertIcon className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <span className="text-sm text-red-600 font-medium">{message}</span>
        </div>
    );
};

export default FormError;
