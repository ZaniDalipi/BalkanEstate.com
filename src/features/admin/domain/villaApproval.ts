/** A villa waiting for (or past) admin approval. */
export interface VillaRow {
  _id: string;
  title?: string;
  city?: string;
  country?: string;
  price?: number;
  isNegotiable?: boolean;
  imageUrl?: string;
  createdAt?: string;
  villaApprovalReason?: string;
  sellerId?: { name?: string; email?: string; phone?: string } | string;
}
