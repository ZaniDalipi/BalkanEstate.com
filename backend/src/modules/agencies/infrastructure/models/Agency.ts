import mongoose, { Document, Schema } from 'mongoose';
import { calcAgencyScoreBreakdown } from '../../domain/scoringUtils';
import { generateSecureRandomString, generateSecureAgencyCouponCode } from '../../../../shared/utils/secureRandom';
import { encryptionPlugin } from '../../../../infrastructure/security/fieldEncryption';
import { webAddressRule } from '../../../../shared/validation';

export interface IAgencyCoupon {
  code: string;
  generatedAt: Date;
  expiresAt: Date;
  usedBy?: mongoose.Types.ObjectId;
  usedAt?: Date;
  status: 'available' | 'used' | 'expired';
}

export interface IAgencyViewStats {
  totalViews: number;
  uniqueViews: number;
  viewsThisWeek: number;
  viewsThisMonth: number;
  viewsLastMonth: number;
  inquiriesFromViews: number;
  conversionRate: number; // inquiries / views
  lastViewedAt?: Date;
}

export interface IAgency extends Document {
  ownerId: mongoose.Types.ObjectId; // User who owns the agency
  name: string;
  slug: string; // URL-friendly identifier: "{country}/{name}"
  invitationCode: string; // Unique code for agents to join: format "AGY-{agencyId}-{randomString}"
  description?: string;
  logo?: string;
  logoPublicId?: string; // storage key for cleanup
  logoPosition?: { x: number; y: number }; // object-position percentages (0-100)
  coverImage?: string;
  coverImagePublicId?: string;
  coverPosition?: { x: number; y: number }; // object-position percentages (0-100)
  coverGradient?: string; // Tailwind gradient classes for banner background
  email: string;
  phone: string;
  address?: string;
  city?: string;
  country?: string;
  zipCode?: string;
  lat?: number; // Latitude for map display
  lng?: number; // Longitude for map display
  website?: string;

  // Official registration
  registrationNumber?: string; // Official business registration / tax ID (e.g. PIB in Serbia, OIB in Croatia)

  // Agency info
  specialties?: string[];
  specializations?: string[];
  serviceAreas?: string[];
  certifications?: string[];
  languages?: string[]; // Languages spoken by agency staff

  // Agency Achievements & Awards
  achievements?: Array<{
    id: string;
    type: 'award' | 'certification' | 'milestone' | 'recognition' | 'membership';
    title: string;
    description?: string;
    dateReceived: Date;
    expiryDate?: Date;          // For certifications that expire
    issuingOrganization: string;
    documentUrl?: string;       // Proof document (R2 URL)
    documentPublicId?: string;  // storage key for cleanup
    isVerified: boolean;
    verifiedAt?: Date;
    verifiedBy?: mongoose.Types.ObjectId; // Admin who verified
    createdAt: Date;
    updatedAt?: Date;
  }>;

  // Social media links
  facebookUrl?: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;

  // Enhanced Subscription (€1000/year)
  subscription: {
    status: 'active' | 'trial' | 'expired' | 'canceled';
    startDate: Date;
    expiresAt: Date;
    amount: number; // €1000
    currency: string; // EUR
    externalCustomerId?: string;
    externalSubscriptionId?: string;
    autoRenew: boolean;
    trialEndsAt?: Date;
    listingsLimit?: number; // Override for total listings across all agents
  };

  // Agent Coupon System (5 yearly Pro subscriptions)
  agentCoupons: IAgencyCoupon[];

  // Promotion Coupons (agency-wide pool, 15/month)
  promotionCoupons: {
    monthly: number; // 15
    available: number;
    used: number;
    lastRefresh: Date;
  };

  // Agency stats
  stats: {
    totalListings: number; // All listings from all agents
    activeListings: number;
    soldListings: number;
    totalAgents: number; // Current active agents
    totalRevenue: number; // Total sales value
    avgDaysToSell: number;
  };

  totalProperties: number; // Legacy - kept for backwards compatibility
  totalAgents: number; // Legacy
  yearsInBusiness?: number;

  // Agency agents (references to User model with role 'agent')
  agents: mongoose.Types.ObjectId[];

  // Detailed agent tracking with join order and coupon used
  agentDetails?: Array<{
    userId: mongoose.Types.ObjectId;
    joinedAt: Date;
    leftAt?: Date;
    isActive: boolean;
    couponCode?: string; // Which coupon they used to join
  }>;

