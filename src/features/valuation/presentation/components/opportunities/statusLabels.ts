export const STATUS_LABELS: Record<string, string> = {
  CREATED: 'Created', PENDING_VERIFICATION: 'Pending verification', MATCHED: 'Matched', SENT_TO_AGENT: 'New request',
  ACCEPTED: 'Accepted', DECLINED: 'Declined', EXPIRED: 'Expired', CONTACTED: 'Contacted', CONSULTATION_SCHEDULED: 'Consultation scheduled',
  CONSULTATION_COMPLETED: 'Consultation completed', LISTING_AGREEMENT_SIGNED: 'Listing agreement signed', PROPERTY_LISTED: 'Property listed',
  UNDER_OFFER: 'Under offer', SOLD_REPORTED: 'Sale reported', SALE_VERIFIED: 'Sale verified', COMMISSION_CONFIRMED: 'Commission confirmed',
  INVOICE_CREATED: 'Invoice created', PAID: 'Paid', LOST: 'Lost', CANCELLED: 'Cancelled by seller', DISPUTED: 'Disputed', REFUNDED: 'Refunded',
};

/** Button text for moving a referral to a status. */
export const ACTION_LABELS: Record<string, string> = {
  ACCEPTED: 'Accept', DECLINED: 'Decline', CONTACTED: 'Record contact', CONSULTATION_SCHEDULED: 'Schedule consultation',
  CONSULTATION_COMPLETED: 'Consultation done', LISTING_AGREEMENT_SIGNED: 'Agreement signed', PROPERTY_LISTED: 'Link listing',
  UNDER_OFFER: 'Under offer', SOLD_REPORTED: 'Report sale', LOST: 'Mark as lost', DISPUTED: 'Raise dispute',
};
