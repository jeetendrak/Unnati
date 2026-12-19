export type UserRole =
  | 'public'
  | 'customer'
  | 'merchant_owner'
  | 'merchant_manager'
  | 'merchant_staff'
  | 'platform_support'
  | 'super_admin';

export type QrPurpose =
  | 'google_review'
  | 'instagram'
  | 'whatsapp'
  | 'website'
  | 'google_maps'
  | 'upi'
  | 'smart_qr'
  | 'wifi'
  | 'lead_capture'
  | 'coupon'
  | 'loyalty';

export type BusinessCategory =
  | 'Cafe'
  | 'Restaurant'
  | 'Bakery and sweets'
  | 'Salon and spa'
  | 'Nail studio'
  | 'Clinic and pharmacy'
  | 'Gym and yoga'
  | 'Boutique and fashion'
  | 'Jewellery'
  | 'Kirana and grocery'
  | 'Hotel and accommodation'
  | 'Interior and design studio'
  | 'Repair and services'
  | 'Kids and gifts'
  | 'Professional services'
  | 'Education'
  | 'Other';

export type TemplateStyle =
  | 'cute'
  | 'premium'
  | 'modern'
  | 'minimal'
  | 'bold'
  | 'elegant'
  | 'indian_heritage'
  | 'professional';

export type QrDotStyle = 'square' | 'rounded' | 'dots';
export type QrFrameStyle = 'none' | 'arch' | 'card_border' | 'corners' | 'bold_band' | 'receipt' | 'heritage_frame';

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  role: UserRole;
  merchantId?: string;
  assignedShopIds?: string[];
  status: 'active' | 'pending' | 'suspended' | 'disabled';
  createdAt: string;
}

export interface Merchant {
  id: string;
  ownerUserId: string;
  businessName: string;
  category: BusinessCategory;
  tagline: string;
  description: string;
  logoText?: string;
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  instagram: string;
  facebook: string;
  googleReviewUrl: string;
  googleMapsUrl: string;
  upiId: string;
  address: string;
  city: string;
  state: string;
  status: 'pending_verification' | 'active' | 'suspended' | 'disabled' | 'archived';
  verified: boolean;
  planId: string;
  subscriptionStatus: 'trial' | 'active' | 'payment_pending' | 'past_due' | 'grace_period' | 'cancelled' | 'expired' | 'suspended';
  billingCycle: 'monthly' | 'annual';
  trialEndsAt?: string;
  subscriptionEndsAt?: string;
  createdAt: string;
}

export interface Shop {
  id: string;
  merchantId: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  status: 'active' | 'inactive' | 'archived';
  createdAt: string;
}

export interface TeamMember {
  id: string;
  merchantId: string;
  userId: string;
  name: string;
  email: string;
  role: 'merchant_owner' | 'merchant_manager' | 'merchant_staff';
  assignedShopIds: string[];
  status: 'active' | 'invited' | 'revoked';
  invitedAt: string;
}

export interface SmartLinkItem {
  id: string;
  label: string;
  type: 'website' | 'whatsapp' | 'phone' | 'instagram' | 'facebook' | 'google_maps' | 'google_review' | 'offer' | 'menu' | 'booking' | 'custom';
  value: string;
  enabled: boolean;
}

export interface QrDestinationConfig {
  googleReviewUrl?: string;
  reviewPrompt?: string;
  instagramHandle?: string;
  facebookUrl?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  websiteUrl?: string;
  googleMapsUrl?: string;
  mapsAddress?: string;
  upiId?: string;
  upiPayeeName?: string;
  upiAmount?: string;
  upiNote?: string;
  wifiSsid?: string;
  wifiEncryption?: 'WPA' | 'WEP' | 'nopass';
  wifiPassword?: string;
  leadConsentText?: string;
  leadFields?: { email: boolean; enquiry: boolean };
  couponId?: string;
  loyaltyProgramId?: string;
  smartLinks?: SmartLinkItem[];
}

export interface QrAppearance {
  fgColor: string;
  bgColor: string;
  cardBg: string;
  accentColor: string;
  textColor: string;
  dotStyle: QrDotStyle;
  frameStyle: QrFrameStyle;
  showCenterBadge: boolean;
  centerBadgeText: string;
  logoSizePct: number;
  headline: string;
  subtext: string;
  instructions: string;
  ctaText: string;
  footerText: string;
}