  // Agency admins (users who can manage the agency)
  admins?: mongoose.Types.ObjectId[];

  /**
   * Residences: when the subscription was first seen ended, so the agency's
   * free residences get a fixed grace period. Cleared on renewal.
   */
  residenceEndedAt?: Date;

  // Legacy subscription fields (kept for backwards compatibility)
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  subscriptionExpiresAt?: Date;

  // View statistics
  views: number;
  viewStats: IAgencyViewStats;

  // Featured/advertising settings
  isFeatured: boolean;
  featuredStartDate?: Date;
  featuredEndDate?: Date;
  adRotationOrder?: number; // For rotating ads monthly

  // Settings
  settings?: {
    allowAgentInvites: boolean;
    requireApproval: boolean;
    publicProfile: boolean;
  };

  // Business hours
  businessHours?: {
    monday?: string;
    tuesday?: string;
    wednesday?: string;
    thursday?: string;
    friday?: string;
    saturday?: string;
    sunday?: string;
  };

  score: number;
  scoreBreakdown: { listings: number; team: number; experience: number; featured: number };
  createdAt: Date;
  updatedAt: Date;

  // Methods
  generateCouponCode(): string;
  isSubscriptionActive(): boolean;
  refreshPromotionCoupons(): void;
  canGenerateMoreCoupons(): boolean;
}

