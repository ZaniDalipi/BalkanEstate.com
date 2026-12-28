import mongoose, { Document, Schema } from 'mongoose';

export type NotificationType =
  | 'listing_milestone'      // View milestones reached
  | 'listing_trending'       // Listing is trending
  | 'promotion_suggestion'   // Suggest promoting a popular listing
  | 'promotion_success'      // Promoted listing doing well
  | 'new_message'           // New conversation message
  | 'new_inquiry'           // New property inquiry
  | 'new_viewing'           // New viewing request received
  | 'viewing_approved'      // Viewing request approved by seller
  | 'viewing_declined'      // Viewing request declined by seller
  | 'subscription_expiring' // Subscription about to expire
  | 'agent_joined_agency'   // Agent joined your agency
  | 'agent_left_agency'     // Agent left your agency
  | 'agency_join_welcome'   // Welcome notification for agent joining agency
  | 'agency_coupon_redeemed' // Agent redeemed a coupon for your agency
  | 'agency_join_request'   // New join request from an agent
  | 'agency_membership'     // Agent: what a plan's end or start means for their place in the agency
  | 'agency_member_plan'    // Owner: an agent's plan, seat or membership changed
  | 'plan_ending'           // A plan ends in a few days
  | 'listings_hidden'       // Listings above the free number went offline
  | 'listing_limit_increased' // Listing limit increased by admin
  | 'new_listing'           // New property matches a saved search
  | 'price_drop'            // Price decreased on a watched property
  | 'price_increase'        // Price increased on a watched property
  | 'development_unit_available' // A unit became available in a followed residence
  | 'development_price_drop'     // A unit's price dropped in a followed residence
  | 'development_update'         // General update on a followed residence
  | 'residence_trial_reminder'   // Owner: a residence's free trial ends soon
  | 'residence_offline'          // Owner: a residence went offline (trial ended, no pass)
  | 'residence_agency_grace'     // Agency: subscription ended; free residences go offline after the grace
  | 'admin_alert'                // Admin: a new user or listing on the site
  | 'open_house_rsvp'            // Host: someone is coming to an open house
  | 'open_house_cancelled'       // Visitor: an open house they signed up for was cancelled
  | 'open_house_reminder'        // Visitor: an open house they signed up for starts soon
  | 'saved_home_open_house'      // A saved home now has an open house
  | 'saved_home_auction'         // A saved home now goes to auction
  | 'auction_reminder'           // A saved home's auction is tomorrow
  | 'system';               // System notifications

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  icon?: string;
  priority: NotificationPriority;
  data?: {
    propertyId?: string;
    propertyTitle?: string;
    viewCount?: number;
    milestone?: number;
    actionUrl?: string;
    actionLabel?: string;
    [key: string]: any;
  };
  isRead: boolean;
  readAt?: Date;
  emailSent: boolean;
  emailSentAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'listing_milestone',
        'listing_trending',
        'promotion_suggestion',
        'promotion_success',
        'new_message',
        'new_inquiry',
        'new_viewing',
        'viewing_approved',
        'viewing_declined',
        'subscription_expiring',
        'agent_joined_agency',
        'agent_left_agency',
        'agency_join_welcome',
        'agency_coupon_redeemed',
        'agency_join_request',
        'agency_membership',
        'agency_member_plan',
        'plan_ending',
        'listings_hidden',
        'listing_limit_increased',
        'new_listing',
        'price_drop',
        'price_increase',
        'development_unit_available',
        'development_price_drop',
        'development_update',
        'residence_trial_reminder',
        'residence_offline',
        'residence_agency_grace',
        'admin_alert',
        'open_house_rsvp',
        'open_house_cancelled',
        'open_house_reminder',
        'saved_home_open_house',
        'saved_home_auction',
        'auction_reminder',
        'system',
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    icon: {
      type: String,
      default: 'bell',
    },
    priority: {
      type: String,
      enum: ['low', 'normal', 'high', 'urgent'],
      default: 'normal',
    },
    data: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
    },
    emailSent: {
      type: Boolean,
      default: false,
    },
    emailSentAt: {
      type: Date,
    },
    expiresAt: {
      type: Date,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, type: 1, createdAt: -1 });

// TTL index for auto-expiring notifications (optional)
// NotificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<INotification>('Notification', NotificationSchema);
