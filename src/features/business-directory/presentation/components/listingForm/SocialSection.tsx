import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import type { ListingFields } from '../../hooks/useListingFields';
import { FIELD_LABEL, PLAIN_INPUT, SECTION_CARD, SECTION_TITLE } from './formStyles';

const NETWORKS = [
  { key: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/...' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/...' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/...' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@...' },
] as const;

/** Links to the listing's social profiles. */
const SocialSection: React.FC<{ fields: ListingFields; idPrefix: string }> = ({ fields, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <Animated variant="fadeInUp" delay={200}>
      <div className={`${SECTION_CARD} space-y-4`}>
        <h2 className={SECTION_TITLE}>{t('form.sections.social')}</h2>
        <div className="space-y-3">
          {NETWORKS.map(({ key, label, placeholder }) => (
            <div key={key}>
              <label htmlFor={`${idPrefix}${key}`} className={FIELD_LABEL}>{label}</label>
              <input
                id={`${idPrefix}${key}`}
                type="url"
                value={fields.formData.socialMedia?.[key] || ''}
                onChange={e => fields.handleSocialChange(key, e.target.value)}
                className={PLAIN_INPUT}
                placeholder={placeholder}
              />
            </div>
          ))}
        </div>
      </div>
    </Animated>
  );
};

export default SocialSection;
