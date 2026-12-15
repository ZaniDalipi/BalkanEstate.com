/** Imported drafts waiting for review: the shapes the API sends and takes. */

export type DraftKind = 'new' | 'update';

export type DraftStatus = 'pending' | 'accepted' | 'rejected';

export interface DraftFields {
  title: string | null;
  description: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  price: number | null;
  sqft: number | null;
  beds: number | null;
  baths: number | null;
  livingRooms: number | null;
  parking: number | null;
  yearBuilt: number | null;
  floorNumber: number | null;
  totalFloors: number | null;
  listingType: 'sale' | 'rent' | null;
  propertyType: string | null;
  isNegotiable: boolean | null;
  images: string[];
  currency: string | null;
}

export type DraftIssue =
  | 'missingTitle'
  | 'missingPrice'
  | 'missingCity'
  | 'missingAddress'
  | 'missingArea'
  | 'missingImages'
  | 'missingLocation';

export interface ImportedDraft {
  id: string;
  sourceId: string;
  sourceName?: string;
  sourceUrl?: string;
  kind: DraftKind;
  status: DraftStatus;
  data: DraftFields;
  original: DraftFields;
  /** The live listing's values (updates only). */
  current?: DraftFields;
  changedFields: (keyof DraftFields)[];
  issues: DraftIssue[];
  blockingIssues: DraftIssue[];
  edited: boolean;
  fetchedAt: string;
  reviewedAt?: string;
  propertyId?: string;
}

export interface ImportedDraftDetail extends ImportedDraft {
  /** The listing exactly as it would be published (backend property shape). */
  listing: Record<string, unknown>;
}

export interface DraftPage {
  drafts: ImportedDraft[];
  total: number;
  page: number;
  limit: number;
}

export interface PendingCount {
  total: number;
  new: number;
  update: number;
}

export type DraftPatch = Partial<Omit<DraftFields, 'currency'>>;

export interface BulkReviewResult {
  succeeded: string[];
  failed: { id: string; code: string; message: string }[];
}
