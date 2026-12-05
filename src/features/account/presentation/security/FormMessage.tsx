import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

/** A form's error (announced) or success message. */
const FormMessage: React.FC<{ type: 'error' | 'success'; message: string }> = ({ type, message }) => {
  const isErr = type === 'error';
  return (
    <div
      role={isErr ? 'alert' : 'status'}
      className={`mb-4 p-3 ${isErr ? 'bg-red-50/60 border-red-200/50' : 'bg-green-50/60 border-green-200/50'} backdrop-blur-sm border rounded-xl flex items-start gap-2`}
    >
      <SoftIcon name={isErr ? 'warning' : 'check'} className="w-6 h-6 flex-shrink-0" />
      <p className={`${isErr ? 'text-red-800' : 'text-green-800'} text-sm`}>{message}</p>
    </div>
  );
};

export default FormMessage;
