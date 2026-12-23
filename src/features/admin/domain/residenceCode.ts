/** Residence unlock codes (Residence Pass or extra buildings) as the admin sees them. */

export type ResidenceCodeKind = 'pass' | 'extra_building';
export type ResidenceCodeStatus = 'active' | 'used' | 'expired' | 'disabled' | 'scheduled';
export type ResidenceCodeFilter = 'all' | 'active' | 'used' | 'expired' | 'disabled';
/** Percentage (100 = the whole price: the code unlocks at once) or euros off. */
export type ResidenceCodeDiscountType = 'percentage' | 'fixed';

export interface ResidenceCode {
  id: string;
  code: string;
  kind: ResidenceCodeKind;
  discountType: ResidenceCodeDiscountType;
  discountValue: number;
  status: ResidenceCodeStatus;
  usedCount: number;
  usageLimit: number;
  validFrom: string;
  validUntil: string;
  note: string | null;
  isSent: boolean;
  sentAt: string | null;
  createdAt: string;
  createdBy: string | null;
  uses: { residence: { name: string; slug: string } | null; at: string }[];
}

export interface ResidenceCodeList {
  items: ResidenceCode[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateResidenceCodes {
  kind: ResidenceCodeKind;
  discountType: ResidenceCodeDiscountType;
  discountValue: number;
  count: number;
  usageLimit: number;
  days: number;
  note?: string;
}

export interface CreatedResidenceCodes {
  codes: string[];
  kind: ResidenceCodeKind;
  discountType: ResidenceCodeDiscountType;
  discountValue: number;
  validUntil: string;
  usageLimit: number;
}
