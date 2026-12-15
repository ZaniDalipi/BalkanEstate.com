/** An agency on the visitor's saved list. */
export interface SavedAgency {
  id: string;
  _id: string;
  name: string;
  slug?: string;
  logo?: string;
  city?: string;
  country?: string;
  totalAgents: number;
  totalProperties: number;
  isFeatured: boolean;
}
