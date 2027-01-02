import React from 'react';
import { useTranslation } from 'react-i18next';
import { PencilIcon, TrashIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { openPrivateDocument } from '../../data/credentialApi';
import { isPrivateDocumentUrl, type Credential } from '../../domain/credential';
import { formatCredentialDate, isExpired, timeUntilExpiry } from '../../domain/credentialDates';
import { statusDotOf, typeStyleOf } from './credentialStyles';
import { externalHref } from '@/src/shared/utils/externalUrl';

interface Props {
  credential: Credential;
  deleting: boolean;
  /** Given to the agent themself: edit and remove. */
  onEdit?: (credential: Credential) => void;
  onDelete?: (id: string) => void;
}

/** One credential: its kind and state on a coloured band, title and issuer, number and dates, the document, and the owner's actions. */
const CredentialCard: React.FC<Props> = ({ credential: cred, deleting, onEdit, onDelete }) => {
  const { t, i18n } = useTranslation(['agents']);
  const locale = i18n.language || 'en';
  const style = typeStyleOf(cred.type);
  const expired = isExpired(cred.expiryDate);
  const expiresIn = timeUntilExpiry(cred.expiryDate);
  const issued = formatCredentialDate(cred.issueDate, locale);
  const expires = formatCredentialDate(cred.expiryDate, locale);
  const editLabel = t('profilePage.credentials.edit', 'Edit');
  const deleteLabel = t('profilePage.credentials.delete', 'Delete');

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border transition-all duration-200 ${
        deleting ? 'opacity-40 scale-[0.98] pointer-events-none' : 'hover:shadow-lg '
      } ${expired ? 'border-gray-200' : 'border-gray-100'} shadow-sm`}
    >
      {deleting && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-white/60 backdrop-blur-sm">
          <div className="w-6 h-6 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      <div className={`flex items-center justify-between px-4 py-3 ${expired ? 'bg-gray-500' : style.gradient}`}>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-white/95 flex items-center justify-center">
            <SoftIcon name={style.icon} className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/90">{cred.type}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/20 backdrop-blur-sm border border-white/20">
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${expired ? 'bg-gray-200' : statusDotOf(cred.status)}`} />
          <span className="text-[11px] font-semibold text-white whitespace-nowrap">
            {expired ? t('profilePage.credentials.status.expired', 'Expired') : t(`profilePage.credentials.status.${cred.status}`)}
          </span>
        </div>
      </div>

      <div className="px-5 py-4 bg-white">
        <h4 className={`font-bold text-base leading-tight ${expired ? 'text-gray-400' : 'text-gray-900'}`}>{cred.title}</h4>
        <p className={`text-sm font-semibold mt-0.5 ${expired ? 'text-gray-400' : style.accent}`}>{cred.issuer}</p>
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {cred.issueNumber && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 rounded-lg text-[11px] font-mono text-gray-600"># {cred.issueNumber}</span>
          )}
          {issued && (
            <span className="inline-flex items-center gap-1 text-[11px] text-gray-500">
              <SoftIcon name="calendar" className="w-4 h-4" />
              {issued}
            </span>
          )}
          {expires && (
            <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${expired ? 'text-red-500' : expiresIn ? 'text-amber-600' : 'text-gray-500'}`}>
              <span className="text-gray-300">·</span>
              {expired ? `${t('profilePage.credentials.expired', 'Expired')} ${expires}` : `${t('profilePage.credentials.expires', 'Expires')} ${expires}`}
              {!expired && expiresIn && <span className="text-[10px] opacity-75">({expiresIn} {t('profilePage.credentials.left', 'left')})</span>}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between px-5 py-2.5 bg-gray-50/80 border-t border-gray-100">
        {cred.documentUrl ? (
          <a
            href={externalHref(cred.documentUrl)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (!isPrivateDocumentUrl(cred.documentUrl) || !cred.documentPublicId) return;
              e.preventDefault();
              void openPrivateDocument(cred.documentPublicId).catch(() => undefined);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
          >
            <SoftIcon name="docCheck" className="w-4 h-4" />
            {t('profilePage.credentials.viewDocument', 'View Document')}
          </a>
        ) : <div />}
        {onEdit && onDelete && (
          <div className="flex items-center gap-0.5">
            <button type="button" onClick={() => onEdit(cred)} title={editLabel} aria-label={editLabel}
              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors">
              <PencilIcon className="w-3.5 h-3.5" />
            </button>
            <button type="button" onClick={() => onDelete(cred.id)} disabled={deleting} title={deleteLabel} aria-label={deleteLabel}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-40">
              <TrashIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CredentialCard;
