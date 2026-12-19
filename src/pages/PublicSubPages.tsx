import React, { useState } from 'react';
import { Check, Search } from 'lucide-react';
import { Link } from '../lib/router';
import { useUnnati } from '../lib/store';
import { QrCardPreview } from '../components/QrCardPreview';
import { BUSINESS_CATEGORIES, QR_PURPOSE_META } from '../data/seedData';
import { UNNATI_BADGE_SRC, UNNATI_HORIZONTAL_LOGO_SRC } from '../components/UnnatiLogo';
import type { QrPurpose, TemplateStyle } from '../types/unnati';

const SALON_IMAGE = '/src/assets/images/industry_salon_boutique_1797683404110.jpg';
const BISTRO_IMAGE = '/src/assets/images/industry_restaurant_dining_1797683404212.jpg';
const RETAIL_IMAGE = '/src/assets/images/industry_retail_boutique_1797683404079.jpg';

export function FeaturesPage() {
  const purposes = Object.keys(QR_PURPOSE_META) as QrPurpose[];
  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-16">
      <div className="max-w-2xl mb-12">
        <p className="text-xs font-medium text-[#1D7662] mb-2">Platform Capabilities</p>
        <h1 className="font-display text-4xl font-bold text-[#153B35]">Eleven smart QR experiences in one platform.</h1>
        <p className="mt-3 text-[#75817B] leading-relaxed">
          Configure dynamic destinations, collect consented leads, issue redeemable coupons, run fraud-resistant loyalty stamp cards, and export print-ready standees.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {purposes.map((key, idx) => (
          <div key={key} className="rounded-xl border border-[#153B35]/12 bg-white p-6">
            <p className="text-xs text-[#75817B] font-mono tabular-nums">{String(idx + 1).padStart(2, '0')}.</p>
            <h2 className="mt-2 font-display text-lg font-bold text-[#153B35]">{QR_PURPOSE_META[key].label}</h2>
            <p className="mt-2 text-sm text-[#252B29]/75 leading-relaxed">{QR_PURPOSE_META[key].description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HowItWorksPage() {
  const steps = [
    { num: '01', title: 'Register your business & shops', copy: 'Add your brand profile, logo, contact numbers, Google Review URL, and branch locations in minutes.' },
    { num: '02', title: 'Design inside QR Studio', copy: 'Select from print-ready UNNATI templates, customize colours with automatic contrast checks, and preview a genuinely scannable QR.' },
    { num: '03', title: 'Place standees or parcel stickers', copy: 'Download high-resolution PNG, SVG, A4, A4 two-card, or 4×6 inch print-ready PDFs for counters, tables, and delivery bags.' },
    { num: '04', title: 'Convert scans into action', copy: 'Guests reach fast, mobile-first pages without installing an app. Track scans, clicks, leads, coupons, and loyalty visits live.' },
  ];
  return (
    <div className="mx-auto max-w-[1040px] px-5 md:px-8 py-16">
      <p className="text-xs font-medium text-[#1D7662] mb-2">How It Works</p>
      <h1 className="font-display text-4xl font-bold text-[#153B35] mb-10">From counter standee to repeat customer in four steps.</h1>
      <div className="space-y-6">
        {steps.map((s) => (
          <div key={s.num} className="grid grid-cols-1 md:grid-cols-12 gap-4 rounded-xl border border-[#153B35]/12 bg-white p-6 md:p-8">
            <div className="md:col-span-2 font-mono text-2xl font-bold text-[#1D7662] tabular-nums">{s.num}</div>
            <div className="md:col-span-10">
              <h2 className="font-display text-xl font-bold text-[#153B35]">{s.title}</h2>
              <p className="mt-2 text-sm text-[#252B29]/75 leading-relaxed">{s.copy}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-10">
        <Link to="/register" className="inline-flex rounded-lg bg-[#153B35] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1D7662]">
          Create Your First QR Experience
        </Link>
      </div>
    </div>
  );
}

export function IndustriesPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-16">
      <div className="max-w-2xl mb-12">
        <p className="text-xs font-medium text-[#1D7662] mb-2">Industries</p>
        <h1 className="font-display text-4xl font-bold text-[#153B35]">Built for 17 local business categories across India.</h1>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <img src={BISTRO_IMAGE} alt="Indian cafe and bistro dining" className="aspect-[4/3] w-full rounded-xl object-cover" />
        <img src={SALON_IMAGE} alt="Modern salon and spa studio" className="aspect-[4/3] w-full rounded-xl object-cover" />
        <img src={RETAIL_IMAGE} alt="Indian textile boutique counter" className="aspect-[4/3] w-full rounded-xl object-cover" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {BUSINESS_CATEGORIES.map((cat) => (
          <div key={cat} className="rounded-lg border border-[#153B35]/12 bg-white p-4">
            <p className="font-display text-sm font-semibold text-[#153B35]">{cat}</p>
            <p className="text-xs text-[#75817B] mt-1">Reviews · WhatsApp · Coupons</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TemplatesShowcasePage() {
  const { templates } = useUnnati();
  const [styleFilter, setStyleFilter] = useState<'all' | TemplateStyle>('all');
  const [search, setSearch] = useState('');

  const filtered = templates.filter((t) => {
    if (!t.active) return false;
    if (styleFilter !== 'all' && t.style !== styleFilter) return false;
    if (search && !t.name.toLowerCase().includes(search.toLowerCase()) && !t.description.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  const styles: ('all' | TemplateStyle)[] = ['all', 'minimal', 'modern', 'indian_heritage', 'premium', 'cute', 'bold', 'elegant', 'professional'];

  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-16">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-medium text-[#1D7662] mb-2">Template Library</p>
        <h1 className="font-display text-4xl font-bold text-[#153B35]">Original UNNATI QR standees & cards.</h1>
        <p className="mt-2 text-[#75817B]">Filter by style and launch straight inside QR Studio to customize colours, logos, and print formats.</p>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex flex-wrap gap-1.5">
          {styles.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStyleFilter(s)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                styleFilter === s ? 'bg-[#153B35] text-white' : 'bg-white border border-[#153B35]/12 text-[#252B29]'
              }`}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-64">
          <Search className="h-4 w-4 text-[#75817B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates..."
            className="w-full rounded-lg border border-[#153B35]/15 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#1D7662]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {filtered.map((tpl) => (
          <div key={tpl.id} className="flex flex-col">
            <QrCardPreview
              compact
              payload="https://unnati.app/q/chai-and-clay-hub"
              businessName="Your Business"
              appearance={{
                fgColor: tpl.fgColor,
                bgColor: tpl.bgColor,
                cardBg: tpl.cardBg,
                accentColor: tpl.accentColor,
                textColor: tpl.textColor,
                dotStyle: tpl.dotStyle,
                frameStyle: tpl.frameStyle,
                showCenterBadge: false,
                centerBadgeText: '',
                logoSizePct: 18,
                headline: tpl.defaultHeadline,
                subtext: tpl.defaultSubtext,
                instructions: '',
                ctaText: tpl.defaultCta,
                footerText: '',
              }}
            />
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#153B35]">{tpl.name}</h3>
              <span className="text-xs text-[#75817B]">{tpl.isPremium ? 'Premium' : 'Standard'}</span>
            </div>
            <p className="text-xs text-[#75817B] mt-1 line-clamp-2">{tpl.description}</p>
            <Link to={`/merchant/qr-studio?template=${tpl.id}`} className="mt-2 text-xs font-semibold text-[#1D7662] hover:text-[#153B35]">
              Use in QR Studio →
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PricingPage() {
  const { plans } = useUnnati();
  const [annual, setAnnual] = useState(false);

  return (
    <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-medium text-[#1D7662] mb-2">Subscription Plans</p>
          <h1 className="font-display text-4xl font-bold text-[#153B35]">Transparent plans for every stage of growth.</h1>
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#153B35]/12 p-1 self-start">
          <button type="button" onClick={() => setAnnual(false)} className={`px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${!annual ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`}>Monthly</button>
          <button type="button" onClick={() => setAnnual(true)} className={`px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${annual ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`}>Annual (2 months free)</button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#153B35]/12 bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#153B35]/12 bg-[#F4F2EA]/60">
              <th className="p-4 font-display font-bold text-[#153B35]">Plan</th>
              <th className="p-4 font-display font-bold text-[#153B35] text-right">Price</th>
              <th className="p-4 font-display font-bold text-[#153B35] text-right">QR Codes</th>
              <th className="p-4 font-display font-bold text-[#153B35] text-right">Shops</th>
              <th className="p-4 font-display font-bold text-[#153B35] text-right">Staff</th>
              <th className="p-4 font-display font-bold text-[#153B35]">Loyalty & Export</th>
              <th className="p-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#153B35]/10">
            {plans.filter((p) => p.active).map((p) => (
              <tr key={p.id}>
                <td className="p-4">
                  <p className="font-display font-bold text-[#153B35]">{p.name}</p>
                  <p className="text-xs text-[#75817B]">{p.audience}</p>
                </td>
                <td className="p-4 text-right font-mono font-semibold tabular-nums">
                  ₹{(annual ? p.annualPriceInr : p.monthlyPriceInr).toLocaleString('en-IN')}
                </td>
                <td className="p-4 text-right font-mono tabular-nums">{p.qrLimit}</td>
                <td className="p-4 text-right font-mono tabular-nums">{p.shopLimit}</td>
                <td className="p-4 text-right font-mono tabular-nums">{p.staffLimit}</td>
                <td className="p-4 text-xs text-[#252B29]">
                  {p.loyaltyEnabled ? 'Loyalty included' : 'No loyalty'} · {p.csvExportEnabled ? 'CSV export' : 'No CSV'}
                </td>
                <td className="p-4 text-right">
                  <Link to="/register" className="inline-flex rounded-lg bg-[#153B35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D7662] whitespace-nowrap">
                    Choose
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-[880px] px-5 md:px-8 py-16 space-y-6">
      <p className="text-xs font-medium text-[#1D7662]">About UNNATI</p>
      <h1 className="font-display text-4xl font-bold text-[#153B35]">
        <span className="font-devanagari">उन्नति</span> — Progress designed for every local counter.
      </h1>
      <p className="text-base text-[#252B29]/80 leading-relaxed">
        UNNATI was conceived to bridge the gap between offline footfall and lasting digital customer relationships for independent Indian businesses — cafes, salons, boutiques, clinics, kiranas, bakeries, and growing multi-branch brands.
      </p>
      <p className="text-base text-[#252B29]/80 leading-relaxed">
        Instead of static QR images that stop being useful after printing, UNNATI powers dynamic, measurable experiences that turn a single glance at a counter standee into Google reviews, direct WhatsApp enquiries, consented leads, redeemed offers, and loyal repeat visits.
      </p>
      <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#153B35]/12 bg-white p-6 flex flex-col items-center justify-center gap-3">
          <img src={UNNATI_HORIZONTAL_LOGO_SRC} alt="UNNATI horizontal QR logo" className="h-24 w-auto object-contain" />
          <p className="text-xs text-[#75817B]">Primary Horizontal Lockup</p>
        </div>
        <div className="rounded-xl bg-[#153B35] p-6 flex flex-col items-center justify-center gap-3">
          <img src={UNNATI_BADGE_SRC} alt="UNNATI circular business growth badge" className="h-24 w-24 object-contain" />
          <p className="text-xs text-[#F4F2EA]/75">Official Emblem Badge</p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { notify, settings } = useUnnati();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) {
      notify('Please complete name, valid email, and message.', 'error');
      return;
    }
    setSent(true);
    notify('Enquiry received — our team will reply soon.');
  };

  return (
    <div className="mx-auto max-w-[960px] px-5 md:px-8 py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
      <div className="md:col-span-5 space-y-4">
        <p className="text-xs font-medium text-[#1D7662]">Contact</p>
        <h1 className="font-display text-3xl font-bold text-[#153B35]">Talk with our team.</h1>
        <p className="text-sm text-[#75817B] leading-relaxed">
          Questions on multi-location rollouts, custom standee templates, or Cashfree billing setup? Drop us a note.
        </p>
        <div className="pt-4 border-t border-[#153B35]/12 text-sm space-y-1.5">
          <p className="font-medium text-[#153B35]">{settings.supportEmail}</p>
          <p className="text-[#75817B]">{settings.supportPhone}</p>
        </div>
      </div>
      <div className="md:col-span-7 rounded-xl border border-[#153B35]/12 bg-white p-6 md:p-8">
        {sent ? (
          <div className="py-8 text-center space-y-3">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1D7662]/10 text-[#1D7662]">
              <Check className="h-5 w-5" />
            </div>
            <h2 className="font-display text-xl font-bold text-[#153B35]">Message recorded</h2>
            <p className="text-sm text-[#75817B]">We have logged your enquiry in this preview session.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#252B29] mb-1">Your name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" placeholder="e.g. Rohan Kulkarni" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252B29] mb-1">Email address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" placeholder="name@business.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252B29] mb-1">How can we help?</label>
              <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" placeholder="Tell us about your business and number of locations..." />
            </div>
            <button type="submit" className="w-full rounded-lg bg-[#153B35] py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
              Send Enquiry
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function FaqPage() {
  const items = [
    ['Is my data isolated from other businesses?', 'Yes. Every document is scoped by merchantId and enforced via deny-by-default Firestore Security Rules and RBAC permissions.'],
    ['How do Wi-Fi QR codes handle passwords?', 'Wi-Fi QR payloads are generated directly inside your browser using the standard WIFI: format. Passwords are not logged to analytics.'],
    ['What happens if my subscription expires?', 'Your business data is preserved safely — never deleted automatically. Limits apply only to creating new active campaigns until renewal.'],
    ['Are UPI QR scans marked as paid automatically?', 'No. Opening a UPI app only records payment initiation. Real payment confirmations require verified payment gateway webhooks.'],
  ];
  return (
    <div className="mx-auto max-w-[840px] px-5 md:px-8 py-16 space-y-6">
      <h1 className="font-display text-3xl font-bold text-[#153B35]">Frequently Asked Questions</h1>
      <div className="divide-y divide-[#153B35]/12 border-y border-[#153B35]/12">
        {items.map(([q, a]) => (
          <div key={q} className="py-5">
            <h2 className="font-display text-base font-bold text-[#153B35]">{q}</h2>
            <p className="mt-1.5 text-sm text-[#252B29]/75 leading-relaxed">{a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LegalPage({ type }: { type: 'terms' | 'privacy' | 'refund' }) {
  const content = {
    terms: {
      title: 'Terms & Conditions',
      body: [
        'UNNATI provides dynamic QR-powered customer engagement, analytics, coupon, and loyalty software for registered merchants.',
        'Merchants agree not to use QR destinations for unlawful content, misleading UPI payment requests, phishing redirects, or incentivizing exclusively positive Google reviews.',
        'Subscription fees, usage limits, and renewal cycles are governed by the active plan selected inside Subscription & Billing.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      body: [
        'We follow data minimization principles aligned with Indian data protection expectations. No phone numbers, emails, or passwords are embedded inside public QR URLs.',
        'Lead capture forms require explicit consent checkboxes with logged timestamps. Merchants remain responsible for honoring customer consent withdrawal and deletion requests.',
        'Analytics distinguish camera scans, estimated unique visitors, and button clicks without exposing personally identifiable customer information across merchant accounts.',
      ],
    },
    refund: {
      title: 'Refund & Cancellation Policy',
      body: [
        'Merchants may cancel upcoming monthly or annual renewals from Subscription & Billing at any time. Access continues through the end of the current paid period.',
        'Merchant data is never deleted upon subscription expiry or cancellation.',
        'Verified duplicate payments processed through Cashfree are eligible for full reconciliation and refund upon support ticket review.',
      ],
    },
  }[type];

  return (
    <div className="mx-auto max-w-[820px] px-5 md:px-8 py-16 space-y-5">
      <p className="text-xs text-[#75817B]">Legal Policy · Last updated December 2026</p>
      <h1 className="font-display text-3xl font-bold text-[#153B35]">{content.title}</h1>
      <div className="space-y-4 text-sm text-[#252B29]/80 leading-relaxed">
        {content.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    </div>
  );
}
