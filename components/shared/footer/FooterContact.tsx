import React from 'react';
import { useTranslation } from 'react-i18next';
import { PhoneIcon, EnvelopeIcon, WhatsappIcon } from '../../../constants';
import { CONTACT_CONFIG } from '@/src/shared/config/contact';
import FooterHeading from './FooterHeading';

const [EMAIL_USER, EMAIL_DOMAIN] = CONTACT_CONFIG.email.contact.split('@');

const LINK = 'flex items-center gap-2 @xl:gap-2.5 min-h-[28px] text-slate-400 hover:text-white transition-colors duration-200 group';
const ICON = 'w-3.5 h-3.5 @xl:w-4 @xl:h-4 text-purple-500/70 transition-colors flex-shrink-0';

/** Email, phone and WhatsApp. */
const FooterContact: React.FC = () => {
    const { t } = useTranslation('footer');
    return (
        <div className="min-w-0">
            <FooterHeading accent="from-purple-500 to-pink-500">{t('sections.contact', 'Get In Touch')}</FooterHeading>
            <ul className="space-y-2 @xl:space-y-3">
                <li>
                    <a href={`mailto:${CONTACT_CONFIG.email.contact}`} className={LINK}>
                        <EnvelopeIcon className={`${ICON} group-hover:text-purple-500`} />
                        {/* break after the @ when the column is too narrow for the whole address */}
                        <span className="min-w-0 text-xs @xl:text-sm break-words">
                            {EMAIL_USER}@<wbr />{EMAIL_DOMAIN}
                        </span>
                    </a>
                </li>
                <li>
                    <a href={`tel:${CONTACT_CONFIG.phone.primaryTel}`} className={LINK}>
                        <PhoneIcon className={`${ICON} group-hover:text-purple-500`} />
                        <span className="text-xs @xl:text-sm whitespace-nowrap">{CONTACT_CONFIG.phone.primary}</span>
                    </a>
                </li>
                <li>
                    <a href={`https://wa.me/${CONTACT_CONFIG.social.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className={LINK}>
                        <WhatsappIcon className={`${ICON} group-hover:text-green-500`} />
                        <span className="text-xs @xl:text-sm">WhatsApp</span>
                    </a>
                </li>
            </ul>
        </div>
    );
};

export default FooterContact;
