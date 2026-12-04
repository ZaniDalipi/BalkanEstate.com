import React from 'react';
import { useTranslation } from 'react-i18next';
import { CONTACT_CONFIG } from '@/src/shared/config/contact';
import { SoftIcon } from '@/src/shared/illustrations';

/** Email, phone, location and hours, each a link where there is one. */
const ContactInfoCard: React.FC = () => {
  const { t } = useTranslation('contact');
  const contactInfoItems = [
    {
      icon: 'envelope' as const,
      label: t('contact:info.email', 'Email'),
      value: CONTACT_CONFIG.email.contact,
      href: `mailto:${CONTACT_CONFIG.email.contact}`,
    },
    {
      icon: 'phone' as const,
      label: t('contact:info.phone', 'Phone'),
      value: CONTACT_CONFIG.phone.primary,
      href: `tel:${CONTACT_CONFIG.phone.primaryTel}`,
    },
    {
      icon: 'pin' as const,
      label: t('contact:info.location', 'Location'),
      value: t('contact:info.locationValue', 'Balkans Region'),
      href: undefined,
    },
    {
      icon: 'clock' as const,
      label: t('contact:info.hours', 'Business Hours'),
      value: t('contact:info.hoursValue', 'Mon-Fri, 9:00-18:00 CET'),
      href: undefined,
    },
  ];

  return (
    <div className="glass-panel p-6">
      <h3 className="text-lg font-semibold text-neutral-900 mb-5">
        {t('contact:info.heading', 'Get in Touch')}
      </h3>
      <div className="space-y-5">
        {contactInfoItems.map((item) => {
          const content = (
            <div className="flex items-start gap-3.5 group">
              <SoftIcon name={item.icon} className="flex-shrink-0 w-10 h-10 group-hover:scale-105 transition-transform" />
              <div>
                <p className="text-xs text-neutral-500 font-medium uppercase tracking-wider">
                  {item.label}
                </p>
                <p className="text-sm text-neutral-800 font-medium mt-0.5">
                  {item.value}
                </p>
              </div>
            </div>
          );

          if (item.href) {
            return (
              <a
                key={item.label}
                href={item.href}
                className="block hover:opacity-80 transition-opacity"
              >
                {content}
              </a>
            );
          }
          return <div key={item.label}>{content}</div>;
        })}
      </div>
    </div>
  );
};

export default ContactInfoCard;