const AgencySchema: Schema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    slug: {
      type: String,
      required: false, // Generated by pre-save hook
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    invitationCode: {
      type: String,
      required: false, // Generated by pre-save hook, only used when agents join
      unique: true,
      sparse: true, // Allow multiple null values
      index: true,
    },
    description: {
      type: String,
      trim: true,
    },
    logo: {
      type: String,
    },
    logoPublicId: {
      type: String,
    },
    logoPosition: {
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
    },
    coverImage: {
      type: String,
    },
    coverImagePublicId: {
      type: String,
    },
    coverPosition: {
      x: { type: Number, default: 50 },
      y: { type: Number, default: 50 },
    },
    coverGradient: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
      index: true,
    },
    country: {
      type: String,
      trim: true,
      index: true,
    },
    zipCode: {
      type: String,
      trim: true,
    },
    lat: {
      type: Number,
      min: -90,
      max: 90,
    },
    lng: {
      type: Number,
      min: -180,
      max: 180,
    },
    website: {
      type: String,
      validate: webAddressRule,
      trim: true,
    },
    registrationNumber: {
      type: String,
      trim: true,
      index: true,
    },
    specialties: [{
      type: String,
      trim: true,
    }],
    specializations: [{
      type: String,
      trim: true,
    }],
    serviceAreas: [{
      type: String,
      trim: true,
    }],
    certifications: [{
      type: String,
      trim: true,
    }],
    languages: [{
      type: String,
      trim: true,
    }],

    // Agency Achievements & Awards
    achievements: [{
      id: {
        type: String,
        required: true,
      },
      type: {
        type: String,
        enum: ['award', 'certification', 'milestone', 'recognition', 'membership'],
        required: true,
      },
      title: {
        type: String,
        required: true,
        trim: true,
      },
      description: {
        type: String,
        trim: true,
      },
      dateReceived: {
        type: Date,
        required: true,
      },
      expiryDate: {
        type: Date,
      },
      issuingOrganization: {
        type: String,
        required: true,
        trim: true,
      },
      documentUrl: {
        type: String,
        validate: webAddressRule,
      },
      documentPublicId: {
        type: String,
      },
      isVerified: {
        type: Boolean,
        default: false,
      },
      verifiedAt: {
        type: Date,
      },
      verifiedBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
      createdAt: {
        type: Date,
        default: Date.now,
      },
      updatedAt: {
        type: Date,
      },
    }],

    facebookUrl: {
      type: String,
      validate: webAddressRule,
      trim: true,
    },
    instagramUrl: {
      type: String,
      validate: webAddressRule,
      trim: true,
    },
    linkedinUrl: {
      type: String,
      validate: webAddressRule,
      trim: true,
    },
    twitterUrl: {
      type: String,
      validate: webAddressRule,
      trim: true,
    },
    totalProperties: {
      type: Number,
      default: 0,
    },
    totalAgents: {
      type: Number,
      default: 0,
    },
    yearsInBusiness: {
      type: Number,
    },
    agents: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    }],
    agentDetails: [{
      userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
      joinedAt: {
        type: Date,
        default: Date.now,
      },
      leftAt: {
        type: Date,
      },
      isActive: {
        type: Boolean,
        default: true,
      },
      couponCode: {
        type: String, // Which coupon code was used to join
      },
    }],
    admins: [{
      type: Schema.Types.ObjectId,
      ref: 'User',
    }],

    // Enhanced Subscription System (€1000/year)
    subscription: {
      status: {
        type: String,
        enum: ['active', 'trial', 'expired', 'canceled'],
        default: 'trial',
        index: true,
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
      expiresAt: {
        type: Date,
        required: false, // Made optional - will be set by default function
        default: () => {
          // Default to 30 days trial from now
          const date = new Date();
          date.setDate(date.getDate() + 30);
          return date;
        },
      },
      amount: {
        type: Number,
        default: 1000,
      },
      currency: {
        type: String,
        default: 'EUR',
      },
      externalCustomerId: String,
      externalSubscriptionId: String,
      autoRenew: {
        type: Boolean,
        default: true,
      },
      trialEndsAt: Date,
      listingsLimit: {
        type: Number,
        default: undefined, // No override by default — uses product limits
      },
    },

    // Agent Coupon System (5 codes for yearly Pro subscriptions)
    agentCoupons: [{
      code: {
        type: String,
        required: true,
        unique: true,
        sparse: true,
      },
      generatedAt: {
        type: Date,
        default: Date.now,
      },
      expiresAt: {
        type: Date,
        required: true,
      },
      usedBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
      },
      usedAt: Date,
      status: {
        type: String,
        enum: ['available', 'used', 'expired'],
        default: 'available',
      },
    }],

    // Promotion Coupons (agency-wide pool)
    promotionCoupons: {
      monthly: {
        type: Number,
        default: 15,
      },
      available: {
        type: Number,
        default: 15,
      },
      used: {
        type: Number,
        default: 0,
      },
      lastRefresh: {
        type: Date,
        default: Date.now,
      },
    },

    // Enhanced Stats
    stats: {
      totalListings: {
        type: Number,
        default: 0,
      },
      activeListings: {
        type: Number,
        default: 0,
      },
      soldListings: {
        type: Number,
        default: 0,
      },
      totalAgents: {
        type: Number,
        default: 0,
      },
      totalRevenue: {
        type: Number,
        default: 0,
      },
      avgDaysToSell: {
        type: Number,
        default: 0,
      },
    },

    // Settings
    settings: {
      allowAgentInvites: {
        type: Boolean,
        default: false,
      },
      requireApproval: {
        type: Boolean,
        default: true,
      },
      publicProfile: {
        type: Boolean,
        default: true,
      },
    },

    // Legacy subscription fields (kept for backwards compatibility)
    residenceEndedAt: { type: Date },
    subscriptionPlan: {
      type: String,
      default: 'free',
    },
    subscriptionStatus: {
      type: String,
    },
    subscriptionExpiresAt: {
      type: Date,
    },
    // View statistics
    views: {
      type: Number,
      default: 0,
    },
    viewStats: {
      totalViews: {
        type: Number,
        default: 0,
      },
      uniqueViews: {
        type: Number,
        default: 0,
      },
      viewsThisWeek: {
        type: Number,
        default: 0,
      },
      viewsThisMonth: {
        type: Number,
        default: 0,
      },
      viewsLastMonth: {
        type: Number,
        default: 0,
      },
      inquiriesFromViews: {
        type: Number,
        default: 0,
      },
      conversionRate: {
        type: Number,
        default: 0,
      },
      lastViewedAt: {
        type: Date,
      },
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    featuredStartDate: {
      type: Date,
    },
    featuredEndDate: {
      type: Date,
    },
    adRotationOrder: {
      type: Number,
      default: 0,
    },
    score: {
      type: Number,
      default: 0,
      index: true,
    },
    scoreBreakdown: {
      listings:   { type: Number, default: 0 },
      team:       { type: Number, default: 0 },
      experience: { type: Number, default: 0 },
      featured:   { type: Number, default: 0 },
    },
    businessHours: {
      monday: String,
      tuesday: String,
      wednesday: String,
      thursday: String,
      friday: String,
      saturday: String,
      sunday: String,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
AgencySchema.index({ city: 1, isFeatured: 1 });
AgencySchema.index({ country: 1, city: 1 }); // For location-based queries
AgencySchema.index({ isFeatured: 1, adRotationOrder: 1 });
AgencySchema.index({ agents: 1 }); // For agent lookup queries

// Generate slug and invitation code before saving
AgencySchema.pre<IAgency>('save', async function (next) {
  // Generate slug from country and name if not provided
  if (!this.slug && this.country) {
    // Convert country to URL-friendly format
    const countrySlug = this.country
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')  // Replace non-alphanumeric with dashes
      .replace(/^-+|-+$/g, '');     // Remove leading/trailing dashes

    // Convert name to URL-friendly format
    const nameSlug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')  // Replace non-alphanumeric with dashes
      .replace(/^-+|-+$/g, '');     // Remove leading/trailing dashes

    // Combine with forward slash: country/name
    const baseSlug = `${countrySlug}/${nameSlug}`;

    // Check for slug collision and append unique suffix if needed
    const AgencyModel = this.constructor as any;
    let slug = baseSlug;
    let attempts = 0;
    while (await AgencyModel.findOne({ slug, _id: { $ne: this._id } }).lean()) {
      attempts++;
      const suffix = generateSecureRandomString(4, 'abcdefghijklmnopqrstuvwxyz0123456789');
      slug = `${baseSlug}-${suffix}`;
      if (attempts > 10) break; // Safety limit
    }
    this.slug = slug;
  } else if (!this.slug) {
    // Fallback if no country: just use name
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  // Generate invitation code if not provided using secure random
  if (!this.invitationCode) {
    // Generate a unique invitation code: AGY-{agencyName}-{random6digits}
    const randomCode = generateSecureRandomString(6);
    const nameCode = this.name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase();
    this.invitationCode = `AGY-${nameCode}-${randomCode}`;
  }
  next();
});

// Method to generate unique coupon codes for agents using secure random
AgencySchema.methods.generateCouponCode = function (): string {
  return generateSecureAgencyCouponCode(this.name);
};

// Method to check if agency subscription is active
AgencySchema.methods.isSubscriptionActive = function (): boolean {
  return (
    this.subscription.status === 'active' &&
    this.subscription.expiresAt > new Date()
  );
};

// Method to refresh monthly promotion coupons (called by cron job)
AgencySchema.methods.refreshPromotionCoupons = function (): void {
  const now = new Date();
  const lastRefresh = new Date(this.promotionCoupons.lastRefresh);

  // Check if a month has passed
  const monthsDiff = (now.getFullYear() - lastRefresh.getFullYear()) * 12 +
                     (now.getMonth() - lastRefresh.getMonth());

  if (monthsDiff >= 1) {
    // Agencies don't rollover - reset to monthly amount
    this.promotionCoupons.available = this.promotionCoupons.monthly;
    this.promotionCoupons.used = 0;
    this.promotionCoupons.lastRefresh = now;
  }
};

// Method to check if agency can generate more agent coupons
AgencySchema.methods.canGenerateMoreCoupons = function (): boolean {
  const availableCoupons = this.agentCoupons.filter(
    (coupon: IAgencyCoupon) => coupon.status === 'available'
  ).length;
  return availableCoupons < 5; // Max 5 coupons at a time
};

// Auto-calculate composite score before saving
AgencySchema.pre<IAgency>('save', function (next) {
  if (
    this.isModified('totalProperties') ||
    this.isModified('totalAgents') ||
    this.isModified('yearsInBusiness') ||
    this.isModified('isFeatured') ||
    this.isNew
  ) {
    const b = calcAgencyScoreBreakdown(this);
    this.score = b.total;
    this.scoreBreakdown = { listings: b.listings, team: b.team, experience: b.experience, featured: b.featured };
  }
  next();
});

AgencySchema.index({ score: -1, isFeatured: -1 });

// Field-level encryption for PII fields
AgencySchema.plugin(encryptionPlugin, {
  fields: ['phone', 'address'],
});

// Residences: when the subscription changes (renewal, expiry, admin action),
// the agency's free residences follow at once. The daily residence job covers
// changes made without save() (updateOne).
AgencySchema.pre('save', function markSubscriptionChange(next) {
  this.$locals.subscriptionChanged = !this.isNew && this.isModified('subscription');
  next();
});
AgencySchema.post('save', function recomputeResidences(doc) {
  if (!doc.$locals?.subscriptionChanged) return;
  import('../../../residences')
    .then(({ recomputeAgencyResidences }) => recomputeAgencyResidences(String(doc._id)))
    .catch(() => undefined); // best effort; the daily job corrects any miss
});

export default mongoose.model<IAgency>('Agency', AgencySchema);
