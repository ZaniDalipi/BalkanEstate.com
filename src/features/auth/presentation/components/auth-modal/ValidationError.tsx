import React from 'react';
import { AlertIcon } from './authModalIcons';

/** A field's error, sliding open under it. */
const ValidationError: React.FC<{ message?: string; show: boolean }> = ({ message, show }) => (
    <div className={`overflow-hidden transition-all duration-300 ease-out ${show && message ? 'max-h-20 opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>
        <div role={show && message ? "alert" : undefined} className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-red-50/80 backdrop-blur-sm border border-red-200/50">
            <AlertIcon className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5 " />
            <span className="text-sm text-red-600 font-medium">{message}</span>
        </div>
    </div>
);

export default ValidationError;
