import React from 'react';
import { useTranslation } from 'react-i18next';

/** Tenant (or, for daily lets, guest) requirements as chips. */
const TenantRequirements: React.FC<{ requirements: string[]; isDaily: boolean }> = ({ requirements, isDaily }) => {
  const { t } = useTranslation(['rental']);
  return (
    <div className="mt-5 pt-4 border-t border-neutral-100">
      <p className="text-xs text-neutral-500 mb-2">
        {isDaily
          ? t('rental:details.guestRequirements', 'Guest Requirements')
          : t('rental:details.tenantRequirements')}
      </p>
      <div className="flex flex-wrap gap-2">
        {requirements.map((req, index) => (
          <span
            key={index}
            className="inline-flex items-center text-xs bg-neutral-100 text-neutral-700 px-2.5 py-1 rounded-full border border-neutral-200"
          >
            {req}
          </span>
        ))}
      </div>
    </div>
  );
};

export default TenantRequirements;
