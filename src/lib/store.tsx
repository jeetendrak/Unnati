import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_CAMPAIGNS,
  INITIAL_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_EVENTS,
  INITIAL_LEADS,
  INITIAL_LOYALTY_MEMBERS,
  INITIAL_LOYALTY_PROGRAMS,
  INITIAL_MERCHANTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PLANS,
  INITIAL_QR_CODES,
  INITIAL_REDEMPTIONS,
  INITIAL_SETTINGS,
  INITIAL_SHOPS,
  INITIAL_TEAM,
  INITIAL_TEMPLATES,
  INITIAL_TICKETS,
  INITIAL_USERS,
} from '../data/seedData';
import {
  extractInstagramHandle,
  normalizeQrDestination,
  normalizeWhatsAppNumber,
  sanitizeSafeUrl,
} from './qrUtils';
import { isAdminEmail } from './permissions';
import type {
  AppNotification,
  AppUser,
  AuditLog,
  Campaign,
  CouponRedemption,
  CustomerRecord,
  Lead,
  LoyaltyMember,
  LoyaltyProgram,
  Merchant,
  OfferCoupon,
  PaymentOrder,
  PlatformSettings,
  QrCode,
  QrEventRecord,
  QrTemplate,
  Shop,
  SubscriptionPlan,
  SupportTicket,
  TeamMember,
  UserRole,
} from '../types/unnati';

const STORAGE_KEY = 'unnati_workspace_v1';

interface ToastItem {
  id: string;
  title: string;
  tone: 'success' | 'error' | 'info';
}

interface CashfreeHealth {
  configured: boolean;
  webhookSecretConfigured: boolean;
  environment: 'SANDBOX' | 'PRODUCTION';
}

interface UnnatiStoreData {
  users: AppUser[];
  merchants: Merchant[];
  shops: Shop[];
  team: TeamMember[];
  campaigns: Campaign[];
  qrCodes: QrCode[];
  templates: QrTemplate[];
  leads: Lead[];
  customers: CustomerRecord[];
  coupons: OfferCoupon[];
  redemptions: CouponRedemption[];
  loyaltyPrograms: LoyaltyProgram[];
  loyaltyMembers: LoyaltyMember[];
  plans: SubscriptionPlan[];
  orders: PaymentOrder[];
  events: QrEventRecord[];
  notifications: AppNotification[];
  tickets: SupportTicket[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
}

const DEFAULT_DATA: UnnatiStoreData = {
  users: INITIAL_USERS,
  merchants: INITIAL_MERCHANTS,
  shops: INITIAL_SHOPS,
  team: INITIAL_TEAM,
  campaigns: INITIAL_CAMPAIGNS,
  qrCodes: INITIAL_QR_CODES,
  templates: INITIAL_TEMPLATES,
  leads: INITIAL_LEADS,
  customers: INITIAL_CUSTOMERS,
  coupons: INITIAL_COUPONS,
  redemptions: INITIAL_REDEMPTIONS,
  loyaltyPrograms: INITIAL_LOYALTY_PROGRAMS,
  loyaltyMembers: INITIAL_LOYALTY_MEMBERS,
  plans: INITIAL_PLANS,
  orders: INITIAL_ORDERS,
  events: INITIAL_EVENTS,
  notifications: INITIAL_NOTIFICATIONS,
  tickets: INITIAL_TICKETS,
  auditLogs: INITIAL_AUDIT_LOGS,
  settings: INITIAL_SETTINGS,
};

function loadInitialData(): UnnatiStoreData {
  if (typeof window === 'undefined') return DEFAULT_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<UnnatiStoreData>;
    const merged: UnnatiStoreData = { ...DEFAULT_DATA, ...parsed };
    // Ensure all configured admin accounts exist and retain super_admin role
    const existingEmails = new Set(merged.users.map((u) => u.email.trim().toLowerCase()));
    const missingAdmins = INITIAL_USERS.filter(
      (u) => u.role === 'super_admin' && !existingEmails.has(u.email.trim().toLowerCase())
    );
    merged.users = [
      ...merged.users.map((u) => (isAdminEmail(u.email) ? { ...u, role: 'super_admin' as UserRole } : u)),
      ...missingAdmins,
    ];
    // Self-heal any previously saved duplicate Instagram/URL prefixes
    merged.qrCodes = merged.qrCodes.map((q) => ({
      ...q,
      destination: normalizeQrDestination(q.destination),
    }));
    merged.merchants = merged.merchants.map((m) => ({
      ...m,
      instagram: m.instagram ? extractInstagramHandle(m.instagram) : '',
      whatsapp: m.whatsapp ? normalizeWhatsAppNumber(m.whatsapp) : '',
      website: m.website ? sanitizeSafeUrl(m.website) || m.website : '',
      googleReviewUrl: m.googleReviewUrl ? sanitizeSafeUrl(m.googleReviewUrl) || m.googleReviewUrl : '',
      googleMapsUrl: m.googleMapsUrl ? sanitizeSafeUrl(m.googleMapsUrl) || m.googleMapsUrl : '',
    }));
    return merged;
  } catch {
    return DEFAULT_DATA;
  }
}

