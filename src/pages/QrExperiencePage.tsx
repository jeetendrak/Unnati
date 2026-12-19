import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ExternalLink,
  Gift,
  Globe,
  Home,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  QrCode as QrCodeIcon,
  ShieldAlert,
  Star,
  Wifi,
  X,
} from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useUnnati } from '../lib/store';
import {
  buildInstagramUrl,
  buildQrPayload,
  buildWhatsAppUrl,
  extractInstagramHandle,
  normalizeSmartLinkUrl,
  sanitizeSafeUrl,
} from '../lib/qrUtils';
import { canAccessAdminPortal, canAccessMerchantPortal } from '../lib/permissions';
import { UnnatiLogo } from '../components/UnnatiLogo';
import { QrCardPreview } from '../components/QrCardPreview';

export function QrExperiencePage({ slug }: { slug: string }) {
  const {
    currentUser,
    qrCodes,
    merchants,
    shops,
    coupons,
    loyaltyPrograms,
    loyaltyMembers,
    recordQrEvent,
    submitLead,
    claimCoupon,
    enrollLoyalty,
  } = useUnnati();
  const { search } = useRouter();
  const fromParam = new URLSearchParams(search).get('from');
  const [showQrModal, setShowQrModal] = useState(false);

  const isMerchantOrAdmin =
    Boolean(currentUser && (canAccessMerchantPortal(currentUser.role) || canAccessAdminPortal(currentUser.role)));
  const backTarget =
    fromParam === 'studio'
      ? { to: '/merchant/qr-studio', label: 'Back to QR Studio' }
      : fromParam === 'qrs' || isMerchantOrAdmin
        ? { to: '/merchant/qrs', label: 'My QR Codes' }
        : { to: '/', label: 'UNNATI Home' };

  const qr = qrCodes.find((q) => q.slug === slug);
  const merchant = qr ? merchants.find((m) => m.id === qr.merchantId) : null;
  const shop = qr ? shops.find((s) => s.id === qr.shopId) : null;

  // Record scan once per slug open
  useEffect(() => {
    if (qr && qr.status === 'active') {
      recordQrEvent(qr.slug, 'qr_scan');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  // Interactive states for Lead / Coupon / Loyalty
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadEnquiry, setLeadEnquiry] = useState('');
  const [leadConsent, setLeadConsent] = useState(false);
  const [leadStatus, setLeadStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const [couponName, setCouponName] = useState('');
  const [couponPhone, setCouponPhone] = useState('');
  const [claimedCode, setClaimedCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [loyName, setLoyName] = useState('');
  const [loyPhone, setLoyPhone] = useState('');
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [loyError, setLoyError] = useState<string | null>(null);

  if (!qr || !merchant) {
    return (
      <div className="min-h-screen bg-[#F4F2EA] flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-2xl border border-[#153B35]/12 bg-white p-8 text-center space-y-4">
          <UnnatiLogo variant="full" tone="dark" className="justify-center" />
          <h1 className="font-display text-xl font-bold text-[#153B35]">QR experience not found</h1>
          <p className="text-sm text-[#75817B]">This link may have been moved or does not exist.</p>
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            {isMerchantOrAdmin && (
              <Link to="/merchant/qrs" className="inline-flex justify-center rounded-lg border border-[#153B35]/20 px-4 py-2.5 text-sm font-semibold text-[#153B35]">
                My QR Codes
              </Link>
            )}
            <Link to="/" className="inline-flex justify-center rounded-lg bg-[#153B35] px-5 py-2.5 text-sm font-semibold text-white">
              Go to UNNATI Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (qr.status !== 'active') {
    return (
      <div className="min-h-screen bg-[#F4F2EA] flex flex-col items-center justify-center p-6 gap-4">
        <div className="w-full max-w-sm rounded-2xl border border-[#153B35]/12 bg-white p-8 text-center space-y-3">
          <p className="text-xs font-medium text-[#75817B] break-words">{merchant.businessName}</p>
          <h1 className="font-display text-xl font-bold text-[#153B35]">
            This QR code is currently {qr.status}.
          </h1>
          <p className="text-sm text-[#75817B]">
            Please check with the counter desk for the latest link or active offer.
          </p>
          <div className="pt-3 flex flex-col sm:flex-row gap-2 justify-center">
            <Link to={backTarget.to} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#153B35] px-4 py-2 text-xs font-semibold text-white">
              <ArrowLeft className="h-3.5 w-3.5" />
              {backTarget.label}
            </Link>
            <Link to="/" className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35]">
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const linkedCoupon = qr.destination.couponId ? coupons.find((c) => c.id === qr.destination.couponId) : coupons.find((c) => c.merchantId === merchant.id && c.active);
  const linkedProgram = qr.destination.loyaltyProgramId
    ? loyaltyPrograms.find((p) => p.id === qr.destination.loyaltyProgramId)
    : loyaltyPrograms.find((p) => p.merchantId === merchant.id && p.active);
  const enrolledMember = activeMemberId ? loyaltyMembers.find((m) => m.id === activeMemberId) : null;

  const openTrackedExternal = (url: string, eventType: Parameters<typeof recordQrEvent>[1]) => {
    const safe = sanitizeSafeUrl(url);
    if (!safe) return;
    recordQrEvent(qr.slug, eventType);
    window.open(safe, '_blank', 'noopener,noreferrer');
  };

  const handleLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const consentText = qr.destination.leadConsentText || `I agree to let ${merchant.businessName} contact me regarding this enquiry.`;
    const res = submitLead(qr.slug, {
      name: leadName,
      phone: leadPhone,
      email: leadEmail,
      enquiry: leadEnquiry,
      consentGiven: leadConsent,
      consentText,
    });
    if (!res.ok) {
      setLeadStatus({ ok: false, msg: res.error || 'Could not submit enquiry.' });
      return;
    }
    setLeadStatus({ ok: true, msg: 'Thank you! Your enquiry has been saved with consent logged.' });
    setLeadName('');
    setLeadPhone('');
    setLeadEmail('');
    setLeadEnquiry('');
    setLeadConsent(false);
  };

  const igHandle = extractInstagramHandle(qr.destination.instagramHandle || merchant.instagram);
  const igUrl = buildInstagramUrl(qr.destination.instagramHandle || merchant.instagram);

  return (
    <div className="min-h-screen bg-[#F4F2EA] flex flex-col items-center justify-between py-5 px-4">
      {/* Navigation strip so preview users can always return to Home / My QR Codes / QR Studio */}
      <div className="w-full max-w-[420px] mb-4 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Link
            to={backTarget.to}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#153B35] hover:bg-[#153B35] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backTarget.label}
          </Link>
          {backTarget.to !== '/' && (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#153B35] hover:bg-[#153B35] hover:text-white transition-colors"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowQrModal(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#1D7662] hover:bg-[#1D7662] hover:text-white transition-colors cursor-pointer"
        >
          <QrCodeIcon className="h-3.5 w-3.5" />
          Show QR
        </button>
      </div>

      <div className="w-full max-w-[420px] min-w-0 space-y-4">
        {/* Brand Header Card */}
        <div
          className="rounded-2xl p-6 text-center text-[#F4F2EA] overflow-hidden"
          style={{ backgroundColor: merchant.primaryColor || '#153B35' }}
        >
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-xl border border-[#E4BD70]/60 bg-white/10 font-display text-lg font-bold text-[#E4BD70]">
            {merchant.logoText || merchant.businessName.slice(0, 2).toUpperCase()}
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight break-words [overflow-wrap:anywhere]">{merchant.businessName}</h1>
          <p className="mt-1 text-xs text-[#F4F2EA]/80 break-words [overflow-wrap:anywhere]">{merchant.tagline}</p>
          {shop && (
            <p className="mt-2 text-[11px] text-[#E4BD70] break-words">{shop.name} · {shop.city}</p>
          )}
        </div>

        {/* Dynamic Destination Body */}
        <div className="rounded-2xl border border-[#153B35]/12 bg-white p-6 space-y-4 overflow-hidden min-w-0">
          {qr.purpose === 'google_review' && (
            <div className="text-center space-y-4">
              <div className="flex justify-center gap-1 text-[#E4BD70]">
                {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-6 w-6 fill-[#E4BD70]" />)}
              </div>
              <h2 className="font-display text-xl font-bold text-[#153B35]">Share your honest review</h2>
              <p className="text-sm text-[#75817B] leading-relaxed">
                {qr.destination.reviewPrompt || 'Your feedback helps neighbours discover our business. Honest reviews are always appreciated.'}
              </p>
              <button
                type="button"
                onClick={() => openTrackedExternal(qr.destination.googleReviewUrl || merchant.googleReviewUrl, 'google_review_click')}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#153B35] py-3.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer"
              >
                Write a Google Review
                <ExternalLink className="h-4 w-4" />
              </button>
              <p className="text-[11px] text-[#75817B]">Clicking records a review-link click only — UNNATI never posts or incentivizes reviews.</p>
            </div>
          )}

          {qr.purpose === 'whatsapp' && (
            <div className="text-center space-y-4">
              <MessageCircle className="h-10 w-10 text-[#1D7662] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#153B35]">Chat on WhatsApp</h2>
              <p className="text-sm text-[#75817B] break-words [overflow-wrap:anywhere]">
                Pre-filled message: “{qr.destination.whatsappMessage || 'Hi! I would like to enquire.'}”
              </p>
              <button
                type="button"
                onClick={() => {
                  const url = buildWhatsAppUrl(
                    qr.destination.whatsappNumber || merchant.whatsapp,
                    qr.destination.whatsappMessage || 'Hi!'
                  );
                  openTrackedExternal(url, 'whatsapp_click');
                }}
                className="w-full rounded-xl bg-[#1D7662] py-3.5 text-sm font-semibold text-white hover:bg-[#153B35] cursor-pointer"
              >
                Open WhatsApp Chat
              </button>
            </div>
          )}

          {qr.purpose === 'instagram' && (
            <div className="text-center space-y-4 min-w-0">
              <Instagram className="h-10 w-10 text-[#153B35] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#153B35] break-words [overflow-wrap:anywhere] max-w-full">
                {igHandle ? `@${igHandle}` : 'Instagram Profile'}
              </h2>
              <p className="text-sm text-[#75817B]">Follow us for updates, new arrivals, and behind-the-scenes stories.</p>
              <button
                type="button"
                onClick={() => openTrackedExternal(igUrl, 'instagram_click')}
                disabled={!igUrl}
                className="w-full rounded-xl bg-[#153B35] py-3.5 text-sm font-semibold text-white hover:bg-[#1D7662] disabled:opacity-50 cursor-pointer"
              >
                Follow on Instagram
              </button>
            </div>
          )}

          {qr.purpose === 'website' && (
            <div className="text-center space-y-4">
              <Globe className="h-10 w-10 text-[#153B35] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#153B35] break-words [overflow-wrap:anywhere]">{qr.appearance.headline}</h2>
              <p className="text-sm text-[#75817B] break-words [overflow-wrap:anywhere]">{qr.appearance.subtext}</p>
              <button
                type="button"
                onClick={() => openTrackedExternal(qr.destination.websiteUrl || merchant.website, 'website_click')}
                className="w-full rounded-xl bg-[#153B35] py-3.5 text-sm font-semibold text-white cursor-pointer"
              >
                Open Website
              </button>
            </div>
          )}

          {qr.purpose === 'google_maps' && (
            <div className="text-center space-y-4">
              <MapPin className="h-10 w-10 text-[#1D7662] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#153B35]">Find us on Google Maps</h2>
              <p className="text-sm text-[#75817B] break-words [overflow-wrap:anywhere]">{qr.destination.mapsAddress || merchant.address}</p>
              <button
                type="button"
                onClick={() => openTrackedExternal(qr.destination.googleMapsUrl || merchant.googleMapsUrl, 'maps_click')}
                className="w-full rounded-xl bg-[#153B35] py-3.5 text-sm font-semibold text-white cursor-pointer"
              >
                Open Directions
              </button>
            </div>
          )}

          {qr.purpose === 'upi' && (
            <div className="text-center space-y-4">
              <h2 className="font-display text-xl font-bold text-[#153B35]">Pay via UPI</h2>
              <p className="font-mono text-sm bg-[#F4F2EA] rounded-lg px-3 py-2 text-[#153B35] break-all">
                {qr.destination.upiId || merchant.upiId}
              </p>
              <button
                type="button"
                onClick={() => {
                  const params = new URLSearchParams({
                    pa: qr.destination.upiId || merchant.upiId,
                    pn: qr.destination.upiPayeeName || merchant.businessName,
                    cu: 'INR',
                  });
                  if (qr.destination.upiAmount) params.set('am', qr.destination.upiAmount);
                  recordQrEvent(qr.slug, 'upi_initiated');
                  window.location.href = `upi://pay?${params.toString()}`;
                }}
                className="w-full rounded-xl bg-[#153B35] py-3.5 text-sm font-semibold text-white cursor-pointer"
              >
                Open UPI App
              </button>
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-left text-xs text-amber-900 flex gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Opening a UPI app initiates payment only. Always show confirmation inside your UPI app at the counter.</span>
              </div>
            </div>
          )}

          {qr.purpose === 'wifi' && (
            <div className="text-center space-y-4">
              <Wifi className="h-10 w-10 text-[#1D7662] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#153B35]">Guest Wi-Fi</h2>
              <div className="rounded-xl bg-[#F4F2EA] p-4 text-left text-sm space-y-1.5">
                <p><span className="text-[#75817B]">Network:</span> <span className="font-semibold text-[#153B35]">{qr.destination.wifiSsid || 'Guest-WiFi'}</span></p>
                <p><span className="text-[#75817B]">Security:</span> <span className="font-mono text-xs">{qr.destination.wifiEncryption || 'WPA'}</span></p>
              </div>
              <p className="text-xs text-[#75817B]">Anyone who scans this QR code may join the configured network. Passwords are not recorded in analytics.</p>
            </div>
          )}

          {qr.purpose === 'smart_qr' && (
            <div className="space-y-2.5">
              {(qr.destination.smartLinks || []).filter((l) => l.enabled).map((link) => {
                const icon =
                  link.type === 'google_review' ? <Star className="h-4 w-4" /> :
                  link.type === 'whatsapp' ? <MessageCircle className="h-4 w-4" /> :
                  link.type === 'instagram' ? <Instagram className="h-4 w-4" /> :
                  link.type === 'google_maps' ? <MapPin className="h-4 w-4" /> :
                  link.type === 'phone' ? <Phone className="h-4 w-4" /> :
                  <Globe className="h-4 w-4" />;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => {
                      const normalized = normalizeSmartLinkUrl(link.type, link.value);
                      if (!normalized) return;
                      if (link.type === 'phone') {
                        window.location.href = normalized;
                      } else if (link.type === 'whatsapp') {
                        openTrackedExternal(normalized, 'whatsapp_click');
                      } else if (link.type === 'google_review') {
                        openTrackedExternal(normalized, 'google_review_click');
                      } else if (link.type === 'instagram') {
                        openTrackedExternal(normalized, 'instagram_click');
                      } else if (link.type === 'google_maps') {
                        openTrackedExternal(normalized, 'maps_click');
                      } else {
                        openTrackedExternal(normalized, 'website_click');
                      }
                    }}
                    className="w-full rounded-xl border border-[#153B35]/15 px-4 py-3.5 text-left text-sm font-semibold text-[#153B35] hover:bg-[#F4F2EA] flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="text-[#1D7662] shrink-0">{icon}</span>
                      <span className="break-words [overflow-wrap:anywhere]">{link.label}</span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#75817B] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}

          {qr.purpose === 'lead_capture' && (
            <form onSubmit={handleLeadSubmit} className="space-y-3.5">
              <h2 className="font-display text-lg font-bold text-[#153B35]">{qr.appearance.headline}</h2>
              {leadStatus?.ok ? (
                <div className="rounded-xl bg-[#1D7662]/10 p-4 text-sm text-[#153B35] flex gap-2">
                  <Check className="h-4 w-4 text-[#1D7662] shrink-0 mt-0.5" />
                  <span>{leadStatus.msg}</span>
                </div>
              ) : (
                <>
                  <input required value={leadName} onChange={(e) => setLeadName(e.target.value)} placeholder="Full name" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  <input required value={leadPhone} onChange={(e) => setLeadPhone(e.target.value)} placeholder="Mobile number" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  {qr.destination.leadFields?.email !== false && (
                    <input type="email" value={leadEmail} onChange={(e) => setLeadEmail(e.target.value)} placeholder="Email (optional)" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  )}
                  {qr.destination.leadFields?.enquiry !== false && (
                    <textarea rows={3} value={leadEnquiry} onChange={(e) => setLeadEnquiry(e.target.value)} placeholder="Your enquiry (optional)" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  )}
                  <label className="flex items-start gap-2.5 text-xs text-[#75817B]">
                    <input type="checkbox" checked={leadConsent} onChange={(e) => setLeadConsent(e.target.checked)} className="mt-0.5 accent-[#153B35]" />
                    <span>{qr.destination.leadConsentText || `I consent to ${merchant.businessName} contacting me regarding my enquiry.`}</span>
                  </label>
                  {leadStatus && !leadStatus.ok && <p className="text-xs text-red-700">{leadStatus.msg}</p>}
                  <button type="submit" className="w-full rounded-xl bg-[#153B35] py-3 text-sm font-semibold text-white cursor-pointer">
                    Submit Enquiry
                  </button>
                </>
              )}
            </form>
          )}

          {qr.purpose === 'coupon' && linkedCoupon && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#1D7662]">
                <Gift className="h-5 w-5" />
                <span className="text-xs font-semibold">Available Offer</span>
              </div>
              <h2 className="font-display text-xl font-bold text-[#153B35]">{linkedCoupon.title}</h2>
              <p className="text-sm text-[#75817B]">{linkedCoupon.description}</p>
              <p className="text-xs text-[#75817B]">Min order ₹{linkedCoupon.minOrderValue} · Valid till {linkedCoupon.expiryDate}</p>

              {claimedCode ? (
                <div className="rounded-xl border-2 border-dashed border-[#1D7662] bg-[#F4F2EA] p-4 text-center space-y-1">
                  <p className="text-xs text-[#75817B]">Show this code at counter</p>
                  <p className="font-mono text-2xl font-bold tracking-widest text-[#153B35]">{claimedCode}</p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = claimCoupon(linkedCoupon.id, couponName, couponPhone);
                    if (!res.ok) {
                      setCouponError(res.error || 'Unable to claim coupon.');
                      return;
                    }
                    recordQrEvent(qr.slug, 'coupon_claimed');
                    setClaimedCode(res.code || linkedCoupon.code);
                    setCouponError(null);
                  }}
                  className="space-y-3"
                >
                  <input required value={couponName} onChange={(e) => setCouponName(e.target.value)} placeholder="Your name" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  <input required value={couponPhone} onChange={(e) => setCouponPhone(e.target.value)} placeholder="Mobile number" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  {couponError && <p className="text-xs text-red-700">{couponError}</p>}
                  <button type="submit" className="w-full rounded-xl bg-[#153B35] py-3 text-sm font-semibold text-white cursor-pointer">
                    Claim Offer Code
                  </button>
                </form>
              )}
            </div>
          )}

          {qr.purpose === 'loyalty' && linkedProgram && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-[#C89F4F]">
                <Award className="h-5 w-5" />
                <span className="text-xs font-semibold text-[#153B35]">{linkedProgram.name}</span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#153B35]">
                Collect {linkedProgram.requiredStamps} stamps for your reward
              </h2>
              <p className="text-xs text-[#75817B]">{linkedProgram.rewardDescription}</p>

              {enrolledMember ? (
                <div className="rounded-xl bg-[#F4F2EA] p-4 space-y-3">
                  <div className="flex justify-between items-baseline">
                    <span className="font-display text-sm font-bold text-[#153B35]">{enrolledMember.customerName}</span>
                    <span className="font-mono text-xs text-[#1D7662] font-semibold">
                      {enrolledMember.stamps} / {linkedProgram.requiredStamps} stamps
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {Array.from({ length: linkedProgram.requiredStamps }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`aspect-square rounded-lg border flex items-center justify-center text-xs font-bold ${
                          idx < enrolledMember.stamps
                            ? 'bg-[#153B35] border-[#153B35] text-[#E4BD70]'
                            : 'bg-white border-[#153B35]/20 text-[#75817B]'
                        }`}
                      >
                        {idx < enrolledMember.stamps ? '✓' : idx + 1}
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-[#75817B]">
                    Show your phone number at the counter so staff can validate today’s stamp (max {linkedProgram.dailyStampCap}/day).
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = enrollLoyalty(linkedProgram.id, loyName, loyPhone);
                    if (!res.ok || !res.member) {
                      setLoyError(res.error || 'Could not enroll.');
                      return;
                    }
                    recordQrEvent(qr.slug, 'loyalty_enrolled');
                    setActiveMemberId(res.member.id);
                    setLoyError(null);
                  }}
                  className="space-y-3"
                >
                  <input required value={loyName} onChange={(e) => setLoyName(e.target.value)} placeholder="Your name" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  <input required value={loyPhone} onChange={(e) => setLoyPhone(e.target.value)} placeholder="Mobile number" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
                  {loyError && <p className="text-xs text-red-700">{loyError}</p>}
                  <button type="submit" className="w-full rounded-xl bg-[#153B35] py-3 text-sm font-semibold text-white cursor-pointer">
                    Open My Stamp Card
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <footer className="mt-8 text-center space-y-1.5">
        <Link to="/" className="inline-flex items-center gap-2 opacity-90 hover:opacity-100">
          <span className="text-[11px] text-[#75817B]">Powered by</span>
          <UnnatiLogo variant="icon" className="h-6 w-6" />
          <span className="font-display text-xs font-extrabold tracking-widest text-[#153B35]">UNNATI</span>
        </Link>
        <p className="text-[10px] text-[#75817B]">Har Business Ki Unnati · Scan. Connect. Grow.</p>
      </footer>

      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl bg-white p-5 space-y-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-bold text-[#153B35] truncate">{qr.name}</p>
              <button
                type="button"
                aria-label="Close QR code preview"
                onClick={() => setShowQrModal(false)}
                className="p-1 rounded-md text-[#75817B] hover:bg-[#F4F2EA] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <QrCardPreview
              payload={buildQrPayload(qr)}
              businessName={merchant.businessName}
              appearance={qr.appearance}
            />
            <p className="text-[11px] font-mono text-[#75817B] text-center break-all">/q/{qr.slug}</p>
          </div>
        </div>
      )}
    </div>
  );
}
