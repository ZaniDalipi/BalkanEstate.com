/** What one row of the analytics listing table shows. */
export interface PropertyRowData {
  propertyId: string;
  title: string;
  status?: string;
  isPromoted?: boolean;
  price?: number;
  periodViews: number;
  periodUniqueViews?: number;
  totalViews: number;
  avgDuration?: number;
  imageUrl?: string;
  city?: string;
  country?: string;
  beds?: number;
  sqft?: number;
  saves?: number;
  inquiries?: number;
  previousPeriodViews?: number;
  dailyViews?: number[];
}