interface UnnatiContextValue extends UnnatiStoreData {
  currentUser: AppUser | null;
  activeMerchant: Merchant | null;
  activePlan: SubscriptionPlan | null;
  cashfreeHealth: CashfreeHealth;
  toasts: ToastItem[];
  notify: (title: string, tone?: 'success' | 'error' | 'info') => void;
  dismissToast: (id: string) => void;
  signInAsRole: (role: UserRole, email?: string) => AppUser;
  signOut: () => void;
  registerMerchant: (payload: {
    ownerName: string;
    email: string;
    businessName: string;
    category: Merchant['category'];
    city: string;
    shopName: string;
    phone: string;
    planId: string;
  }) => Merchant;
  updateMerchant: (merchantId: string, patch: Partial<Merchant>) => void;
  addShop: (shop: Omit<Shop, 'id' | 'createdAt'>) => { ok: boolean; error?: string };
  updateShop: (shopId: string, patch: Partial<Shop>) => void;
  createQrCode: (qr: Omit<QrCode, 'id' | 'scans' | 'uniqueVisitors' | 'clicks' | 'lastActivityAt' | 'createdAt' | 'updatedAt'>) => { ok: boolean; qr?: QrCode; error?: string };
  updateQrCode: (qrId: string, patch: Partial<QrCode>) => void;
  deleteQrCode: (qrId: string) => void;
  duplicateQrCode: (qrId: string) => QrCode | null;
  recordQrEvent: (slug: string, eventType: QrEventRecord['eventType']) => void;
  submitLead: (slug: string, input: { name: string; phone: string; email?: string; enquiry?: string; consentGiven: boolean; consentText: string }) => { ok: boolean; error?: string };
  updateLead: (leadId: string, patch: Partial<Lead>) => void;
  addCampaign: (campaign: Omit<Campaign, 'id' | 'createdAt'>) => void;
  addCoupon: (coupon: Omit<OfferCoupon, 'id' | 'redemptionCount' | 'claimCount' | 'createdAt'>) => void;
  toggleCoupon: (couponId: string) => void;
  claimCoupon: (couponId: string, customerName: string, customerPhone: string) => { ok: boolean; code?: string; error?: string };
  redeemCoupon: (couponCode: string, customerName: string, customerPhone: string, orderValue: number) => { ok: boolean; error?: string };
  addLoyaltyProgram: (program: Omit<LoyaltyProgram, 'id' | 'createdAt'>) => void;
  enrollLoyalty: (programId: string, customerName: string, customerPhone: string) => { ok: boolean; member?: LoyaltyMember; error?: string };
  awardLoyaltyStamp: (memberId: string) => { ok: boolean; error?: string };
  redeemLoyaltyReward: (memberId: string) => { ok: boolean; error?: string };
  inviteTeamMember: (member: Omit<TeamMember, 'id' | 'userId' | 'invitedAt' | 'status'>) => { ok: boolean; error?: string };
  updateTeamMember: (memberId: string, patch: Partial<TeamMember>) => void;
  markNotificationsRead: () => void;
  createSupportTicket: (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => void;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  saveTemplate: (tpl: QrTemplate) => void;
  toggleTemplateActive: (tplId: string) => void;
  updatePlan: (planId: string, patch: Partial<SubscriptionPlan>) => void;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  recordAudit: (action: string, target: string, result?: AuditLog['result'], note?: string, merchantId?: string) => void;
  resetDemoData: () => void;
}

const UnnatiContext = createContext<UnnatiContextValue | null>(null);

export function UnnatiProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<UnnatiStoreData>(loadInitialData);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const uid = window.localStorage.getItem('unnati_active_uid');
      if (!uid) return null;
      return loadInitialData().users.find((u) => u.uid === uid) || null;
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [cashfreeHealth, setCashfreeHealth] = useState<CashfreeHealth>({
    configured: false,
    webhookSecretConfigured: false,
    environment: 'SANDBOX',
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors in restricted frames
    }
  }, [data]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.cashfree) {
          setCashfreeHealth(res.cashfree);
        }
      })
      .catch(() => {
        // Keep safe unconfigured default
      });
  }, []);

  const notify = useCallback((title: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `tst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const recordAudit = useCallback(
    (action: string, target: string, result: AuditLog['result'] = 'success', note?: string, merchantId?: string) => {
      const entry: AuditLog = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        actorId: currentUser?.uid || 'visitor',
        actorName: currentUser?.displayName || 'Public Visitor',
        actorRole: currentUser?.role || 'system',
        action,
        target,
        merchantId: merchantId || currentUser?.merchantId,
        result,
        note,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, auditLogs: [entry, ...prev.auditLogs].slice(0, 120) }));
    },
    [currentUser]
  );

  const activeMerchant = useMemo(() => {
    if (!currentUser?.merchantId) return data.merchants[0] || null;
    return data.merchants.find((m) => m.id === currentUser.merchantId) || null;
  }, [currentUser, data.merchants]);

  const activePlan = useMemo(() => {
    if (!activeMerchant) return data.plans[0] || null;
    return data.plans.find((p) => p.id === activeMerchant.planId) || data.plans[0] || null;
  }, [activeMerchant, data.plans]);

  const signInAsRole = useCallback(
    (role: UserRole, email?: string) => {
      const effectiveRole: UserRole = isAdminEmail(email) ? 'super_admin' : role;
      let user = data.users.find((u) => (email ? u.email.toLowerCase() === email.toLowerCase() : u.role === effectiveRole));
      if (user && isAdminEmail(user.email) && user.role !== 'super_admin') {
        user = { ...user, role: 'super_admin' };
      }
      if (!user) {
        user = {
          uid: `usr_${effectiveRole}_${Date.now()}`,
          displayName: email ? email.split('@')[0] : effectiveRole === 'super_admin' ? 'Platform Admin' : 'Merchant Owner',
          email: email || `${effectiveRole}@unnati.app`,
          role: effectiveRole,
          merchantId: effectiveRole.startsWith('merchant_') ? data.merchants[0]?.id : undefined,
          status: 'active',
          createdAt: new Date().toISOString(),
        };
      }
      setCurrentUser(user);
      try {
        window.localStorage.setItem('unnati_active_uid', user.uid);
      } catch {
        // ignore
      }
      recordAudit('auth.login', user.email, 'success', `Signed in as ${user.role}`, user.merchantId);
      notify(`Signed in as ${user.displayName}`, 'info');
      return user;
    },
    [data.users, data.merchants, notify, recordAudit]
  );

  const signOut = useCallback(() => {
    setCurrentUser(null);
    try {
      window.localStorage.removeItem('unnati_active_uid');
    } catch {
      // ignore
    }
    notify('Signed out', 'info');
  }, [notify]);

  const registerMerchant = useCallback(
    (payload: {
      ownerName: string;
      email: string;
      businessName: string;
      category: Merchant['category'];
      city: string;
      shopName: string;
      phone: string;
      planId: string;
    }) => {
      const mId = `m_${Date.now().toString(36)}`;
      const sId = `shop_${Date.now().toString(36)}`;
      const uid = `usr_${Date.now().toString(36)}`;
      const now = new Date().toISOString();

      const newUser: AppUser = {
        uid,
        displayName: payload.ownerName.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        role: 'merchant_owner',
        merchantId: mId,
        assignedShopIds: [sId],
        status: 'active',
        createdAt: now,
      };

      const newMerchant: Merchant = {
        id: mId,
        ownerUserId: uid,
        businessName: payload.businessName.trim(),
        category: payload.category,
        tagline: 'Connected with customers via UNNATI',
        description: `${payload.businessName.trim()} — ${payload.category} in ${payload.city}.`,
        logoText: payload.businessName
          .trim()
          .split(' ')
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() || '')
          .join(''),
        primaryColor: '#153B35',
        secondaryColor: '#E4BD70',
        phone: payload.phone.trim(),
        whatsapp: payload.phone.replace(/\D/g, ''),
        email: payload.email.trim(),
        website: '',
        instagram: '',
        facebook: '',
        googleReviewUrl: '',
        googleMapsUrl: '',
        upiId: '',
        address: payload.city,
        city: payload.city,
        state: 'India',
        status: 'pending_verification',
        verified: false,
        planId: payload.planId || 'plan_free',
        subscriptionStatus: 'trial',
        billingCycle: 'monthly',
        trialEndsAt: new Date(Date.now() + 14 * 86400000).toISOString(),
        createdAt: now,
      };

      const newShop: Shop = {
        id: sId,
        merchantId: mId,
        name: payload.shopName.trim() || `${payload.city} Branch`,
        city: payload.city,
        address: payload.city,
        phone: payload.phone.trim(),
        status: 'active',
        createdAt: now,
      };

      const newTeam: TeamMember = {
        id: `tm_${Date.now().toString(36)}`,
        merchantId: mId,
        userId: uid,
        name: payload.ownerName.trim(),
        email: payload.email.trim(),
        role: 'merchant_owner',
        assignedShopIds: [sId],
        status: 'active',
        invitedAt: now,
      };

      setData((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        merchants: [newMerchant, ...prev.merchants],
        shops: [newShop, ...prev.shops],
        team: [newTeam, ...prev.team],
      }));
      setCurrentUser(newUser);
      try {
        window.localStorage.setItem('unnati_active_uid', uid);
      } catch {
        // ignore
      }
      notify(`Welcome to UNNATI, ${newMerchant.businessName}!`);
      return newMerchant;
    },
    [notify]
  );

  const updateMerchant = useCallback(
    (merchantId: string, patch: Partial<Merchant>) => {
      const normalizedPatch: Partial<Merchant> = { ...patch };
      if (normalizedPatch.instagram !== undefined) {
        normalizedPatch.instagram = extractInstagramHandle(normalizedPatch.instagram);
      }
      if (normalizedPatch.whatsapp !== undefined) {
        normalizedPatch.whatsapp = normalizeWhatsAppNumber(normalizedPatch.whatsapp);
      }
      if (normalizedPatch.website !== undefined) {
        normalizedPatch.website = normalizedPatch.website.trim() ? sanitizeSafeUrl(normalizedPatch.website) : '';
      }
      if (normalizedPatch.googleReviewUrl !== undefined) {
        normalizedPatch.googleReviewUrl = normalizedPatch.googleReviewUrl.trim() ? sanitizeSafeUrl(normalizedPatch.googleReviewUrl) : '';
      }
      if (normalizedPatch.googleMapsUrl !== undefined) {
        normalizedPatch.googleMapsUrl = normalizedPatch.googleMapsUrl.trim() ? sanitizeSafeUrl(normalizedPatch.googleMapsUrl) : '';
      }
      setData((prev) => ({
        ...prev,
        merchants: prev.merchants.map((m) => (m.id === merchantId ? { ...m, ...normalizedPatch } : m)),
      }));
      recordAudit('merchant.updated', merchantId, 'success', undefined, merchantId);
      notify('Business profile saved');
    },
    [notify, recordAudit]
  );

  const addShop = useCallback(
    (shop: Omit<Shop, 'id' | 'createdAt'>) => {
      const m = data.merchants.find((item) => item.id === shop.merchantId);
      const plan = data.plans.find((p) => p.id === m?.planId);
      const currentCount = data.shops.filter((s) => s.merchantId === shop.merchantId && s.status !== 'archived').length;
      if (plan && currentCount >= plan.shopLimit) {
        notify(`Shop limit (${plan.shopLimit}) reached on ${plan.name} plan.`, 'error');
        return { ok: false, error: `Shop limit reached on ${plan.name} plan.` };
      }
      const created: Shop = {
        ...shop,
        id: `shop_${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, shops: [created, ...prev.shops] }));
      recordAudit('shop.created', created.name, 'success', undefined, shop.merchantId);
      notify(`Added location: ${created.name}`);
      return { ok: true };
    },
    [data.merchants, data.plans, data.shops, notify, recordAudit]
  );

  const updateShop = useCallback(
    (shopId: string, patch: Partial<Shop>) => {
      setData((prev) => ({
        ...prev,
        shops: prev.shops.map((s) => (s.id === shopId ? { ...s, ...patch } : s)),
      }));
      notify('Location updated');
    },
    [notify]
  );

  const createQrCode: UnnatiContextValue['createQrCode'] = useCallback(
    (qr) => {
      const m = data.merchants.find((item) => item.id === qr.merchantId);
      const plan = data.plans.find((p) => p.id === m?.planId);
      const count = data.qrCodes.filter((q) => q.merchantId === qr.merchantId && q.status !== 'archived').length;
      if (plan && count >= plan.qrLimit) {
        const error = `QR limit (${plan.qrLimit}) reached on your ${plan.name} plan.`;
        notify(error, 'error');
        return { ok: false, error };
      }
      const now = new Date().toISOString();
      const baseSlug = qr.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || `qr-${Date.now().toString(36)}`;
      const slugExists = data.qrCodes.some((q) => q.slug === baseSlug);
      const uniqueSlug = slugExists ? `${baseSlug}-${Math.random().toString(36).slice(2, 5)}` : baseSlug;

      const created: QrCode = {
        ...qr,
        destination: normalizeQrDestination(qr.destination),
        id: `qr_${Date.now().toString(36)}`,
        slug: uniqueSlug,
        scans: 0,
        uniqueVisitors: 0,
        clicks: 0,
        lastActivityAt: now,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({ ...prev, qrCodes: [created, ...prev.qrCodes] }));
      recordAudit('qr.created', created.slug, 'success', `Purpose: ${created.purpose}`, created.merchantId);
      notify(`Published QR: ${created.name}`);
      return { ok: true, qr: created };
    },
    [data.merchants, data.plans, data.qrCodes, notify, recordAudit]
  );

  const updateQrCode = useCallback(
    (qrId: string, patch: Partial<QrCode>) => {
      const normalizedPatch: Partial<QrCode> = patch.destination
        ? { ...patch, destination: normalizeQrDestination(patch.destination) }
        : patch;
      setData((prev) => ({
        ...prev,
        qrCodes: prev.qrCodes.map((q) =>
          q.id === qrId ? { ...q, ...normalizedPatch, updatedAt: new Date().toISOString() } : q
        ),
      }));
      recordAudit('qr.updated', qrId, 'success', patch.status ? `Status: ${patch.status}` : 'Destination/appearance updated');
      notify('QR code updated (printed artwork unchanged)');
    },
    [notify, recordAudit]
  );

  const deleteQrCode = useCallback(
    (qrId: string) => {
      const target = data.qrCodes.find((q) => q.id === qrId);
      if (!target) return;
      setData((prev) => ({
        ...prev,
        qrCodes: prev.qrCodes.filter((q) => q.id !== qrId),
      }));
      recordAudit('qr.deleted', target.slug, 'success', `Deleted "${target.name}"`, target.merchantId);
      notify(`Deleted QR: ${target.name}`, 'info');
    },
    [data.qrCodes, notify, recordAudit]
  );

  const duplicateQrCode = useCallback(
    (qrId: string) => {
      const source = data.qrCodes.find((q) => q.id === qrId);
      if (!source) return null;
      const res = createQrCode({
        ...source,
        name: `${source.name} (Copy)`,
        slug: `${source.slug}-copy`,
        status: 'draft',
      });
      return res.qr || null;
    },
    [data.qrCodes, createQrCode]
  );

  const recordQrEvent = useCallback((slug: string, eventType: QrEventRecord['eventType']) => {
    setData((prev) => {
      const qr = prev.qrCodes.find((q) => q.slug === slug);
      if (!qr) return prev;
      const isScan = eventType === 'qr_scan' || eventType === 'landing_open';
      const newEvent: QrEventRecord = {
        id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        eventType,
        merchantId: qr.merchantId,
        shopId: qr.shopId,
        qrId: qr.id,
        qrPurpose: qr.purpose,
        device: typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop',
        timestamp: new Date().toISOString(),
      };
      return {
        ...prev,
        qrCodes: prev.qrCodes.map((q) =>
          q.id === qr.id
            ? {
                ...q,
                scans: isScan ? q.scans + 1 : q.scans,
                clicks: !isScan ? q.clicks + 1 : q.clicks,
                lastActivityAt: newEvent.timestamp,
              }
            : q
        ),
        events: [newEvent, ...prev.events].slice(0, 200),
      };
    });

    fetch('/api/qr/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug, eventType }),
    }).catch(() => {
      // Non-blocking analytics call
    });
  }, []);

  const submitLead: UnnatiContextValue['submitLead'] = useCallback(
    (slug, input) => {
      if (!input.consentGiven) return { ok: false, error: 'Consent is required before saving contact details.' };
      if (!input.name.trim() || input.phone.replace(/\D/g, '').length < 8) {
        return { ok: false, error: 'Please enter a valid name and mobile number.' };
      }
      const qr = data.qrCodes.find((q) => q.slug === slug);
      if (!qr) return { ok: false, error: 'QR destination not found.' };

      const duplicate = data.leads.some(
        (l) => l.merchantId === qr.merchantId && l.phone === input.phone.trim() && Date.now() - new Date(l.createdAt).getTime() < 60_000
      );
      if (duplicate) return { ok: false, error: 'We already received your enquiry moments ago.' };

      const now = new Date().toISOString();
      const lead: Lead = {
        id: `lead_${Date.now().toString(36)}`,
        merchantId: qr.merchantId,
        shopId: qr.shopId,
        qrId: qr.id,
        qrName: qr.name,
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || undefined,
        enquiry: input.enquiry?.trim() || undefined,
        status: 'new',
        consentGiven: true,
        consentText: input.consentText,
        consentAt: now,
        createdAt: now,
      };

      const notif: AppNotification = {
        id: `ntf_${Date.now()}`,
        merchantId: qr.merchantId,
        title: `New lead: ${lead.name}`,
        message: `Submitted via ${qr.name}.`,
        category: 'lead',
        read: false,
        createdAt: now,
      };

      setData((prev) => ({
        ...prev,
        leads: [lead, ...prev.leads],
        notifications: [notif, ...prev.notifications],
      }));
      recordQrEvent(slug, 'lead_submitted');
      return { ok: true };
    },
    [data.qrCodes, data.leads, recordQrEvent]
  );

  const updateLead = useCallback((leadId: string, patch: Partial<Lead>) => {
    setData((prev) => ({
      ...prev,
      leads: prev.leads.map((l) => (l.id === leadId ? { ...l, ...patch } : l)),
    }));
    notify('Lead updated');
  }, [notify]);

  const addCampaign = useCallback(
    (campaign: Omit<Campaign, 'id' | 'createdAt'>) => {
      const created: Campaign = { ...campaign, id: `cmp_${Date.now().toString(36)}`, createdAt: new Date().toISOString() };
      setData((prev) => ({ ...prev, campaigns: [created, ...prev.campaigns] }));
      notify(`Created campaign: ${created.name}`);
    },
    [notify]
  );

  const addCoupon = useCallback(
    (coupon: Omit<OfferCoupon, 'id' | 'redemptionCount' | 'claimCount' | 'createdAt'>) => {
      const created: OfferCoupon = {
        ...coupon,
        code: coupon.code.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
        id: `cpn_${Date.now().toString(36)}`,
        redemptionCount: 0,
        claimCount: 0,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, coupons: [created, ...prev.coupons] }));
      notify(`Created coupon ${created.code}`);
    },
    [notify]
  );

  const toggleCoupon = useCallback((couponId: string) => {
    setData((prev) => ({
      ...prev,
      coupons: prev.coupons.map((c) => (c.id === couponId ? { ...c, active: !c.active } : c)),
    }));
  }, []);

  const claimCoupon: UnnatiContextValue['claimCoupon'] = useCallback(
    (couponId, customerName, customerPhone) => {
      const coupon = data.coupons.find((c) => c.id === couponId);
      if (!coupon || !coupon.active) return { ok: false, error: 'Offer is not currently active.' };
      if (new Date(coupon.expiryDate) < new Date(new Date().toDateString())) return { ok: false, error: 'Offer has expired.' };
      if (coupon.claimCount >= coupon.totalLimit) return { ok: false, error: 'All coupon claims have been used.' };
      setData((prev) => ({
        ...prev,
        coupons: prev.coupons.map((c) => (c.id === couponId ? { ...c, claimCount: c.claimCount + 1 } : c)),
        notifications: [
          {
            id: `ntf_${Date.now()}`,
            merchantId: coupon.merchantId,
            title: `Offer claimed: ${coupon.code}`,
            message: `${customerName || 'Guest'} (${customerPhone || 'no phone'}) claimed ${coupon.title}.`,
            category: 'coupon',
            read: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.notifications,
        ],
      }));
      return { ok: true, code: coupon.code };
    },
    [data.coupons]
  );

  const redeemCoupon: UnnatiContextValue['redeemCoupon'] = useCallback(
    (couponCode, customerName, customerPhone, orderValue) => {
      const codeUpper = couponCode.trim().toUpperCase();
      const coupon = data.coupons.find((c) => c.code === codeUpper && c.merchantId === activeMerchant?.id);
      if (!coupon) return { ok: false, error: 'Coupon code not found for this business.' };
      if (!coupon.active) return { ok: false, error: 'Coupon is paused.' };
      if (new Date(coupon.expiryDate) < new Date(new Date().toDateString())) return { ok: false, error: 'Coupon has expired.' };
      if (coupon.redemptionCount >= coupon.totalLimit) return { ok: false, error: 'Redemption limit reached.' };
      if (orderValue < coupon.minOrderValue) return { ok: false, error: `Minimum order value is ₹${coupon.minOrderValue}.` };
      const customerUses = data.redemptions.filter(
        (r) => r.couponId === coupon.id && r.customerPhone === customerPhone.trim()
      ).length;
      if (customerUses >= coupon.perCustomerLimit) {
        return { ok: false, error: 'Per-customer redemption limit already reached.' };
      }

      const redemption: CouponRedemption = {
        id: `rdm_${Date.now().toString(36)}`,
        merchantId: coupon.merchantId,
        couponId: coupon.id,
        couponCode: coupon.code,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderValue,
        redeemedBy: currentUser?.displayName || 'Staff',
        redeemedAt: new Date().toISOString(),
      };

      setData((prev) => ({
        ...prev,
        coupons: prev.coupons.map((c) => (c.id === coupon.id ? { ...c, redemptionCount: c.redemptionCount + 1 } : c)),
        redemptions: [redemption, ...prev.redemptions],
      }));
      recordAudit('coupon.redeemed', coupon.code, 'success', `Order ₹${orderValue}`, coupon.merchantId);
      notify(`Redeemed ${coupon.code} for ${redemption.customerName}`);
      return { ok: true };
    },
    [data.coupons, data.redemptions, activeMerchant, currentUser, notify, recordAudit]
  );

  const addLoyaltyProgram = useCallback(
    (program: Omit<LoyaltyProgram, 'id' | 'createdAt'>) => {
      const created: LoyaltyProgram = { ...program, id: `loy_${Date.now().toString(36)}`, createdAt: new Date().toISOString() };
      setData((prev) => ({ ...prev, loyaltyPrograms: [created, ...prev.loyaltyPrograms] }));
      notify(`Created loyalty programme: ${created.name}`);
    },
    [notify]
  );

  const enrollLoyalty: UnnatiContextValue['enrollLoyalty'] = useCallback(
    (programId, customerName, customerPhone) => {
      const prog = data.loyaltyPrograms.find((p) => p.id === programId);
      if (!prog || !prog.active) return { ok: false, error: 'Loyalty programme is inactive.' };
      const cleanPhone = customerPhone.trim();
      const existing = data.loyaltyMembers.find((m) => m.programId === programId && m.customerPhone === cleanPhone);
      if (existing) return { ok: true, member: existing };
      const member: LoyaltyMember = {
        id: `lm_${Date.now().toString(36)}`,
        merchantId: prog.merchantId,
        programId,
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        stamps: 0,
        rewardsEarned: 0,
        rewardsRedeemed: 0,
        enrolledAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, loyaltyMembers: [member, ...prev.loyaltyMembers] }));
      notify(`${member.customerName} enrolled in ${prog.name}`);
      return { ok: true, member };
    },
    [data.loyaltyPrograms, data.loyaltyMembers, notify]
  );

  const awardLoyaltyStamp: UnnatiContextValue['awardLoyaltyStamp'] = useCallback(
    (memberId) => {
      const member = data.loyaltyMembers.find((m) => m.id === memberId);
      if (!member) return { ok: false, error: 'Member not found.' };
      const prog = data.loyaltyPrograms.find((p) => p.id === member.programId);
      if (!prog) return { ok: false, error: 'Programme not found.' };
      const today = new Date().toISOString().slice(0, 10);
      if (prog.dailyStampCap === 1 && member.lastStampDate === today) {
        notify('Daily stamp cap reached (1 stamp per day).', 'error');
        return { ok: false, error: 'Daily stamp limit reached for this customer.' };
      }

      const nextStamps = member.stamps + 1;
      const earnedNew = nextStamps >= prog.requiredStamps;
      setData((prev) => ({
        ...prev,
        loyaltyMembers: prev.loyaltyMembers.map((m) =>
          m.id === memberId
            ? {
                ...m,
                stamps: earnedNew ? 0 : nextStamps,
                rewardsEarned: earnedNew ? m.rewardsEarned + 1 : m.rewardsEarned,
                lastStampDate: today,
              }
            : m
        ),
      }));
      recordAudit('loyalty.stamp_awarded', member.customerName, 'success', earnedNew ? 'Reward unlocked!' : `Stamp ${nextStamps}/${prog.requiredStamps}`, member.merchantId);
      notify(earnedNew ? `Reward unlocked for ${member.customerName}!` : `Stamp added (${nextStamps}/${prog.requiredStamps})`);
      return { ok: true };
    },
    [data.loyaltyMembers, data.loyaltyPrograms, notify, recordAudit]
  );

  const redeemLoyaltyReward: UnnatiContextValue['redeemLoyaltyReward'] = useCallback(
    (memberId) => {
      const member = data.loyaltyMembers.find((m) => m.id === memberId);
      if (!member || member.rewardsEarned <= member.rewardsRedeemed) {
        return { ok: false, error: 'No available reward to redeem.' };
      }
      setData((prev) => ({
        ...prev,
        loyaltyMembers: prev.loyaltyMembers.map((m) =>
          m.id === memberId ? { ...m, rewardsRedeemed: m.rewardsRedeemed + 1 } : m
        ),
      }));
      recordAudit('loyalty.reward_redeemed', member.customerName, 'success', undefined, member.merchantId);
      notify(`Reward redeemed for ${member.customerName}`);
      return { ok: true };
    },
    [data.loyaltyMembers, notify, recordAudit]
  );

  const inviteTeamMember = useCallback(
    (member: Omit<TeamMember, 'id' | 'userId' | 'invitedAt' | 'status'>) => {
      const m = data.merchants.find((item) => item.id === member.merchantId);
      const plan = data.plans.find((p) => p.id === m?.planId);
      const current = data.team.filter((t) => t.merchantId === member.merchantId && t.status !== 'revoked').length;
      if (plan && current >= plan.staffLimit) {
        notify(`Staff limit (${plan.staffLimit}) reached on ${plan.name} plan.`, 'error');
        return { ok: false, error: 'Staff limit reached.' };
      }
      const created: TeamMember = {
        ...member,
        id: `tm_${Date.now().toString(36)}`,
        userId: `inv_${Date.now().toString(36)}`,
        status: 'invited',
        invitedAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, team: [created, ...prev.team] }));
      recordAudit('team.invited', created.email, 'success', `Role: ${created.role}`, created.merchantId);
      notify(`Invitation recorded for ${created.email}`);
      return { ok: true };
    },
    [data.merchants, data.plans, data.team, notify, recordAudit]
  );

  const updateTeamMember = useCallback((memberId: string, patch: Partial<TeamMember>) => {
    setData((prev) => ({
      ...prev,
      team: prev.team.map((t) => (t.id === memberId ? { ...t, ...patch } : t)),
    }));
    notify('Team access updated');
  }, [notify]);

  const markNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
    notify('All notifications marked read', 'info');
  }, [notify]);

  const createSupportTicket = useCallback(
    (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => {
      const created: SupportTicket = {
        ...ticket,
        id: `tkt_${Date.now().toString().slice(-4)}`,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, tickets: [created, ...prev.tickets] }));
      notify(`Support ticket ${created.id} submitted`);
    },
    [notify]
  );

  const updateTicketStatus = useCallback((ticketId: string, status: SupportTicket['status']) => {
    setData((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    }));
    notify(`Ticket marked ${status.replace('_', ' ')}`);
  }, [notify]);

  const saveTemplate = useCallback(
    (tpl: QrTemplate) => {
      setData((prev) => {
        const exists = prev.templates.some((t) => t.id === tpl.id);
        return {
          ...prev,
          templates: exists ? prev.templates.map((t) => (t.id === tpl.id ? tpl : t)) : [tpl, ...prev.templates],
        };
      });
      recordAudit('template.saved', tpl.id, 'success', tpl.name);
      notify(`Template "${tpl.name}" saved`);
    },
    [notify, recordAudit]
  );

  const toggleTemplateActive = useCallback((tplId: string) => {
    setData((prev) => ({
      ...prev,
      templates: prev.templates.map((t) => (t.id === tplId ? { ...t, active: !t.active } : t)),
    }));
    notify('Template visibility updated');
  }, [notify]);

  const updatePlan = useCallback(
    (planId: string, patch: Partial<SubscriptionPlan>) => {
      setData((prev) => ({
        ...prev,
        plans: prev.plans.map((p) => (p.id === planId ? { ...p, ...patch } : p)),
      }));
      recordAudit('plan.updated', planId, 'success');
      notify('Subscription plan updated');
    },
    [notify, recordAudit]
  );

  const updateSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
      recordAudit('settings.updated', 'platformSettings', 'success');
      notify('Platform settings saved');
    },
    [notify, recordAudit]
  );

  const resetDemoData = useCallback(() => {
    setData(DEFAULT_DATA);
    notify('Preview workspace restored to default sample data', 'info');
  }, [notify]);

  return (
    <UnnatiContext.Provider
      value={{
        ...data,
        currentUser,
        activeMerchant,
        activePlan,
        cashfreeHealth,
        toasts,
        notify,
        dismissToast,
        signInAsRole,
        signOut,
        registerMerchant,
        updateMerchant,
        addShop,
        updateShop,
        createQrCode,
        updateQrCode,
        deleteQrCode,
        duplicateQrCode,
        recordQrEvent,
        submitLead,
        updateLead,
        addCampaign,
        addCoupon,
        toggleCoupon,
        claimCoupon,
        redeemCoupon,
        addLoyaltyProgram,
        enrollLoyalty,
        awardLoyaltyStamp,
        redeemLoyaltyReward,
        inviteTeamMember,
        updateTeamMember,
        markNotificationsRead,
        createSupportTicket,
        updateTicketStatus,
        saveTemplate,
        toggleTemplateActive,
        updatePlan,
        updateSettings,
        recordAudit,
        resetDemoData,
      }}
    >
      {children}
      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className={`pointer-events-auto cursor-pointer rounded-lg border px-4 py-2.5 text-sm font-medium shadow-md transition-all ${
              t.tone === 'error'
                ? 'bg-red-950 text-red-50 border-red-800'
                : t.tone === 'info'
                  ? 'bg-[#153B35] text-[#F4F2EA] border-[#1D7662]'
                  : 'bg-[#FFFFFF] text-[#153B35] border-[#1D7662]/30'
            }`}
          >
            {t.title}
          </div>
        ))}
      </div>
    </UnnatiContext.Provider>
  );
}

export function useUnnati() {
  const ctx = useContext(UnnatiContext);
  if (!ctx) throw new Error('useUnnati must be used inside UnnatiProvider');
  return ctx;
}