export interface QrCode {
  id: string;
  slug: string;
  merchantId: string;
  shopId: string;
  campaignId?: string;
  name: string;
  purpose: QrPurpose;
  category: BusinessCategory;
  templateId: string;
  destination: QrDestinationConfig;
  appearance: QrAppearance;
  status: 'draft' | 'active' | 'paused' | 'archived';
  scans: number;
  uniqueVisitors: number;
  clicks: number;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface QrTemplate {
  id: string;
  name: string;
  description: string;
  style: TemplateStyle;
  supportedPurposes: QrPurpose[];
  industries: BusinessCategory[];
  cardBg: string;
  fgColor: string;
  bgColor: string;
  accentColor: string;
  textColor: string;
  frameStyle: QrFrameStyle;
  dotStyle: QrDotStyle;
  defaultHeadline: string;
  defaultSubtext: string;
  defaultCta: string;
  printFormats: ('A4' | 'A4-2up' | '4x6' | 'sticker')[];
  active: boolean;
  featured: boolean;
  isPremium: boolean;
  popularity: number;
  createdAt: string;
}

export interface Campaign {
  id: string;
  merchantId: string;
  shopId: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'scheduled' | 'paused' | 'completed';
  createdAt: string;
}

export interface Lead {
  id: string;
  merchantId: string;
  shopId: string;
  qrId: string;
  qrName: string;
  name: string;
  phone: string;
  email?: string;
  enquiry?: string;
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
  assignedStaffId?: string;
  notes?: string;
  consentGiven: boolean;
  consentText: string;
  consentAt: string;
  createdAt: string;
}

export interface CustomerRecord {
  id: string;
  merchantId: string;
  name: string;
  phone: string;
  email?: string;
  firstInteractionAt: string;
  lastInteractionAt: string;
  loyaltyStamps: number;
  couponsClaimed: number;
  couponsRedeemed: number;
  consentStatus: 'consented' | 'pending' | 'withdrawn';
}

export interface OfferCoupon {
  id: string;
  merchantId: string;
  shopIds: string[];
  title: string;
  description: string;
  code: string;
  discountType: 'percentage' | 'fixed' | 'free_delivery' | 'free_gift' | 'bogo' | 'loyalty_reward' | 'custom';
  discountValue: number;
  minOrderValue: number;
  startDate: string;
  expiryDate: string;
  totalLimit: number;
  perCustomerLimit: number;
  redemptionCount: number;
  claimCount: number;
  singleUse: boolean;
  active: boolean;
  createdAt: string;
}

export interface CouponRedemption {
  id: string;
  merchantId: string;
  couponId: string;
  couponCode: string;
  customerPhone: string;
  customerName: string;
  orderValue: number;
  redeemedBy: string;
  redeemedAt: string;
}

export interface LoyaltyProgram {
  id: string;
  merchantId: string;
  name: string;
  requiredStamps: number;
  rewardDescription: string;
  validityDays: number;
  dailyStampCap: number;
  conditions: string;
  eligibleShopIds: string[];
  active: boolean;
  createdAt: string;
}

export interface LoyaltyMember {
  id: string;
  merchantId: string;
  programId: string;
  customerName: string;
  customerPhone: string;
  stamps: number;
  rewardsEarned: number;
  rewardsRedeemed: number;
  lastStampDate?: string;
  enrolledAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  audience: string;
  description: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  trialDays: number;
  qrLimit: number;
  shopLimit: number;
  staffLimit: number;
  monthlyScanLimit: number;
  premiumTemplates: boolean;
  loyaltyEnabled: boolean;
  couponsEnabled: boolean;
  csvExportEnabled: boolean;
  analyticsLevel: 'basic' | 'standard' | 'advanced';
  supportLevel: string;
  active: boolean;
  featured: boolean;
}

export interface PaymentOrder {
  orderId: string;
  merchantId: string;
  merchantName: string;
  planId: string;
  planName: string;
  billingCycle: 'monthly' | 'annual';
  amountInr: number;
  currency: 'INR';
  status: 'created' | 'pending' | 'successful' | 'failed' | 'cancelled' | 'refunded';
  environment: 'SANDBOX' | 'PRODUCTION';
  reference?: string;
  createdAt: string;
}

export interface QrEventRecord {
  id: string;
  eventType:
    | 'qr_scan'
    | 'landing_open'
    | 'google_review_click'
    | 'instagram_click'
    | 'whatsapp_click'
    | 'website_click'
    | 'maps_click'
    | 'upi_initiated'
    | 'lead_submitted'
    | 'coupon_claimed'
    | 'coupon_redeemed'
    | 'loyalty_enrolled'
    | 'stamp_awarded'
    | 'reward_redeemed';
  merchantId: string;
  shopId: string;
  qrId: string;
  qrPurpose: QrPurpose;
  device: 'mobile' | 'tablet' | 'desktop';
  timestamp: string;
}

export interface AppNotification {
  id: string;
  merchantId?: string;
  title: string;
  message: string;
  category: 'lead' | 'loyalty' | 'coupon' | 'billing' | 'system';
  read: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  merchantId: string;
  merchantName: string;
  subject: string;
  category: 'qr_setup' | 'billing' | 'technical' | 'account';
  status: 'open' | 'in_progress' | 'resolved';
  priority: 'normal' | 'high';
  message: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'system';
  action: string;
  target: string;
  merchantId?: string;
  result: 'success' | 'failure' | 'blocked';
  note?: string;
  createdAt: string;
}

export interface PlatformSettings {
  brandName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  maintenanceNotice: string;
  enablePublicRegistration: boolean;
  enableFreeTrial: boolean;
  cashfreeEnvironment: 'SANDBOX' | 'PRODUCTION';
  heroHeadline: string;
  heroSubheadline: string;
}
