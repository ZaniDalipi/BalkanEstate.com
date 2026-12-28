import React from 'react';
import {
  AlertCircle, Building2, Calendar, CheckCircle, Clock, EyeOff, Home, MessageSquare, ShieldCheck, Star, Ticket, TrendingDown, TrendingUp, UserMinus, UserPlus, XCircle,
} from 'lucide-react';
import EventIcon from '@/src/features/listing-events/components/EventIcon';

const ICONS: Record<string, React.ReactElement> = {
  new_listing: <Home className="w-4 h-4 text-green-500" />,
  price_drop: <TrendingDown className="w-4 h-4 text-blue-500" />,
  new_message: <MessageSquare className="w-4 h-4 text-purple-500" />,
  new_inquiry: <MessageSquare className="w-4 h-4 text-purple-500" />,
  listing_milestone: <TrendingUp className="w-4 h-4 text-orange-500" />,
  listing_trending: <TrendingUp className="w-4 h-4 text-orange-500" />,
  promotion_suggestion: <Star className="w-4 h-4 text-yellow-500" />,
  promotion_success: <Star className="w-4 h-4 text-yellow-500" />,
  agency_join_request: <UserPlus className="w-4 h-4 text-blue-600" />,
  agent_joined_agency: <UserPlus className="w-4 h-4 text-green-600" />,
  agency_join_welcome: <UserPlus className="w-4 h-4 text-green-600" />,
  agent_left_agency: <UserMinus className="w-4 h-4 text-red-500" />,
  agency_coupon_redeemed: <Ticket className="w-4 h-4 text-indigo-500" />,
  // Plans and what follows when one ends
  agency_membership: <Building2 className="w-4 h-4 text-primary" />,
  agency_member_plan: <Ticket className="w-4 h-4 text-primary" />,
  plan_ending: <Clock className="w-4 h-4 text-amber-500" />,
  listings_hidden: <EyeOff className="w-4 h-4 text-amber-500" />,
  new_viewing: <Calendar className="w-4 h-4 text-amber-500" />,
  viewing_approved: <CheckCircle className="w-4 h-4 text-green-500" />,
  viewing_declined: <XCircle className="w-4 h-4 text-red-500" />,
  listing_limit_increased: <CheckCircle className="w-4 h-4 text-blue-500" />,
  // Residences
  development_unit_available: <Home className="w-4 h-4 text-emerald-600" />,
  development_price_drop: <TrendingDown className="w-4 h-4 text-blue-500" />,
  development_update: <Building2 className="w-4 h-4 text-teal-600" />,
  residence_trial_reminder: <Clock className="w-4 h-4 text-amber-500" />,
  residence_agency_grace: <Clock className="w-4 h-4 text-amber-500" />,
  residence_offline: <Building2 className="w-4 h-4 text-red-500" />,
  // Open houses & auctions
  open_house_rsvp: <EventIcon kind="openHouse" className="w-5 h-5" />,
  open_house_cancelled: <XCircle className="w-4 h-4 text-red-500" />,
  open_house_reminder: <EventIcon kind="openHouse" className="w-5 h-5" />,
  saved_home_open_house: <EventIcon kind="openHouse" className="w-5 h-5" />,
  saved_home_auction: <EventIcon kind="auction" className="w-5 h-5" />,
  auction_reminder: <EventIcon kind="auction" className="w-5 h-5" />,
  // Admins: a new user or listing on the site
  admin_alert: <ShieldCheck className="w-4 h-4 text-indigo-600" />,
};

/** The small icon next to a notification, by type. */
export const NotificationIcon: React.FC<{ type: string }> = ({ type }) => ICONS[type] ?? <AlertCircle className="w-4 h-4 text-gray-500" />;
