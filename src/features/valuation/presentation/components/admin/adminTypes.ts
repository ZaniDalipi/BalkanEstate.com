export interface Bucket { _id: unknown; n: number }
export interface MoneyBucket { _id: string | null; minor: number; n?: number }

export interface ValuationAnalytics {
  totalValuations: number;
  uniqueSignedInUsers: number;
  averageIndependentComparables: number | null;
  byCountry: Bucket[];
  byStatus: Bucket[];
  byQuality: Bucket[];
  insufficientLocations: Bucket[];
  feedback: Bucket[];
  accuracy: { verified: boolean; note?: string; sampleSize?: number; ranAt?: string; overall?: Record<string, number | null> };
}

export interface ReferralAnalytics {
  consultationRequests: number;
  referrals: number;
  funnel: Record<string, number>;
  rates: Record<string, number | null>;
  revenue: { collected: MoneyBucket[]; projectedUnpaid: MoneyBucket[]; note: string };
  openDisputes: number;
}

export interface MarketRow {
  countryCode: string;
  stored: null | { sellerReferralsEnabled?: boolean; referralBillingApproved?: boolean; legalApprovalRef?: string; operatingEntity?: string };
  effective: { valuationV2: boolean; agentMatching: boolean; sellerReferrals: boolean; referralBilling: boolean };
}

export interface ParticipantRow { _id: string; agentId: { agencyName?: string; licenseVerified?: boolean } | null; userId: { name?: string } | null; status: string; agreementVersion: string; capacity: number; acceptedAt?: string }
export interface TransactionRow { _id: string; countryCode: string; propertyType: string; salePriceMinor: number; currency: string; areaSqm: number; transactionDate: string; verificationMethod: string; status: string; contributorUserId: { name?: string } | null }
