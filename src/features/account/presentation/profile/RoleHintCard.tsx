import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Role } from '../../domain/accountUser';
import { ROLE_HINTS } from '../../domain/roles';
import { HINT_CANCEL, HINT_CARD, ROLE_HINT_STYLE } from './roleStyle';

/** What the picked role offers, with Cancel and "Switch to …". */
export const RoleHintCard: React.FC<{ role: Role; onCancel: () => void; onConfirm: () => void }> = ({ role, onCancel, onConfirm }) => {
  const { t } = useTranslation(['account']);
  const hint = ROLE_HINTS[role];
  const style = ROLE_HINT_STYLE[role];
  return (
    <div className={`${HINT_CARD} ${style.card}`}>
      <div className="flex items-start gap-3">
        <SoftIcon name={style.icon} className="w-9 h-9 flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm leading-tight">{hint.title}</p>
          <p className="text-xs mt-0.5 opacity-80">{hint.description}</p>
          {hint.features.length > 0 && (
            <ul className="mt-2 space-y-1">
              {hint.features.map((f, i) => (
                <li key={i} className="flex items-center gap-2 text-xs opacity-90">
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${style.dot}`} />
                  {f}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <button type="button" onClick={onCancel} className={HINT_CANCEL}>{t('roles.hints.cancel', 'Cancel')}</button>
        <button type="button" onClick={onConfirm} className={`flex-1 px-3 py-2 text-xs font-bold rounded-xl shadow-lg transition-all ${style.confirm}`}>
          {t('roles.hints.switchTo', 'Switch to')} {hint.title}
        </button>
      </div>
    </div>
  );
};

/** An agency member picked private seller: they must leave the agency first. */
export const AgencyBlockCard: React.FC<{ agencyName?: string; onCancel: () => void }> = ({ agencyName, onCancel }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className={`${HINT_CARD} bg-amber-50/80 border-amber-200/60 text-amber-800`}>
      <div className="flex items-start gap-3">
        <span className="text-2xl flex-shrink-0 mt-0.5">&#x26A0;&#xFE0F;</span>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm leading-tight">{t('roles.agencyMemberWarning.title', 'You are part of an agency')}</p>
          <p className="text-xs mt-0.5 opacity-80">
            {t('roles.agencyMemberWarning.description', 'To switch your profile to Private Seller, you must leave {{agencyName}} first. Note: You can still post individual listings as a private seller without switching your profile role.', { agencyName: agencyName || 'your agency' })}
          </p>
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <button type="button" onClick={onCancel} className={HINT_CANCEL}>{t('roles.hints.cancel', 'Cancel')}</button>
      </div>
    </div>
  );
};
