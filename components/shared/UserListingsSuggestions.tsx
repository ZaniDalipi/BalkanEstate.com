import React from 'react';
import { useTranslation } from 'react-i18next';
import { useRelatedListings } from '@/src/features/properties/hooks';
import ListingCardsSkeleton from '@/src/components/property/ListingCardsSkeleton';
import PropertyCard from '@/src/features/property-details/components/PropertyCard';
import { UserRole } from '../../types';

interface UserListingsSuggestionsProps {
  userId: string;
  userName: string;
  userRole: UserRole;
  agencyId?: string;
  agencyName?: string;
}

const UserListingsSuggestions: React.FC<UserListingsSuggestionsProps> = ({
  userId,
  userName,
  userRole,
  agencyId,
  agencyName,
}) => {
  const { t } = useTranslation(['property', 'account']);
  const isAgencyAgent = userRole === UserRole.AGENT && Boolean(agencyId);
  const { listings, isLoading } = useRelatedListings(isAgencyAgent && agencyId ? { agencyId } : { sellerId: userId });
  const userListings = listings.filter(p => p.status === 'active').slice(0, 4);

  if (isLoading) return <ListingCardsSkeleton />;
  if (userListings.length === 0) return null;

  const hasAgency = isAgencyAgent;

  const title = hasAgency
    ? t('account:suggestions.agencyListings', 'More from {{agency}}', { agency: agencyName || 'this agency' })
    : t('account:suggestions.sellerListings', 'More from {{name}}', { name: userName || 'this seller' });

  return (
    <div>
      <h2 className="text-xl sm:text-2xl font-bold text-neutral-800 mb-3 sm:mb-4">{title}</h2>
      <p className="text-sm text-neutral-500 mb-4">
        {hasAgency
          ? t('account:suggestions.agencySubtitle', 'Other active listings from {{agency}}', { agency: agencyName || 'this agency' })
          : t('account:suggestions.sellerSubtitle', 'Other active listings from this seller')}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {userListings.map(property => (
          <PropertyCard key={property.id} property={property} />
        ))}
      </div>
    </div>
  );
};

export default UserListingsSuggestions;
