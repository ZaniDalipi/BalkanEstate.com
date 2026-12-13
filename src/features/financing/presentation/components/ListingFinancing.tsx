import React from 'react';
import FinancingCalculator from './FinancingCalculator';
import { resolveListingPrice, type ListingPrice } from '../../domain/priceSource';
import { resolveCountry } from '../../domain/countries';

export interface ListingFinancingProps {
  /** A property or a residence unit: only the fields the calculator needs. */
  listing: ListingPrice & { id: string; country?: string | null };
}

/**
 * The calculator on a listing page. Keyed by id, so moving to another
 * property starts from that property's price, never the previous one's.
 */
const ListingFinancing: React.FC<ListingFinancingProps> = ({ listing }) => (
  <FinancingCalculator
    key={`${listing.id}:${listing.price ?? ''}:${listing.isNegotiable ? 1 : 0}`}
    priceSource={resolveListingPrice(listing)}
    country={resolveCountry(listing.country)}
    surface="listing"
  />
);

export default ListingFinancing;
