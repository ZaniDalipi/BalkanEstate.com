import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import { PhoneIcon } from '@/src/shared/icons';
import { isRentalExpired } from '../../../../domain/rentalStatus';
import { SellerIdentity } from './SellerIdentity';
import { MessengerButtons } from './MessengerButtons';
import { RentedNotice } from './RentedNotice';

interface Props {
  property: Property;
  isCreatingConversation: boolean;
  onContactSeller: () => void;
  onEmail: () => void;
}

/** The seller, then call, WhatsApp and Viber, message (a chat) and an email inquiry. */
export const ContactSellerCard: React.FC<Props> = ({ property, isCreatingConversation, onContactSeller, onEmail }) => {
  const { t } = useTranslation(['property', 'rental', 'common']);
  return (
    <div className="bg-white p-4 rounded-xl shadow-lg border border-neutral-200">
      <h3 className="text-base sm:text-lg font-bold text-neutral-800 mb-4">{t('property:actions.contactSeller')}</h3>

      <SellerIdentity property={property} />

      {/* Contact Buttons */}
      <div className="space-y-2.5 sm:space-y-2">
        {property.status === 'sold' ? (
          <div className="w-full flex justify-center items-center gap-2 py-3 sm:py-2.5 px-4 border border-neutral-300 rounded-xl shadow-sm text-sm font-medium text-neutral-400 bg-neutral-100 cursor-not-allowed min-h-[48px]">
            <PhoneIcon className="w-5 h-5 sm:w-4 sm:h-4" />
            {t('property:actions.propertySold')}
          </div>
        ) : (
          <a
            href={`tel:${property.seller?.phone}`}
            className="w-full flex justify-center items-center gap-2 py-3 sm:py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-primary hover:bg-primary-dark active:opacity-90 transition-colors min-h-[48px]"
          >
            <PhoneIcon className="w-5 h-5 sm:w-4 sm:h-4" />
            {property.seller?.phone || t('property:actions.callSeller')}
          </a>
        )}

        {property.status !== 'sold' && property.seller?.phone && (
          <MessengerButtons phone={property.seller.phone} title={property.title} />
        )}

        {/* Hidden once the rental period has fully passed (the day after rentedUntil). */}
        {property.rentedUntil && property.status === 'rented' && !isRentalExpired(property) && (
          <RentedNotice rentedUntil={property.rentedUntil} />
        )}

          <button
            onClick={onContactSeller}
            disabled={isCreatingConversation || property.status === 'sold'}
            className="w-full flex justify-center items-center gap-2 py-3 sm:py-2.5 px-4 border border-primary text-primary rounded-xl text-sm font-semibold bg-white hover:bg-primary-light active:bg-primary-light/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[48px]"
          >
            <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {isCreatingConversation
              ? t('property:actions.startingChat')
              : property.status === 'sold'
              ? t('property:actions.propertySold')
              : property.status === 'rented'
              ? t('rental:status.inquireAvailability')
              : t('property:actions.messageSeller')}
          </button>

          {/* Email Inquiry Button - For quick inquiries without account */}
          {property.status !== 'sold' && (
            <button
              onClick={onEmail}
              className="w-full flex justify-center items-center gap-2 py-3 sm:py-2.5 px-4 border border-green-500 text-green-600 rounded-xl text-sm font-semibold bg-white hover:bg-green-50 active:bg-green-100 transition-colors min-h-[48px]"
            >
              <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              {t('property:actions.sendInquiry', 'Send Email Inquiry')}
            </button>
          )}
        </div>
    </div>
  );
};
