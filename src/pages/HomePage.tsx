import { useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Link } from '../lib/router';
import { useUnnati } from '../lib/store';
import { QrCardPreview } from '../components/QrCardPreview';
import { buildQrPayload } from '../lib/qrUtils';
import { DAILY_SCAN_SERIES, QR_PURPOSE_META } from '../data/seedData';
import type { QrPurpose } from '../types/unnati';

const HERO_IMAGE = '/src/assets/images/hero_unnati_cafe_1797683402766.jpg';
const SALON_IMAGE = '/src/assets/images/industry_salon_boutique_1797683404110.jpg';
const BISTRO_IMAGE = '/src/assets/images/industry_restaurant_dining_1797683404212.jpg';
const RETAIL_IMAGE = '/src/assets/images/industry_retail_boutique_1797683404079.jpg';

const DEMO_PURPOSES: QrPurpose[] = ['smart_qr', 'google_review', 'whatsapp', 'coupon', 'loyalty'];

const SAMPLE_TESTIMONIALS = [
  {
    quote: 'Tabletop review stands removed the awkwardness of asking customers to search for our cafe name on Maps. Our weekly clicks tripled within a month.',
    name: 'Aarav Kulkarni',
    role: 'Founder, Chai & Clay Roasters · Sample Story',
    location: 'Indiranagar, Bengaluru',
  },
  {
    quote: 'Putting WhatsApp reorder QR stickers on every takeaway bag moved regular buyers from commission apps straight to direct chat.',
    name: 'Ananya Verma',
    role: 'Director, Kaya Studio Salon · Sample Story',
    location: 'Bandra West, Mumbai',
  },
  {
    quote: 'Staff validate loyalty stamps directly behind the counter with a one-stamp daily cap. Zero paper cards lost, zero abuse.',
    name: 'Rohan Deshmukh',
    role: 'Operations Lead, Vastra Loom · Sample Story',
    location: 'Koregaon Park, Pune',
  },
];

const FAQS = [
  {
    q: 'Do customers need to install an app or create an account to scan?',
    a: 'No. Standard camera scanning opens a fast mobile web page instantly. Simple actions like Google Reviews, WhatsApp, Instagram, Maps, or menus require zero login. Identity is requested only when enrolling in loyalty rewards or claiming member perks.',
  },
  {
    q: 'Can I change where a QR code points after printing standees?',
    a: 'Yes. Dynamic UNNATI QR codes route through /q/{slug}. You can update links, review URLs, offers, or WhatsApp pre-filled messages from your dashboard without reprinting artwork.',
  },
  {
    q: 'Does UNNATI fabricate or incentivize positive Google reviews?',
    a: 'Never. UNNATI links directly to your official Google review URL with neutral, compliant messaging and records click-throughs separately from submitted reviews.',
  },
  {
    q: 'How are subscription payments handled?',
    a: 'Billing integrates with Cashfree Payment Gateway using server-side order creation and raw-body HMAC-SHA256 webhook verification. Subscriptions activate only after verified server confirmation.',
  },
];

