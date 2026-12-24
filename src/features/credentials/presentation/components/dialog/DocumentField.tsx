import React, { useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { FieldProblem } from '../../../domain/credentialForm';
import FieldError from './FieldError';
import { LABEL } from './FormField';

interface Props {
  file: File | null;
  problem?: FieldProblem;
  onSelect: (file: File | null) => void;
  onClear: () => void;
}

/** The supporting document: pick a photo or PDF, see its name and size, or take it off. */
const DocumentField: React.FC<Props> = ({ file, problem, onSelect, onClear }) => {
  const { t } = useTranslation(['agents', 'account', 'common']);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const clear = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (inputRef.current) inputRef.current.value = '';
    onClear();
  };
  const frame = problem ? 'border-red-300 bg-red-50/30' : file ? 'border-blue-300 bg-blue-50/30' : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50/20';
  return (
    <div>
      <span className={LABEL}>{t('profilePage.credentials.form.supportingDocument', 'Supporting Document')}</span>
      <div className={`border-2 border-dashed rounded-xl p-5 text-center transition-all ${frame}`}>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,application/pdf"
          onChange={(e) => void onSelect(e.target.files?.[0] || null)}
          className="hidden"
          id={id}
        />
        <label htmlFor={id} className="cursor-pointer block">
          {file ? (
            <div className="flex items-center justify-center gap-3">
              <SoftIcon name="docCheck" className="w-10 h-10 flex-shrink-0" />
              <div className="text-left min-w-0">
                <p className="text-sm font-semibold text-blue-700 truncate max-w-[200px]">{file.name}</p>
                <p className="text-[11px] text-blue-500">
                  {(file.size / 1024).toFixed(0)} {t('account:ui.credentialsSection.kb', 'KB ·')} {file.type.split('/').pop()?.toUpperCase()}
                </p>
              </div>
              <button type="button" onClick={clear} aria-label={t('common:remove', 'Remove')}
                className="p-1.5 hover:bg-red-100 rounded-lg text-red-500 transition-colors">
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div>
              <SoftIcon name="docCheck" className="block w-12 h-12 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-600">{t('profilePage.credentials.form.clickToUpload', 'Click to upload certificate')}</p>
              <p className="text-[11px] text-gray-400 mt-0.5">{t('profilePage.credentials.form.fileTypes', 'JPG, PNG, WebP, or PDF up to 10 MB')}</p>
            </div>
          )}
        </label>
      </div>
      <FieldError id={`${id}-error`} problem={problem} />
    </div>
  );
};

export default DocumentField;
