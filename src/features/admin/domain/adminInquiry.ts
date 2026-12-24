/** A contact inquiry as the admin inbox shows it, and the inbox counts. */
export interface Inquiry {
  _id: string;
  type: 'property' | 'agent' | 'area_search';
  status: 'new' | 'read' | 'replied' | 'archived';
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  recipientId?: {
    _id: string;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
    /** Their generated character, shown when there is no uploaded photo. */
    avatarOptions?: string;
    gender?: 'male' | 'female' | 'other';
  };
  recipientName: string;
  recipientEmail: string;
  propertyId?: {
    _id: string;
    title: string;
    images?: string[];
    price: number;
    city: string;
    country: string;
  };
  propertyTitle?: string;
  message: string;
  location?: string;
  propertyType?: string;
  budget?: number;
  adminNotes?: string;
  createdAt: string;
  readAt?: string;
  repliedAt?: string;
}

export interface InquiryStats {
  overview: {
    totalInquiries: number;
    newInquiries: number;
    todayInquiries: number;
    weekInquiries: number;
  };
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  topAgents: Array<{
    _id: string;
    count: number;
    name: string;
    email: string;
    avatarUrl?: string;
  }>;
}
