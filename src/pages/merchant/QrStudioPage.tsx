import { useMemo, useState } from 'react';
import { Check, Download, ExternalLink, Printer, ShieldAlert, Trash2 } from 'lucide-react';
import { useUnnati } from '../../lib/store';
import { Link, useRouter } from '../../lib/router';
import { QrCardPreview } from '../../components/QrCardPreview';
import {
  buildInstagramUrl,
  buildQrPayload,
  buildWhatsAppUrl,
  downloadDataUrl,
  downloadSvg,
  exportQrStandeePdf,
  extractInstagramHandle,
  generateQrDataUrl,
  generateQrSvgString,
  getContrastRatio,
  normalizeQrDestination,
  sanitizeSafeUrl,
} from '../../lib/qrUtils';
import { BUSINESS_CATEGORIES, QR_PURPOSE_META } from '../../data/seedData';
import type {
  BusinessCategory,
  QrAppearance,
  QrCode,
  QrDestinationConfig,
  QrFrameStyle,
  QrPurpose,
} from '../../types/unnati';

const STEPS = [
  'Purpose & Category',
  'Template',
  'Destination',
  'Appearance & Text',
  'Publish & Export',
];

const FRAME_STYLES: { id: QrFrameStyle; label: string }[] = [
  { id: 'arch', label: 'Kala Arch' },
  { id: 'heritage_frame', label: 'Heritage Frame' },
  { id: 'corners', label: 'Scanner Corners' },
  { id: 'bold_band', label: 'Bold Top Band' },
  { id: 'card_border', label: 'Minimal Border' },
  { id: 'receipt', label: 'Bistro Receipt' },
  { id: 'none', label: 'Pure Square' },
];

