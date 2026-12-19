import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Link } from '../../lib/router';
import { useUnnati } from '../../lib/store';
import { BUSINESS_CATEGORIES, DAILY_SCAN_SERIES, QR_PURPOSE_META } from '../../data/seedData';
import { buildInstagramUrl, extractInstagramHandle } from '../../lib/qrUtils';
import type { BusinessCategory } from '../../types/unnati';

export function MerchantOverviewPage() {
  const { activeMerchant, qrCodes, leads, coupons, loyaltyMembers, redemptions } = useUnnati();
  const [range, setRange] = useState<'today' | '7d' | '30d' | '90d'>('7d');

  const myQrs = qrCodes.filter((q) => q.merchantId === activeMerchant?.id);
  const myLeads = leads.filter((l) => l.merchantId === activeMerchant?.id);
  const myCoupons = coupons.filter((c) => c.merchantId === activeMerchant?.id);
  const myLoyalty = loyaltyMembers.filter((m) => m.merchantId === activeMerchant?.id);
  const myRedemptions = redemptions.filter((r) => r.merchantId === activeMerchant?.id);

  const totalScans = myQrs.reduce((s, q) => s + q.scans, 0);
  const totalUnique = myQrs.reduce((s, q) => s + q.uniqueVisitors, 0);
  const totalClicks = myQrs.reduce((s, q) => s + q.clicks, 0);
  const reviewClicks = myQrs.filter((q) => q.purpose === 'google_review').reduce((s, q) => s + q.clicks, 0);
  const whatsappClicks = myQrs.filter((q) => q.purpose === 'whatsapp').reduce((s, q) => s + q.clicks, 0);
  const totalClaims = myCoupons.reduce((s, c) => s + c.claimCount, 0);

  const factor = range === 'today' ? 0.16 : range === '30d' ? 3.8 : range === '90d' ? 10.2 : 1;
  const chartSeries = DAILY_SCAN_SERIES.map((d) => ({
    ...d,
    scans: Math.round(d.scans * factor),
    clicks: Math.round(d.clicks * factor),
  }));

  const byTypeMap = new Map<string, number>();
  myQrs.forEach((q) => {
    const label = QR_PURPOSE_META[q.purpose].shortLabel;
    byTypeMap.set(label, (byTypeMap.get(label) || 0) + q.scans);
  });
  const byTypeData = Array.from(byTypeMap.entries()).map(([name, scans]) => ({ name, scans }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">
            {activeMerchant?.businessName}
          </h1>
          <p className="text-sm text-[#75817B]">
            Sample preview analytics · Scans, clicks, and verified outcomes separated clearly.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-white border border-[#153B35]/12 p-1 self-start">
          {([
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: '90d', label: '90 Days' },
          ] as const).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                range === r.id ? 'bg-[#153B35] text-white' : 'text-[#75817B]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total QR Scans', value: totalScans.toLocaleString('en-IN'), note: `${myQrs.filter((q) => q.status === 'active').length} active of ${myQrs.length} QRs` },
          { label: 'Est. Unique Visitors', value: totalUnique.toLocaleString('en-IN'), note: 'Session-deduplicated estimate' },
          { label: 'Button Click-Throughs', value: totalClicks.toLocaleString('en-IN'), note: `${reviewClicks} review · ${whatsappClicks} WhatsApp clicks` },
          { label: 'Verified Outcomes', value: String(myLeads.length + myRedemptions.length), note: `${myLeads.length} leads · ${myRedemptions.length} redeemed · ${totalClaims} claims` },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#153B35]/12 bg-white p-5">
            <p className="text-xs text-[#75817B]">{kpi.label}</p>
            <p className="font-mono text-2xl font-bold text-[#153B35] tabular-nums mt-1.5">{kpi.value}</p>
            <p className="text-[11px] text-[#75817B] mt-1">{kpi.note}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-xl border border-[#153B35]/12 bg-white p-5">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-base font-bold text-[#153B35]">Scans vs Button Clicks</h2>
            <span className="text-xs text-[#75817B]">External clicks do not confirm reviews submitted</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#153B3514" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #153B3522', fontSize: 12 }} />
                <Area type="monotone" dataKey="scans" name="QR Scans" stroke="#153B35" fill="#153B35" fillOpacity={0.1} strokeWidth={2} />
                <Area type="monotone" dataKey="clicks" name="Clicks" stroke="#1D7662" fill="#1D7662" fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#153B35]/12 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#153B35] mb-4">Scans by QR Type</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byTypeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#153B3514" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #153B3522', fontSize: 12 }} />
                <Bar dataKey="scans" name="Scans" fill="#1D7662" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Actions & Loyalty Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#153B35]/12 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-[#153B35]">Recent Leads</h2>
            <Link to="/merchant/leads" className="text-xs font-semibold text-[#1D7662]">View all →</Link>
          </div>
          <div className="divide-y divide-[#153B35]/10">
            {myLeads.slice(0, 3).map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#153B35] truncate">{l.name}</p>
                  <p className="text-xs text-[#75817B] truncate">{l.enquiry || l.qrName}</p>
                </div>
                <span className="text-xs text-[#75817B] capitalize whitespace-nowrap">{l.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#153B35]/12 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-[#153B35]">Active Loyalty Members</h2>
            <Link to="/merchant/loyalty" className="text-xs font-semibold text-[#1D7662]">Award stamps →</Link>
          </div>
          <div className="divide-y divide-[#153B35]/10">
            {myLoyalty.slice(0, 3).map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between text-sm">
                <span className="font-medium text-[#153B35]">{m.customerName}</span>
                <span className="font-mono text-xs text-[#1D7662] tabular-nums">{m.stamps} stamps · {m.rewardsEarned - m.rewardsRedeemed} rewards ready</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MyBusinessPage() {
  const { activeMerchant, updateMerchant } = useUnnati();
  const [form, setForm] = useState({
    businessName: activeMerchant?.businessName || '',
    category: (activeMerchant?.category || 'Cafe') as BusinessCategory,
    tagline: activeMerchant?.tagline || '',
    description: activeMerchant?.description || '',
    phone: activeMerchant?.phone || '',
    whatsapp: activeMerchant?.whatsapp || '',
    email: activeMerchant?.email || '',
    website: activeMerchant?.website || '',
    instagram: activeMerchant?.instagram || '',
    googleReviewUrl: activeMerchant?.googleReviewUrl || '',
    googleMapsUrl: activeMerchant?.googleMapsUrl || '',
    upiId: activeMerchant?.upiId || '',
    address: activeMerchant?.address || '',
    primaryColor: activeMerchant?.primaryColor || '#153B35',
    secondaryColor: activeMerchant?.secondaryColor || '#E4BD70',
  });

  if (!activeMerchant) return null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">My Business & Branding Studio</h1>
        <p className="text-sm text-[#75817B]">Your saved branding profile powers every QR landing page and print template.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateMerchant(activeMerchant.id, form);
        }}
        className="rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Business Name</label>
            <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as BusinessCategory })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
              {BUSINESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Tagline</label>
          <input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Business Description</label>
          <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">WhatsApp Number</label>
            <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Google Review URL</label>
            <input value={form.googleReviewUrl} onChange={(e) => setForm({ ...form, googleReviewUrl: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Instagram Username or Profile URL</label>
            <input
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              onBlur={(e) => setForm({ ...form, instagram: extractInstagramHandle(e.target.value) })}
              placeholder="yourbusiness"
              className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm"
            />
            {form.instagram && (
              <p className="text-[11px] text-[#1D7662] mt-1 font-mono break-all">
                {buildInstagramUrl(form.instagram)}
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">UPI ID (for payment QRs)</label>
            <input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Website</label>
            <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex items-center gap-6">
          <label className="text-xs font-semibold">
            Primary Color
            <input type="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} className="block mt-1 h-9 w-20 rounded border border-[#153B35]/20" />
          </label>
          <label className="text-xs font-semibold">
            Secondary Color
            <input type="color" value={form.secondaryColor} onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })} className="block mt-1 h-9 w-20 rounded border border-[#153B35]/20" />
          </label>
        </div>
        <button type="submit" className="rounded-lg bg-[#153B35] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
          Save Branding Profile
        </button>
      </form>
    </div>
  );
}

export function ShopsPage() {
  const { activeMerchant, activePlan, shops, addShop, updateShop } = useUnnati();
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  const myShops = shops.filter((s) => s.merchantId === activeMerchant?.id && s.status !== 'archived');

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">Shops & Locations</h1>
          <p className="text-sm text-[#75817B]">
            {myShops.length} of {activePlan?.shopLimit || 1} locations used on {activePlan?.name || 'current'} plan.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!activeMerchant || !name.trim()) return;
          const res = addShop({
            merchantId: activeMerchant.id,
            name: name.trim(),
            city: city.trim() || activeMerchant.city,
            address: address.trim(),
            phone: phone.trim() || activeMerchant.phone,
            status: 'active',
          });
          if (res.ok) {
            setName('');
            setCity('');
            setAddress('');
            setPhone('');
          }
        }}
        className="rounded-xl border border-[#153B35]/12 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3"
      >
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Branch name" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street address" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Contact phone" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#153B35] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
          <Plus className="h-4 w-4" /> Add Shop
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {myShops.map((shop) => (
          <div key={shop.id} className="rounded-xl border border-[#153B35]/12 bg-white p-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-[#153B35]">{shop.name}</h3>
              <p className="text-xs text-[#75817B] mt-1">{shop.address} · {shop.city}</p>
              <p className="text-xs text-[#75817B] mt-0.5 font-mono">{shop.phone}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="text-xs font-medium capitalize text-[#1D7662]">{shop.status}</span>
              <button
                type="button"
                onClick={() => updateShop(shop.id, { status: shop.status === 'active' ? 'inactive' : 'active' })}
                className="text-xs font-semibold text-[#153B35] hover:underline cursor-pointer"
              >
                {shop.status === 'active' ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
