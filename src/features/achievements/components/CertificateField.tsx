import React, { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TrashIcon } from '@/constants';
import CircleSpinner from '@/src/shared/components/ui/CircleSpinner';
import { SoftIcon } from '@/src/shared/illustrations';
import { CERTIFICATE_ACCEPT, MAX_CERTIFICATE_MB, readableSize } from '../utils/certificateFile';

interface Props {
  file?: File;
  /** The certificate that is stored already. */
  storedAt?: string;
  preparing: boolean;
  error?: string;
  onChoose: (file: File) => void;
  onRemove: () => void;
}

const BOX = 'flex min-h-[64px] w-full items-center gap-3 rounded-xl border-2 p-3 text-left';

/** The certificate itself: a PDF or a photo, tapped, taken with the camera or dropped here. */
const CertificateField: React.FC<Props> = ({ file, storedAt, preparing, error, onChoose, onRemove }) => {
  const { t } = useTranslation(['common']);
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const errorId = useId();
  const choose = (chosen?: File) => { if (chosen && !preparing) onChoose(chosen); };
  const has = !!file || !!storedAt;

  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); choose(e.dataTransfer.files[0]); }}>
      <p className="mb-1 text-sm font-medium text-neutral-700">{t('common:achievements.document.label', 'Certificate')}</p>
      <input ref={input} type="file" accept={`${CERTIFICATE_ACCEPT},.heic,.heif`} className="hidden" data-testid="certificate-file"
        onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ''; }} />
      {preparing ? (
        <div className={`${BOX} border-neutral-200`}><CircleSpinner size="xs" /><span className="text-sm text-neutral-600">{t('common:achievements.document.preparing', 'Preparing the file…')}</span></div>
      ) : has ? (
        <div className={`${BOX} border-emerald-300 bg-emerald-50/50`}>
          <SoftIcon name="docCheck" className="h-9 w-9 flex-shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-neutral-800">{file?.name ?? t('common:achievements.document.attached', 'A certificate is attached')}</p>
            <div className="flex flex-wrap items-center gap-x-4 text-xs text-neutral-500">
              {file && <span>{readableSize(file.size)}</span>}
              {!file && storedAt && <a href={storedAt} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center font-medium text-primary underline">{t('common:achievements.viewDocument', 'View Document')}</a>}
              <button type="button" onClick={() => input.current?.click()} className="inline-flex min-h-[44px] items-center font-medium text-primary underline">{t('common:achievements.document.replace', 'Choose another file')}</button>
            </div>
          </div>
          <button type="button" onClick={onRemove} aria-label={t('common:achievements.document.remove', 'Remove the certificate')} className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-red-600 hover:bg-red-50">
            <TrashIcon className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} aria-describedby={error ? errorId : undefined}
          className={`${BOX} border-dashed transition-colors ${error ? 'border-red-400' : over ? 'border-primary bg-primary/5' : 'border-neutral-300 hover:border-primary hover:bg-primary/5'}`}>
          <SoftIcon name="docCheck" className="h-9 w-9 flex-shrink-0" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-neutral-800">{t('common:achievements.document.choose', 'Upload a PDF or a photo')}</span>
            <span className="block text-xs text-neutral-500">{t('common:achievements.document.hint', 'PDF, JPG, PNG or HEIC, up to {{max}} MB. Everybody who visits the page can open it.', { max: MAX_CERTIFICATE_MB })}</span>
          </span>
        </button>
      )}
      {error && <p id={errorId} role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default CertificateField;