export function QrStudioPage() {
  const { activeMerchant, shops, campaigns, templates, coupons, loyaltyPrograms, createQrCode, deleteQrCode, notify } = useUnnati();
  const { navigate, search } = useRouter();

  const urlTpl = new URLSearchParams(search).get('template');
  const initialTemplate = templates.find((t) => t.id === urlTpl) || templates[0];

  const merchantShops = shops.filter((s) => s.merchantId === activeMerchant?.id && s.status !== 'archived');
  const merchantCampaigns = campaigns.filter((c) => c.merchantId === activeMerchant?.id);
  const merchantCoupons = coupons.filter((c) => c.merchantId === activeMerchant?.id);
  const merchantLoyalty = loyaltyPrograms.filter((p) => p.merchantId === activeMerchant?.id);

  const [step, setStep] = useState(0);
  const [name, setName] = useState('New Counter QR');
  const [slug, setSlug] = useState(`unnati-${Math.random().toString(36).slice(2, 7)}`);
  const [purpose, setPurpose] = useState<QrPurpose>('google_review');
  const [category, setCategory] = useState<BusinessCategory>(activeMerchant?.category || 'Cafe');
  const [shopId, setShopId] = useState<string>(merchantShops[0]?.id || shops[0]?.id || '');
  const [campaignId, setCampaignId] = useState<string>(merchantCampaigns[0]?.id || '');
  const [templateId, setTemplateId] = useState<string>(initialTemplate?.id || 'tpl_kala_arch');
  const [styleFilter, setStyleFilter] = useState<string>('all');
  const [publishedQr, setPublishedQr] = useState<QrCode | null>(null);
  const [scanVerified, setScanVerified] = useState(false);

  const [destination, setDestination] = useState<QrDestinationConfig>({
    googleReviewUrl: activeMerchant?.googleReviewUrl || '',
    reviewPrompt: 'Whether it was your first visit or your fiftieth, an honest review helps neighbours find us.',
    whatsappNumber: activeMerchant?.whatsapp || '',
    whatsappMessage: `Hi ${activeMerchant?.businessName || ''}! I would like to enquire.`,
    instagramHandle: activeMerchant?.instagram || '',
    websiteUrl: activeMerchant?.website || '',
    googleMapsUrl: activeMerchant?.googleMapsUrl || '',
    mapsAddress: activeMerchant?.address || '',
    upiId: activeMerchant?.upiId || '',
    upiPayeeName: activeMerchant?.businessName || '',
    wifiSsid: '',
    wifiEncryption: 'WPA',
    wifiPassword: '',
    leadConsentText: `I agree to let ${activeMerchant?.businessName || 'this business'} contact me regarding my enquiry.`,
    couponId: merchantCoupons[0]?.id,
    loyaltyProgramId: merchantLoyalty[0]?.id,
    smartLinks: [
      { id: 'l1', label: 'Write a Google Review', type: 'google_review', value: activeMerchant?.googleReviewUrl || 'https://google.com', enabled: true },
      { id: 'l2', label: 'Chat on WhatsApp', type: 'whatsapp', value: activeMerchant?.whatsapp || '919800000000', enabled: true },
      { id: 'l3', label: 'Follow on Instagram', type: 'instagram', value: buildInstagramUrl(activeMerchant?.instagram) || '', enabled: true },
      { id: 'l4', label: 'Directions on Maps', type: 'google_maps', value: activeMerchant?.googleMapsUrl || 'https://maps.google.com', enabled: true },
    ],
  });

  const [appearance, setAppearance] = useState<QrAppearance>({
    fgColor: initialTemplate?.fgColor || '#153B35',
    bgColor: initialTemplate?.bgColor || '#FFFFFF',
    cardBg: initialTemplate?.cardBg || '#F4F2EA',
    accentColor: initialTemplate?.accentColor || '#153B35',
    textColor: initialTemplate?.textColor || '#153B35',
    dotStyle: initialTemplate?.dotStyle || 'rounded',
    frameStyle: initialTemplate?.frameStyle || 'arch',
    showCenterBadge: false,
    centerBadgeText: activeMerchant?.logoText || 'UN',
    logoSizePct: 18,
    headline: initialTemplate?.defaultHeadline || 'Loved your visit?',
    subtext: initialTemplate?.defaultSubtext || 'Scan to share your honest review on Google',
    instructions: 'Open your phone camera and point at the QR code',
    ctaText: initialTemplate?.defaultCta || 'Scan to review',
    footerText: `${activeMerchant?.city || 'India'} · Powered by UNNATI`,
  });

  const applyTemplate = (tplId: string) => {
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;
    setTemplateId(tpl.id);
    setAppearance((prev) => ({
      ...prev,
      fgColor: tpl.fgColor,
      bgColor: tpl.bgColor,
      cardBg: tpl.cardBg,
      accentColor: tpl.accentColor,
      textColor: tpl.textColor,
      dotStyle: tpl.dotStyle,
      frameStyle: tpl.frameStyle,
      headline: tpl.defaultHeadline,
      subtext: tpl.defaultSubtext,
      ctaText: tpl.defaultCta,
    }));
  };

  const previewQr: QrCode = useMemo(
    () => ({
      id: publishedQr?.id || 'draft',
      slug: publishedQr?.slug || slug,
      merchantId: activeMerchant?.id || 'm_chai_clay',
      shopId,
      campaignId: campaignId || undefined,
      name,
      purpose,
      category,
      templateId,
      destination,
      appearance,
      status: 'active',
      scans: 0,
      uniqueVisitors: 0,
      clicks: 0,
      lastActivityAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    [publishedQr, slug, activeMerchant, shopId, campaignId, name, purpose, category, templateId, destination, appearance]
  );

  const payload = buildQrPayload(previewQr);
  const contrastRatio = getContrastRatio(appearance.fgColor, appearance.bgColor);

  const checklist = [
    { label: 'Destination configured', ok: Boolean(payload && payload.length > 10) },
    { label: 'Contrast ratio acceptable (≥ 3.5:1)', ok: contrastRatio >= 3.5 },
    { label: 'Center logo safe (≤ 24%)', ok: !appearance.showCenterBadge || appearance.logoSizePct <= 24 },
    { label: 'Business branding complete', ok: Boolean(activeMerchant?.businessName && appearance.headline) },
    { label: 'Scan test verified by owner', ok: scanVerified },
  ];

  const handlePublish = () => {
    if (!activeMerchant) return;
    const cleanDest = normalizeQrDestination(destination);
    setDestination(cleanDest);
    const res = createQrCode({
      slug,
      merchantId: activeMerchant.id,
      shopId: shopId || merchantShops[0]?.id || 'shop_default',
      campaignId: campaignId || undefined,
      name: name.trim() || 'Untitled QR',
      purpose,
      category,
      templateId,
      destination: cleanDest,
      appearance,
      status: 'active',
    });
    if (res.ok && res.qr) {
      setPublishedQr(res.qr);
      setStep(4);
    }
  };

  const handleDownloadPng = async () => {
    const url = await generateQrDataUrl(payload, { fgColor: appearance.fgColor, bgColor: appearance.bgColor, width: 1024 });
    downloadDataUrl(url, `UNNATI-${previewQr.slug}.png`);
    notify('Downloaded high-resolution PNG');
  };

  const handleDownloadSvg = async () => {
    const svg = await generateQrSvgString(payload, { fgColor: appearance.fgColor, bgColor: appearance.bgColor });
    downloadSvg(svg, `UNNATI-${previewQr.slug}.svg`);
    notify('Downloaded scalable SVG');
  };

  const handleDownloadPdf = async (layout: 'A4' | 'A4-2up' | '4x6') => {
    await exportQrStandeePdf(previewQr, activeMerchant?.businessName || 'UNNATI Business', layout);
    notify(`Exported print-ready ${layout} PDF`);
  };

  const visibleTemplates = templates.filter((t) => {
    if (!t.active) return false;
    if (styleFilter !== 'all' && t.style !== styleFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">QR Studio</h1>
          <p className="text-sm text-[#75817B]">Create, validate, publish, and export print-ready dynamic QR experiences.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                step === idx ? 'bg-[#153B35] text-white' : idx < step ? 'bg-[#1D7662]/15 text-[#153B35]' : 'bg-white border border-[#153B35]/12 text-[#75817B]'
              }`}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controls */}
        <div className="lg:col-span-7 rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-5">
          {step === 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#153B35] mb-1">QR Experience Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#153B35] mb-1">URL Slug (/q/slug)</label>
                  <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 font-mono text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#153B35] mb-1">Business Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value as BusinessCategory)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                    {BUSINESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#153B35] mb-1">Shop / Location</label>
                  <select value={shopId} onChange={(e) => setShopId(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                    {merchantShops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#153B35] mb-1">Campaign (Optional)</label>
                  <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                    <option value="">None</option>
                    {merchantCampaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#153B35] mb-2">Choose QR Purpose</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(QR_PURPOSE_META) as QrPurpose[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPurpose(p)}
                      className={`text-left rounded-lg border p-3 cursor-pointer transition-colors ${
                        purpose === p ? 'border-[#153B35] bg-[#153B35]/5' : 'border-[#153B35]/12 hover:border-[#1D7662]'
                      }`}
                    >
                      <p className="text-sm font-semibold text-[#153B35]">{QR_PURPOSE_META[p].label}</p>
                      <p className="text-xs text-[#75817B] mt-0.5">{QR_PURPOSE_META[p].description}</p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'minimal', 'modern', 'indian_heritage', 'premium', 'cute', 'bold', 'elegant', 'professional'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStyleFilter(s)}
                    className={`rounded px-2.5 py-1 text-xs capitalize cursor-pointer ${styleFilter === s ? 'bg-[#153B35] text-white' : 'bg-[#F4F2EA] text-[#252B29]'}`}
                  >
                    {s.replace('_', ' ')}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
                {visibleTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => applyTemplate(tpl.id)}
                    className={`text-left rounded-xl border p-4 cursor-pointer transition-colors ${
                      templateId === tpl.id ? 'border-[#153B35] ring-1 ring-[#153B35]' : 'border-[#153B35]/12 hover:border-[#1D7662]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[#153B35]">{tpl.name}</span>
                      <span className="text-[11px] text-[#75817B] capitalize">{tpl.isPremium ? 'Premium' : 'Standard'}</span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      {[tpl.cardBg, tpl.accentColor, tpl.fgColor].map((c, i) => (
                        <span key={i} className="h-4 w-4 rounded border border-black/15" style={{ backgroundColor: c }} />
                      ))}
                      <span className="text-xs text-[#75817B] ml-1 capitalize">{tpl.style.replace('_', ' ')}</span>
                    </div>
                    <p className="text-xs text-[#75817B] mt-2 line-clamp-2">{tpl.description}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs text-[#75817B]">Configuring destination for: <strong className="text-[#153B35]">{QR_PURPOSE_META[purpose].label}</strong></p>
              {purpose === 'google_review' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Google Review URL</label>
                    <input value={destination.googleReviewUrl || ''} onChange={(e) => setDestination({ ...destination, googleReviewUrl: e.target.value })} placeholder="https://g.page/r/.../review" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Compliant Review Message</label>
                    <textarea rows={3} value={destination.reviewPrompt || ''} onChange={(e) => setDestination({ ...destination, reviewPrompt: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                    <p className="text-[11px] text-[#75817B] mt-1">Never incentivize only positive reviews or filter out low ratings.</p>
                  </div>
                </>
              )}
              {purpose === 'whatsapp' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold mb-1">WhatsApp Number (with country code)</label>
                    <input value={destination.whatsappNumber || ''} onChange={(e) => setDestination({ ...destination, whatsappNumber: e.target.value })} placeholder="919820144510" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                    {destination.whatsappNumber && (
                      <p className="text-[11px] text-[#1D7662] mt-1 font-mono break-all">
                        Will open: {buildWhatsAppUrl(destination.whatsappNumber)}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Pre-filled Message</label>
                    <textarea rows={3} value={destination.whatsappMessage || ''} onChange={(e) => setDestination({ ...destination, whatsappMessage: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  </div>
                </>
              )}
              {purpose === 'instagram' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Instagram Username or Profile URL</label>
                  <input
                    value={destination.instagramHandle || ''}
                    onChange={(e) => setDestination({ ...destination, instagramHandle: e.target.value })}
                    onBlur={(e) => setDestination({ ...destination, instagramHandle: extractInstagramHandle(e.target.value) })}
                    placeholder="yourbusiness or https://instagram.com/yourbusiness"
                    className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm"
                  />
                  <p className="text-[11px] text-[#75817B] mt-1">
                    Enter just your username (e.g. <span className="font-mono">jeet_kulkarni</span>) or paste your full Instagram link — we automatically prevent duplicate prefixes.
                  </p>
                  {destination.instagramHandle && (
                    <p className="text-[11px] text-[#1D7662] mt-1 font-mono break-all">
                      Will open: {buildInstagramUrl(destination.instagramHandle) || 'Enter a valid handle'}
                    </p>
                  )}
                </div>
              )}
              {purpose === 'website' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">Target Website URL</label>
                  <input value={destination.websiteUrl || ''} onChange={(e) => setDestination({ ...destination, websiteUrl: e.target.value })} placeholder="https://yourbusiness.in" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  {destination.websiteUrl && (
                    <p className="text-[11px] text-[#1D7662] mt-1 font-mono break-all">
                      Will open: {sanitizeSafeUrl(destination.websiteUrl) || 'Enter a valid URL'}
                    </p>
                  )}
                </div>
              )}
              {purpose === 'google_maps' && (
                <>
                  <input value={destination.googleMapsUrl || ''} onChange={(e) => setDestination({ ...destination, googleMapsUrl: e.target.value })} placeholder="https://maps.google.com/?q=..." className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  <input value={destination.mapsAddress || ''} onChange={(e) => setDestination({ ...destination, mapsAddress: e.target.value })} placeholder="Display address" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                </>
              )}
              {purpose === 'upi' && (
                <>
                  <input value={destination.upiId || ''} onChange={(e) => setDestination({ ...destination, upiId: e.target.value })} placeholder="merchant@upi" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
                  <input value={destination.upiPayeeName || ''} onChange={(e) => setDestination({ ...destination, upiPayeeName: e.target.value })} placeholder="Payee business name" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>Scanning opens a UPI app for payment initiation only. Always verify successful payment confirmation separately.</span>
                  </div>
                </>
              )}
              {purpose === 'wifi' && (
                <>
                  <input value={destination.wifiSsid || ''} onChange={(e) => setDestination({ ...destination, wifiSsid: e.target.value })} placeholder="Network name (SSID)" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  <select value={destination.wifiEncryption || 'WPA'} onChange={(e) => setDestination({ ...destination, wifiEncryption: e.target.value as 'WPA' | 'WEP' | 'nopass' })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (no password)</option>
                  </select>
                  <input type="password" value={destination.wifiPassword || ''} onChange={(e) => setDestination({ ...destination, wifiPassword: e.target.value })} placeholder="Wi-Fi Password (encoded locally in browser)" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                  <p className="text-[11px] text-[#75817B]">Anyone who scans this QR may access the configured network. Passwords are never sent to analytics.</p>
                </>
              )}
              {purpose === 'lead_capture' && (
                <textarea rows={3} value={destination.leadConsentText || ''} onChange={(e) => setDestination({ ...destination, leadConsentText: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" placeholder="Consent statement shown above submit button" />
              )}
              {purpose === 'coupon' && (
                <select value={destination.couponId || ''} onChange={(e) => setDestination({ ...destination, couponId: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                  {merchantCoupons.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
                </select>
              )}
              {purpose === 'loyalty' && (
                <select value={destination.loyaltyProgramId || ''} onChange={(e) => setDestination({ ...destination, loyaltyProgramId: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                  {merchantLoyalty.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.requiredStamps} stamps)</option>)}
                </select>
              )}
              {purpose === 'smart_qr' && (
                <div className="space-y-2">
                  {(destination.smartLinks || []).map((link, idx) => (
                    <div key={link.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="checkbox"
                        checked={link.enabled}
                        onChange={(e) => {
                          const next = [...(destination.smartLinks || [])];
                          next[idx] = { ...link, enabled: e.target.checked };
                          setDestination({ ...destination, smartLinks: next });
                        }}
                        className="col-span-1 accent-[#153B35]"
                      />
                      <input
                        value={link.label}
                        onChange={(e) => {
                          const next = [...(destination.smartLinks || [])];
                          next[idx] = { ...link, label: e.target.value };
                          setDestination({ ...destination, smartLinks: next });
                        }}
                        className="col-span-5 rounded border border-[#153B35]/20 px-2 py-1.5 text-xs"
                      />
                      <input
                        value={link.value}
                        onChange={(e) => {
                          const next = [...(destination.smartLinks || [])];
                          next[idx] = { ...link, value: e.target.value };
                          setDestination({ ...destination, smartLinks: next });
                        }}
                        className="col-span-6 rounded border border-[#153B35]/20 px-2 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'fgColor', label: 'QR Dots' },
                  { key: 'bgColor', label: 'QR Bg' },
                  { key: 'cardBg', label: 'Card Bg' },
                  { key: 'accentColor', label: 'Accent' },
                ].map((c) => (
                  <label key={c.key} className="block text-xs font-medium">
                    <span className="text-[#75817B]">{c.label}</span>
                    <input
                      type="color"
                      value={appearance[c.key as keyof QrAppearance] as string}
                      onChange={(e) => setAppearance({ ...appearance, [c.key]: e.target.value })}
                      className="mt-1 h-9 w-full rounded border border-[#153B35]/20 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Frame Style</label>
                  <select value={appearance.frameStyle} onChange={(e) => setAppearance({ ...appearance, frameStyle: e.target.value as QrFrameStyle })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                    {FRAME_STYLES.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-3 pt-5">
                  <label className="flex items-center gap-2 text-xs font-medium">
                    <input type="checkbox" checked={appearance.showCenterBadge} onChange={(e) => setAppearance({ ...appearance, showCenterBadge: e.target.checked })} className="accent-[#153B35]" />
                    Show center badge
                  </label>
                  {appearance.showCenterBadge && (
                    <input value={appearance.centerBadgeText} maxLength={3} onChange={(e) => setAppearance({ ...appearance, centerBadgeText: e.target.value })} className="w-16 rounded border border-[#153B35]/20 px-2 py-1 text-xs font-bold text-center" />
                  )}
                </div>
              </div>
              <input value={appearance.headline} onChange={(e) => setAppearance({ ...appearance, headline: e.target.value })} placeholder="Headline" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
              <input value={appearance.subtext} onChange={(e) => setAppearance({ ...appearance, subtext: e.target.value })} placeholder="Supporting subtext" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input value={appearance.ctaText} onChange={(e) => setAppearance({ ...appearance, ctaText: e.target.value })} placeholder="CTA text" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
                <input value={appearance.footerText} onChange={(e) => setAppearance({ ...appearance, footerText: e.target.value })} placeholder="Footer text" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div className="space-y-2">
                <h2 className="font-display text-base font-bold text-[#153B35]">QR Readability & Validation Checklist</h2>
                {checklist.map((item) => (
                  <div key={item.label} className="flex items-center gap-2.5 text-sm">
                    <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${item.ok ? 'bg-[#1D7662] text-white' : 'bg-[#EAE6D9] text-[#75817B]'}`}>
                      <Check className="h-3 w-3" />
                    </span>
                    <span className={item.ok ? 'text-[#153B35]' : 'text-[#75817B]'}>{item.label}</span>
                  </div>
                ))}
                <label className="flex items-center gap-2 text-xs text-[#252B29] pt-2 cursor-pointer">
                  <input type="checkbox" checked={scanVerified} onChange={(e) => setScanVerified(e.target.checked)} className="accent-[#153B35]" />
                  I tested scanning this QR code with a phone camera.
                </label>
              </div>

              <div className="pt-4 border-t border-[#153B35]/10 flex flex-wrap gap-2.5">
                {!publishedQr && (
                  <button type="button" onClick={handlePublish} className="rounded-lg bg-[#153B35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
                    Save & Publish QR
                  </button>
                )}
                <button type="button" onClick={handleDownloadPng} className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] hover:bg-[#F4F2EA] cursor-pointer">
                  <Download className="h-3.5 w-3.5" /> PNG (1024px)
                </button>
                <button type="button" onClick={handleDownloadSvg} className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] hover:bg-[#F4F2EA] cursor-pointer">
                  <Download className="h-3.5 w-3.5" /> SVG Vector
                </button>
                <button type="button" onClick={() => handleDownloadPdf('4x6')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] hover:bg-[#F4F2EA] cursor-pointer">
                  <Printer className="h-3.5 w-3.5" /> 4×6 Standee PDF
                </button>
                <button type="button" onClick={() => handleDownloadPdf('A4')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] hover:bg-[#F4F2EA] cursor-pointer">
                  <Printer className="h-3.5 w-3.5" /> A4 Poster PDF
                </button>
                <button type="button" onClick={() => handleDownloadPdf('A4-2up')} className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] hover:bg-[#F4F2EA] cursor-pointer">
                  <Printer className="h-3.5 w-3.5" /> A4 Two-Card PDF
                </button>
              </div>

              {publishedQr && (
                <div className="rounded-lg bg-[#1D7662]/10 p-4 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#153B35]">Published live at /q/{publishedQr.slug}</p>
                    <p className="text-xs text-[#75817B]">Dynamic edits will never alter this printed QR image.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/q/${publishedQr.slug}?from=studio`)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#1D7662] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      Open Live Page <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                    <Link
                      to="/merchant/qrs"
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#153B35]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#153B35] whitespace-nowrap"
                    >
                      View My QR Codes
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setPublishedQr(null);
                        setSlug(`unnati-${Math.random().toString(36).slice(2, 7)}`);
                        setStep(0);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#153B35]/20 bg-white px-3 py-1.5 text-xs font-semibold text-[#153B35] cursor-pointer whitespace-nowrap"
                    >
                      + Create Another
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteQrCode(publishedQr.id);
                        setPublishedQr(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step Footer Navigation */}
          <div className="pt-4 border-t border-[#153B35]/10 flex items-center justify-between">
            <button type="button" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} className="text-sm font-medium text-[#75817B] disabled:opacity-40 cursor-pointer">
              ← Previous
            </button>
            {step < 4 ? (
              <button type="button" onClick={() => setStep((s) => Math.min(4, s + 1))} className="rounded-lg bg-[#153B35] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
                Next Step →
              </button>
            ) : !publishedQr ? (
              <button type="button" onClick={handlePublish} className="rounded-lg bg-[#1D7662] px-5 py-2 text-sm font-semibold text-white hover:bg-[#153B35] cursor-pointer">
                Publish QR Now
              </button>
            ) : null}
          </div>
        </div>

        {/* Right: Live Scannable Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#75817B]">
            <span>Live Scannable Preview</span>
            <span className="font-mono tabular-nums">Contrast {contrastRatio}:1</span>
          </div>
          <QrCardPreview
            payload={payload}
            businessName={activeMerchant?.businessName || 'Your Business'}
            appearance={appearance}
          />
          <p className="text-[11px] font-mono text-[#75817B] break-all bg-white rounded-lg border border-[#153B35]/10 px-3 py-2">
            {payload}
          </p>
        </div>
      </div>
    </div>
  );
}
