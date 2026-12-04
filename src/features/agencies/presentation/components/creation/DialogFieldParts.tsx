import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

/** The required-field star. */
export const Required: React.FC = () => <span className="text-red-500 ml-0.5">*</span>;

/** The field's error, if it has one. */
export const FieldError: React.FC<{ field: string; fieldErrors: Record<string, string> }> = ({ field, fieldErrors }) =>
  fieldErrors[field] ? (
    <p role="alert" className="flex items-center gap-1 text-xs text-red-600 mt-1.5 font-medium">
      <SoftIcon name="warning" className="w-4 h-4 flex-shrink-0" />
      {fieldErrors[field]}
    </p>
  ) : null;
