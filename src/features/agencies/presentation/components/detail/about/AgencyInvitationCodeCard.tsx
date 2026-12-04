import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import CopyGlyph from './CopyGlyph';

const BUTTON = 'inline-flex items-center gap-1.5 px-3 py-2 bg-amber-500 text-white text-xs font-semibold rounded-lg hover:bg-amber-600 transition-colors shadow-sm';

interface AgencyInvitationCodeCardProps {
  code?: string;
  onCopy: (code: string) => void;
  onGenerate: () => void;
}

/** The code agents type to ask to join (admins share it), or a button to create one. */
const AgencyInvitationCodeCard: React.FC<AgencyInvitationCodeCardProps> = ({ code, onCopy, onGenerate }) => {
  const t = useAgencyT();
  return (
    <div className="mb-5 p-4 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-xl">
      <div className="flex items-center gap-3 mb-2">
        <SoftIcon name="shield" className="w-6 h-6 flex-shrink-0" />
        <h4 className="font-semibold text-slate-900 text-sm">{t('invitationCode.title', 'Invitation Code')}</h4>
        <span className="text-xs text-slate-400">{t('invitationCode.description', 'Share with agents to join your agency')}</span>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {code ? (
          <>
            <code className="px-3 py-2 bg-white border border-amber-200 rounded-lg font-mono text-sm font-bold text-slate-900 tracking-widest shadow-sm">{code}</code>
            <button onClick={() => onCopy(code)} className={BUTTON}>
              <CopyGlyph />
              {t('invitationCode.copy', 'Copy')}
            </button>
          </>
        ) : (
          <button onClick={onGenerate} className={BUTTON}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t('invitationCode.generate', 'Generate Code')}
          </button>
        )}
      </div>
    </div>
  );
};

export default AgencyInvitationCodeCard;
