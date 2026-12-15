import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const ROW = 'flex items-center gap-3 p-3 bg-white rounded-lg border border-slate-100 hover:border-primary/30 hover:shadow-md transition-all group';
const ICON = 'w-10 h-10 flex-shrink-0 group-hover:scale-110 transition-transform duration-300';
const VALUE = 'font-semibold text-slate-700 group-hover:text-primary transition-colors';

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-xs text-slate-400 font-medium">{children}</div>
);
const LinkRow: React.FC<{ href: string; icon: SoftIconName; label: string; children: React.ReactNode; external?: boolean }> = ({ href, icon, label, children, external }) => (
  <a href={href} className={ROW} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
    <SoftIcon name={icon} className={ICON} />
    <div className={external ? 'min-w-0 flex-1' : undefined}>
      <Label>{label}</Label>
      {children}
    </div>
  </a>
);

/** Phone, email, address and website. */
const AgencyContactCard: React.FC<{ agency: AgencyDetail }> = ({ agency }) => {
  const t = useAgencyT();
  const website = agency.website;
  return (
    <div className="bg-slate-50/80 rounded-xl p-5 border border-slate-200/60">
      <div className="flex items-center gap-2 mb-4">
        <SoftIcon name="phone" className="w-8 h-8 flex-shrink-0" />
        <h3 className="text-sm font-bold text-slate-900">{t('agencyDetails:about.getInTouch', 'Get in Touch')}</h3>
      </div>
      <div className="space-y-3">
        <LinkRow href={`tel:${agency.phone}`} icon="phone" label={t('agencyDetails:labels.call', 'Phone')}>
          <span className={VALUE}>{agency.phone}</span>
        </LinkRow>
        <LinkRow href={`mailto:${agency.email}`} icon="envelope" label={t('agencyDetails:labels.email')}>
          <span className={VALUE}>{agency.email}</span>
        </LinkRow>
        {agency.address && (
          <div className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-100">
            <SoftIcon name="pin" className="w-10 h-10 flex-shrink-0" />
            <div>
              <Label>{t('agencyDetails:about.address', 'Address')}</Label>
              <span className="font-medium text-slate-700 text-sm leading-snug">{agency.address}</span>
            </div>
          </div>
        )}
        {website && (
          <LinkRow href={website.startsWith('http') ? website : `https://${website}`} icon="globe" label={t('agencyDetails:labels.website')} external>
            <span className={`${VALUE} text-sm truncate block`}>{website}</span>
          </LinkRow>
        )}
      </div>
    </div>
  );
};

export default AgencyContactCard;