export function HomePage() {
  const { qrCodes, templates, plans, settings } = useUnnati();
  const [activePurpose, setActivePurpose] = useState<QrPurpose>('smart_qr');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [annualBilling, setAnnualBilling] = useState(false);

  const activeQr =
    qrCodes.find((q) => q.purpose === activePurpose) || qrCodes[0];

  const featuredTemplates = templates.filter((t) => t.featured).slice(0, 4);

  return (
    <div>
      {/* 1. Editorial Hero */}
      <section className="mx-auto max-w-[1240px] px-5 md:px-8 pt-10 pb-16 md:pt-14 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#1D7662] mb-4 tracking-wide">
              <span className="font-devanagari font-semibold">उन्नति</span>
              <span className="mx-2 text-[#75817B]">·</span>
              Har Business Ki Unnati
              <span className="mx-2 text-[#75817B]">·</span>
              Scan. Connect. Grow.
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4.5vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-[#153B35] text-balance">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 text-[16px] md:text-[17px] leading-[1.65] text-[#252B29]/80 max-w-xl">
              {settings.heroSubheadline}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-lg bg-[#153B35] px-6 py-3 text-sm font-semibold text-[#F4F2EA] transition-colors hover:bg-[#1D7662] whitespace-nowrap"
              >
                Start Growing
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 bg-white px-6 py-3 text-sm font-semibold text-[#153B35] transition-colors hover:border-[#153B35]/50 whitespace-nowrap"
              >
                Explore Features
              </Link>
            </div>
            <div className="mt-8 pt-6 border-t border-[#153B35]/10 grid grid-cols-3 gap-6 text-left">
              <div>
                <p className="font-mono text-xl font-semibold text-[#153B35] tabular-nums">11</p>
                <p className="text-xs text-[#75817B] mt-0.5">QR experiences</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-[#153B35] tabular-nums">{templates.filter((t) => t.active).length}</p>
                <p className="text-xs text-[#75817B] mt-0.5">Print-ready templates</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-[#153B35] tabular-nums">Zero</p>
                <p className="text-xs text-[#75817B] mt-0.5">App installs for guests</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-[#153B35] min-h-[340px] lg:min-h-[460px]">
            <img
              src={HERO_IMAGE}
              alt="Modern Indian artisan cafe counter with an acrylic QR standee"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E2925]/75 via-[#0E2925]/15 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 text-[#F4F2EA]">
              <p className="text-xs font-medium text-[#E4BD70]">Indiranagar Roastery · Sample Setup</p>
              <p className="mt-1 font-display text-lg font-semibold leading-snug">
                Every table, parcel, and billing desk becomes a measurable growth channel.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Live QR Experience Demonstration */}
      <section className="bg-white border-y border-[#153B35]/10 py-16 md:py-24">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#1D7662] mb-2">Interactive QR Preview</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#153B35] text-balance">
              One dynamic link. Every customer action you need.
            </h2>
            <p className="mt-3 text-[#75817B] leading-relaxed">
              Switch between live sample QR experiences below. Every QR rendered here is genuinely scannable and routes to a mobile-first page without reprinting artwork.
            </p>
          </div>

          {/* Interactive segmented filter control */}
          <div className="mt-8 inline-flex flex-wrap gap-1.5 rounded-lg bg-[#F4F2EA] p-1.5 border border-[#153B35]/10">
            {DEMO_PURPOSES.map((p) => {
              const active = activePurpose === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setActivePurpose(p)}
                  className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#153B35] text-[#F4F2EA]'
                      : 'text-[#252B29]/75 hover:text-[#153B35] hover:bg-white/70'
                  }`}
                >
                  {QR_PURPOSE_META[p].shortLabel}
                </button>
              );
            })}
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              {activeQr && (
                <QrCardPreview
                  payload={buildQrPayload(activeQr)}
                  businessName="Chai & Clay Roasters"
                  appearance={activeQr.appearance}
                />
              )}
            </div>
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="text-xs text-[#75817B]">
                  {QR_PURPOSE_META[activePurpose].label} · /q/{activeQr?.slug}
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-[#153B35]">
                  {activeQr?.name}
                </h3>
                <p className="mt-2 text-[#252B29]/80 leading-relaxed">
                  {QR_PURPOSE_META[activePurpose].description} Track scans, button clicks, and conversions honestly inside your merchant analytics without inflating external clicks into claimed outcomes.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-5 border-y border-[#153B35]/10">
                <div>
                  <p className="text-xs text-[#75817B]">Recorded scans</p>
                  <p className="font-mono text-2xl font-semibold text-[#153B35] tabular-nums mt-1">
                    {activeQr?.scans.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#75817B]">Estimated unique visitors</p>
                  <p className="font-mono text-2xl font-semibold text-[#153B35] tabular-nums mt-1">
                    {activeQr?.uniqueVisitors.toLocaleString('en-IN')}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#75817B]">Action button clicks</p>
                  <p className="font-mono text-2xl font-semibold text-[#1D7662] tabular-nums mt-1">
                    {activeQr?.clicks.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to={`/q/${activeQr?.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1D7662] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#153B35] transition-colors whitespace-nowrap"
                >
                  Open Live Customer Page
                  <ExternalLink className="h-4 w-4" />
                </Link>
                <Link
                  to="/merchant/qr-studio"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#153B35]/20 px-5 py-2.5 text-sm font-semibold text-[#153B35] hover:bg-[#F4F2EA] transition-colors whitespace-nowrap"
                >
                  Customize in QR Studio
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Asymmetric Capabilities Bento */}
      <section className="mx-auto max-w-[1240px] px-5 md:px-8 py-16 md:py-24">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium text-[#1D7662] mb-2">Built for Outcomes</p>
          <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#153B35] text-balance">
            Turn everyday footfall into measurable repeat business.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 rounded-xl border border-[#153B35]/12 bg-white p-7 md:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#75817B]">01. Google Reviews & Trust</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-[#153B35]">
                Compliant review growth without awkward requests.
              </h3>
              <p className="mt-3 text-[#252B29]/75 leading-relaxed max-w-lg">
                Place minimal arch standees on tables and checkout desks. Direct guests straight to your official Google Review form with neutral messaging and accurate click-through reporting.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-[#153B35]/10 flex items-center justify-between text-sm">
              <span className="text-[#75817B]">Never incentivizes positive-only reviews</span>
              <Link to="/features" className="font-semibold text-[#1D7662] hover:text-[#153B35]">Learn more →</Link>
            </div>
          </div>

          <div className="md:col-span-5 rounded-xl bg-[#153B35] text-[#F4F2EA] p-7 md:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs text-[#E4BD70]">02. WhatsApp & Social</p>
              <h3 className="mt-2 font-display text-2xl font-bold leading-snug">
                Direct chats and repeat orders on your own number.
              </h3>
              <p className="mt-3 text-[#F4F2EA]/75 leading-relaxed">
                Pre-filled enquiry, appointment, and reorder messages open straight in WhatsApp alongside Instagram and Facebook profile hubs.
              </p>
            </div>
            <p className="mt-6 pt-5 border-t border-white/15 text-xs text-[#F4F2EA]/65">
              Zero commission on direct customer reorders
            </p>
          </div>

          <div className="md:col-span-4 rounded-xl border border-[#153B35]/12 bg-white p-7">
            <p className="text-xs text-[#75817B]">03. Lead Capture</p>
            <h3 className="mt-2 font-display text-xl font-bold text-[#153B35]">Consent-first enquiry forms</h3>
            <p className="mt-2.5 text-sm text-[#252B29]/75 leading-relaxed">
              Capture name, mobile number, and enquiries with explicit timestamped consent, spam protection, staff assignment, and CSV export.
            </p>
          </div>

          <div className="md:col-span-4 rounded-xl border border-[#153B35]/12 bg-white p-7">
            <p className="text-xs text-[#75817B]">04. Offers & Coupons</p>
            <h3 className="mt-2 font-display text-xl font-bold text-[#153B35]">Validated discount engine</h3>
            <p className="mt-2.5 text-sm text-[#252B29]/75 leading-relaxed">
              Configure percentage, fixed, BOGO, or free-gift coupons with expiry dates, minimum orders, total caps, and single-use redemption logs.
            </p>
          </div>

          <div className="md:col-span-4 rounded-xl border border-[#153B35]/12 bg-white p-7">
            <p className="text-xs text-[#75817B]">05. Loyalty Programmes</p>
            <h3 className="mt-2 font-display text-xl font-bold text-[#153B35]">Fraud-resistant stamp cards</h3>
            <p className="mt-2.5 text-sm text-[#252B29]/75 leading-relaxed">
              Staff validate every qualifying visit stamp with daily caps and complete redemption history — never giving unlimited self-stamps.
            </p>
          </div>
        </div>
      </section>

      {/* 4. Industries with Generated Editorial Photography */}
      <section className="bg-white border-y border-[#153B35]/10 py-16 md:py-24">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#1D7662] mb-2">Industries Served</p>
              <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#153B35]">
                Designed around how Indian businesses actually run.
              </h2>
            </div>
            <Link to="/industries" className="text-sm font-semibold text-[#153B35] hover:text-[#1D7662] whitespace-nowrap">
              View all 17 categories →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'Cafes & Restaurants',
                copy: 'Tabletop review standees, digital menus, takeaway reorder stickers, and Brew Club stamp cards.',
                img: BISTRO_IMAGE,
                alt: 'Sunlit modern Indian bistro table setting',
              },
              {
                title: 'Salons, Spas & Clinics',
                copy: 'Serene counter QR hubs for appointment WhatsApp chats, guest Wi-Fi, and Instagram lookbooks.',
                img: SALON_IMAGE,
                alt: 'Contemporary Indian boutique salon with travertine walls and brass mirrors',
              },
              {
                title: 'Boutiques & Retail Stores',
                copy: 'Checkout UPI & loyalty desks, parcel thank-you inserts, and festival coupon campaigns.',
                img: RETAIL_IMAGE,
                alt: 'Modern Indian fashion and textile boutique checkout counter',
              },
            ].map((item) => (
              <div key={item.title} className="group flex flex-col">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#EAE6D9]">
                  <img
                    src={item.img}
                    alt={item.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-[#153B35]">{item.title}</h3>
                <p className="mt-1.5 text-sm text-[#75817B] leading-relaxed">{item.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Original QR Design Templates Showcase */}
      <section className="mx-auto max-w-[1240px] px-5 md:px-8 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium text-[#1D7662] mb-2">Template Library</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#153B35]">
              Print-ready standees & parcel cards in minutes.
            </h2>
          </div>
          <Link to="/templates" className="text-sm font-semibold text-[#153B35] hover:text-[#1D7662] whitespace-nowrap">
            Browse all {templates.length} templates →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredTemplates.map((tpl) => (
            <div key={tpl.id} className="flex flex-col">
              <QrCardPreview
                compact
                payload="https://unnati.app/q/chai-and-clay-hub"
                businessName="Your Brand"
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
                <span className="text-xs text-[#75817B] capitalize">{tpl.style.replace('_', ' ')}</span>
              </div>
              <p className="text-xs text-[#75817B] mt-0.5">{tpl.printFormats.join(' · ')}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Transparent Analytics Preview */}
      <section className="bg-white border-y border-[#153B35]/10 py-16 md:py-24">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-[#1D7662] mb-2">Analytics Preview · Sample Data</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#153B35] text-balance">
              Measure scans, clicks, and real outcomes honestly.
            </h2>
            <p className="mt-3 text-sm text-[#252B29]/75 leading-relaxed">
              Every chart separates raw camera scans from unique estimated visitors, outbound button clicks (WhatsApp, Google Review, Maps), and verified in-store outcomes like redeemed coupons and stamped visits.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-[#252B29]">
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#1D7662] shrink-0 mt-0.5" />
                Filter across Today, 7 days, 30 days, 90 days, or custom ranges
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#1D7662] shrink-0 mt-0.5" />
                Compare engagement across multiple shops & campaigns
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="h-4 w-4 text-[#1D7662] shrink-0 mt-0.5" />
                Privacy-conscious tracking without storing phone numbers in URLs
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#153B35]/12 bg-[#F4F2EA]/50 p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="font-display text-sm font-bold text-[#153B35]">7-Day Engagement Activity</p>
              <span className="text-xs text-[#75817B]">Scans vs Button Clicks</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DAILY_SCAN_SERIES}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#153B3514" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#75817B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#75817B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid rgba(21,59,53,0.14)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="scans" name="QR Scans" stroke="#153B35" fill="#153B35" fillOpacity={0.12} strokeWidth={2} />
                  <Area type="monotone" dataKey="clicks" name="Action Clicks" stroke="#1D7662" fill="#1D7662" fillOpacity={0.14} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Pricing */}
      <section className="mx-auto max-w-[1240px] px-5 md:px-8 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-medium text-[#1D7662] mb-2">Pricing</p>
            <h2 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#153B35]">
              Simple plans managed from your dashboard.
            </h2>
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg bg-white border border-[#153B35]/12 p-1 self-start">
            <button
              type="button"
              onClick={() => setAnnualBilling(false)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${!annualBilling ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnualBilling(true)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${annualBilling ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`}
            >
              Annual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.filter((p) => p.active).map((plan) => {
            const price = annualBilling ? plan.annualPriceInr : plan.monthlyPriceInr;
            return (
              <div
                key={plan.id}
                className={`rounded-xl border p-6 flex flex-col justify-between ${
                  plan.featured
                    ? 'bg-[#153B35] text-[#F4F2EA] border-[#153B35]'
                    : 'bg-white text-[#252B29] border-[#153B35]/12'
                }`}
              >
                <div>
                  <p className={`text-xs font-medium ${plan.featured ? 'text-[#E4BD70]' : 'text-[#1D7662]'}`}>
                    {plan.audience}
                  </p>
                  <h3 className="mt-1.5 font-display text-xl font-bold">{plan.name}</h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="font-mono text-3xl font-bold tabular-nums">
                      ₹{price.toLocaleString('en-IN')}
                    </span>
                    <span className={`text-xs ${plan.featured ? 'text-[#F4F2EA]/70' : 'text-[#75817B]'}`}>
                      /{annualBilling ? 'year' : 'month'}
                    </span>
                  </div>
                  <p className={`mt-2 text-xs leading-relaxed ${plan.featured ? 'text-[#F4F2EA]/75' : 'text-[#75817B]'}`}>
                    {plan.description}
                  </p>

                  <div className={`mt-5 pt-5 border-t space-y-2 text-xs ${plan.featured ? 'border-white/15' : 'border-[#153B35]/10'}`}>
                    <div className="flex justify-between">
                      <span>Dynamic QR codes</span>
                      <span className="font-mono font-semibold tabular-nums">{plan.qrLimit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shop locations</span>
                      <span className="font-mono font-semibold tabular-nums">{plan.shopLimit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Staff seats</span>
                      <span className="font-mono font-semibold tabular-nums">{plan.staffLimit}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Loyalty & coupons</span>
                      <span className="font-medium">{plan.loyaltyEnabled ? 'Included' : 'Coupons only'}</span>
                    </div>
                  </div>
                </div>

                <Link
                  to="/register"
                  className={`mt-6 block text-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                    plan.featured
                      ? 'bg-[#E4BD70] text-[#153B35] hover:bg-white'
                      : 'bg-[#153B35] text-white hover:bg-[#1D7662]'
                  }`}
                >
                  {plan.trialDays > 0 ? `Start ${plan.trialDays}-Day Trial` : 'Get Started Free'}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Sample Testimonials */}
      <section className="bg-white border-y border-[#153B35]/10 py-16 md:py-20">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8">
          <div className="mb-10">
            <p className="text-xs font-medium text-[#1D7662] mb-2">Sample Stories</p>
            <h2 className="font-display text-3xl font-bold text-[#153B35]">
              How local teams put UNNATI to work.
            </h2>
            <p className="mt-1 text-xs text-[#75817B]">
              Illustrative sample scenarios displayed for preview purposes until verified customer stories are published.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <blockquote key={t.name} className="border-t border-[#153B35]/15 pt-5 flex flex-col justify-between">
                <p className="text-sm leading-relaxed text-[#252B29]/85">“{t.quote}”</p>
                <footer className="mt-5">
                  <p className="font-display text-sm font-bold text-[#153B35]">{t.name}</p>
                  <p className="text-xs text-[#75817B]">{t.role}</p>
                  <p className="text-xs text-[#75817B]">{t.location}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="mx-auto max-w-[820px] px-5 md:px-8 py-16 md:py-24">
        <h2 className="font-display text-3xl font-bold text-[#153B35] text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-[#153B35]/12 border-y border-[#153B35]/12">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="font-display text-base font-semibold text-[#153B35]">{item.q}</span>
                  <ChevronDown className={`h-4 w-4 text-[#75817B] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm leading-relaxed text-[#252B29]/75">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
