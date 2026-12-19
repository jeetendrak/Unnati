import { useState } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useUnnati } from '../../lib/store';
import { QrCardPreview } from '../../components/QrCardPreview';
import { DAILY_SCAN_SERIES } from '../../data/seedData';
import type { QrTemplate, TemplateStyle } from '../../types/unnati';

export function AdminOverviewPage() {
  const { merchants, shops, users, qrCodes, orders, tickets, cashfreeHealth } = useUnnati();
  const totalScans = qrCodes.reduce((s, q) => s + q.scans, 0);
  const successfulRevenue = orders.filter((o) => o.status === 'successful').reduce((s, o) => s + o.amountInr, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#252B29]">Platform Overview</h1>
        <p className="text-sm text-[#75817B]">
          UNNATI multi-tenant summary · Cashfree: {cashfreeHealth.configured ? cashfreeHealth.environment : 'Awaiting credentials'}
        </p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Merchants', value: String(merchants.length), note: `${merchants.filter((m) => m.status === 'active').length} active` },
          { label: 'Shops & QR Codes', value: `${shops.length} / ${qrCodes.length}`, note: `${totalScans.toLocaleString('en-IN')} recorded scans` },
          { label: 'Verified Revenue (Sample)', value: `₹${successfulRevenue.toLocaleString('en-IN')}`, note: `${orders.filter((o) => o.status === 'failed').length} failed orders` },
          { label: 'Users & Open Tickets', value: `${users.length} / ${tickets.filter((t) => t.status !== 'resolved').length}`, note: 'Role-scoped access active' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-[#252B29]/12 bg-white p-5">
            <p className="text-xs text-[#75817B]">{kpi.label}</p>
            <p className="font-mono text-2xl font-bold text-[#252B29] tabular-nums mt-1.5">{kpi.value}</p>
            <p className="text-[11px] text-[#75817B] mt-1">{kpi.note}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-[#252B29]/12 bg-white p-6">
        <h2 className="font-display text-base font-bold text-[#252B29] mb-4">Platform Scan Volume (Sample)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={DAILY_SCAN_SERIES}>
              <CartesianGrid strokeDasharray="3 3" stroke="#252B2914" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#75817B' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#75817B' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Area type="monotone" dataKey="scans" stroke="#153B35" fill="#153B35" fillOpacity={0.12} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function AdminMerchantsPage() {
  const { merchants, plans, updateMerchant } = useUnnati();
  const [search, setSearch] = useState('');
  const filtered = merchants.filter((m) => !search || m.businessName.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-[#252B29]">Merchants</h1>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search merchants..." className="rounded-lg border border-[#252B29]/20 bg-white px-3 py-2 text-sm" />
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#252B29]/12 bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#252B29]/12 bg-[#F4F2EA] text-xs text-[#75817B]">
              <th className="p-3.5">Business</th>
              <th className="p-3.5">City</th>
              <th className="p-3.5">Plan</th>
              <th className="p-3.5">Status</th>
              <th className="p-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#252B29]/10">
            {filtered.map((m) => (
              <tr key={m.id}>
                <td className="p-3.5">
                  <p className="font-semibold text-[#252B29]">{m.businessName}</p>
                  <p className="text-xs text-[#75817B]">{m.category} · {m.verified ? 'Verified' : 'Unverified'}</p>
                </td>
                <td className="p-3.5 text-xs">{m.city}</td>
                <td className="p-3.5">
                  <select
                    value={m.planId}
                    onChange={(e) => updateMerchant(m.id, { planId: e.target.value })}
                    className="rounded border border-[#252B29]/20 bg-white px-2 py-1 text-xs"
                  >
                    {plans.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </td>
                <td className="p-3.5 text-xs capitalize font-medium">{m.status.replace('_', ' ')}</td>
                <td className="p-3.5 text-right space-x-3 text-xs font-semibold">
                  {!m.verified && (
                    <button type="button" onClick={() => updateMerchant(m.id, { verified: true, status: 'active' })} className="text-[#1D7662] hover:underline cursor-pointer">
                      Verify
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateMerchant(m.id, { status: m.status === 'suspended' ? 'active' : 'suspended' })}
                    className="text-red-700 hover:underline cursor-pointer"
                  >
                    {m.status === 'suspended' ? 'Reactivate' : 'Suspend'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminTemplatesPage() {
  const { templates, saveTemplate, toggleTemplateActive } = useUnnati();
  const [name, setName] = useState('');
  const [style, setStyle] = useState<TemplateStyle>('modern');
  const [cardBg, setCardBg] = useState('#F4F2EA');
  const [accentColor, setAccentColor] = useState('#153B35');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const newTpl: QrTemplate = {
      id: `tpl_${Date.now().toString(36)}`,
      name: name.trim(),
      description: `Custom ${style.replace('_', ' ')} template published from Super Admin.`,
      style,
      supportedPurposes: ['google_review', 'whatsapp', 'smart_qr', 'instagram'],
      industries: ['Cafe', 'Restaurant', 'Salon and spa', 'Boutique and fashion'],
      cardBg,
      fgColor: '#153B35',
      bgColor: '#FFFFFF',
      accentColor,
      textColor: cardBg === '#153B35' ? '#F4F2EA' : '#153B35',
      frameStyle: 'corners',
      dotStyle: 'rounded',
      defaultHeadline: 'Scan & Connect',
      defaultSubtext: 'Powered by UNNATI',
      defaultCta: 'Scan now',
      printFormats: ['A4', '4x6'],
      active: true,
      featured: false,
      isPremium: false,
      popularity: 70,
      createdAt: new Date().toISOString(),
    };
    saveTemplate(newTpl);
    setName('');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#252B29]">Template Library Manager</h1>
      <form onSubmit={handleCreate} className="rounded-xl border border-[#252B29]/12 bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3">
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Template name" className="sm:col-span-2 rounded-lg border border-[#252B29]/20 px-3 py-2 text-sm" />
        <select value={style} onChange={(e) => setStyle(e.target.value as TemplateStyle)} className="rounded-lg border border-[#252B29]/20 px-3 py-2 text-sm bg-white">
          {['minimal', 'modern', 'premium', 'indian_heritage', 'cute', 'bold', 'elegant', 'professional'].map((s) => (
            <option key={s} value={s}>{s.replace('_', ' ')}</option>
          ))}
        </select>
        <div className="flex items-center gap-2">
          <input type="color" value={cardBg} onChange={(e) => setCardBg(e.target.value)} className="h-9 w-12 rounded border border-[#252B29]/20" title="Card background" />
          <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-9 w-12 rounded border border-[#252B29]/20" title="Accent color" />
        </div>
        <button type="submit" className="rounded-lg bg-[#252B29] text-white text-sm font-semibold px-4 py-2 cursor-pointer">Add Template</button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {templates.map((tpl) => (
          <div key={tpl.id} className="rounded-xl border border-[#252B29]/12 bg-white p-3 space-y-3">
            <QrCardPreview
              compact
              payload="https://unnati.app/q/chai-and-clay-hub"
              businessName="Preview"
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
            <div className="flex items-center justify-between text-xs px-1">
              <div>
                <p className="font-bold text-[#252B29]">{tpl.name}</p>
                <p className="text-[#75817B] capitalize">{tpl.active ? 'Published' : 'Archived'}</p>
              </div>
              <button type="button" onClick={() => toggleTemplateActive(tpl.id)} className="font-semibold text-[#1D7662] cursor-pointer">
                {tpl.active ? 'Archive' : 'Publish'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPlansPage() {
  const { plans, updatePlan } = useUnnati();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#252B29]">Subscription Plans & Limits</h1>
        <p className="text-sm text-[#75817B]">Configure commercial pricing and backend enforcement limits centrally.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((p) => (
          <div key={p.id} className="rounded-xl border border-[#252B29]/12 bg-white p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-display font-bold text-lg text-[#252B29]">{p.name}</h2>
              <span className="text-xs font-mono text-[#75817B]">{p.id}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <label>Monthly ₹<input type="number" value={p.monthlyPriceInr} onChange={(e) => updatePlan(p.id, { monthlyPriceInr: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#252B29]/20 px-2 py-1 font-mono" /></label>
              <label>Annual ₹<input type="number" value={p.annualPriceInr} onChange={(e) => updatePlan(p.id, { annualPriceInr: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#252B29]/20 px-2 py-1 font-mono" /></label>
              <label>QR Limit<input type="number" value={p.qrLimit} onChange={(e) => updatePlan(p.id, { qrLimit: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#252B29]/20 px-2 py-1 font-mono" /></label>
              <label>Shop Limit<input type="number" value={p.shopLimit} onChange={(e) => updatePlan(p.id, { shopLimit: Number(e.target.value) })} className="mt-1 w-full rounded border border-[#252B29]/20 px-2 py-1 font-mono" /></label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPaymentsPage() {
  const { orders, cashfreeHealth } = useUnnati();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#252B29]">Payments & Cashfree Reconciliation</h1>
        <p className="text-sm text-[#75817B]">
          Gateway status: {cashfreeHealth.configured ? `Live (${cashfreeHealth.environment})` : 'Awaiting server credentials'} · Webhook HMAC secret: {cashfreeHealth.webhookSecretConfigured ? 'Configured' : 'Missing'}
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#252B29]/12 bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#252B29]/12 bg-[#F4F2EA] text-xs text-[#75817B]">
              <th className="p-3.5">Order ID</th>
              <th className="p-3.5">Merchant</th>
              <th className="p-3.5">Plan</th>
              <th className="p-3.5 text-right">Amount</th>
              <th className="p-3.5">Environment</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#252B29]/10">
            {orders.map((o) => (
              <tr key={o.orderId}>
                <td className="p-3.5 font-mono text-xs">{o.orderId}</td>
                <td className="p-3.5 font-medium">{o.merchantName}</td>
                <td className="p-3.5 text-xs">{o.planName} ({o.billingCycle})</td>
                <td className="p-3.5 text-right font-mono tabular-nums">₹{o.amountInr.toLocaleString('en-IN')}</td>
                <td className="p-3.5 font-mono text-xs">{o.environment}</td>
                <td className="p-3.5 text-xs capitalize font-semibold">{o.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminGenericDirectoryPage({ section }: { section: string }) {
  const { shops, customers, users, qrCodes, campaigns, coupons, loyaltyPrograms, tickets, auditLogs, settings, updateTicketStatus, updateSettings } = useUnnati();

  if (section === 'audit-logs') {
    return (
      <div className="space-y-5">
        <h1 className="font-display text-2xl font-bold text-[#252B29]">Audit Logs</h1>
        <div className="rounded-xl border border-[#252B29]/12 bg-white divide-y divide-[#252B29]/10 text-xs">
          {auditLogs.map((a) => (
            <div key={a.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="font-mono font-semibold text-[#252B29]">{a.action} · {a.target}</p>
                <p className="text-[#75817B]">{a.actorName} ({a.actorRole}) {a.note ? `— ${a.note}` : ''}</p>
              </div>
              <span className={`font-mono uppercase ${a.result === 'blocked' ? 'text-red-700' : 'text-[#1D7662]'}`}>{a.result}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'support') {
    return (
      <div className="space-y-5">
        <h1 className="font-display text-2xl font-bold text-[#252B29]">Support Tickets</h1>
        <div className="rounded-xl border border-[#252B29]/12 bg-white divide-y divide-[#252B29]/10 text-sm">
          {tickets.map((t) => (
            <div key={t.id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-[#252B29]">{t.subject}</p>
                <p className="text-xs text-[#75817B]">{t.merchantName} · {t.message}</p>
              </div>
              <select value={t.status} onChange={(e) => updateTicketStatus(t.id, e.target.value as 'open' | 'in_progress' | 'resolved')} className="rounded border border-[#252B29]/20 px-2 py-1 text-xs bg-white">
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'settings' || section === 'content') {
    return (
      <div className="space-y-5 max-w-3xl">
        <h1 className="font-display text-2xl font-bold text-[#252B29]">{section === 'content' ? 'Public Content Management' : 'System Settings'}</h1>
        <div className="rounded-xl border border-[#252B29]/12 bg-white p-6 space-y-4 text-sm">
          <label className="block">
            <span className="text-xs font-semibold">Homepage Hero Headline</span>
            <input value={settings.heroHeadline} onChange={(e) => updateSettings({ heroHeadline: e.target.value })} className="mt-1 w-full rounded-lg border border-[#252B29]/20 px-3 py-2" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Homepage Subheadline</span>
            <textarea rows={2} value={settings.heroSubheadline} onChange={(e) => updateSettings({ heroSubheadline: e.target.value })} className="mt-1 w-full rounded-lg border border-[#252B29]/20 px-3 py-2" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Support Email</span>
            <input value={settings.supportEmail} onChange={(e) => updateSettings({ supportEmail: e.target.value })} className="mt-1 w-full rounded-lg border border-[#252B29]/20 px-3 py-2" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold">Support Phone</span>
            <input value={settings.supportPhone} onChange={(e) => updateSettings({ supportPhone: e.target.value })} className="mt-1 w-full rounded-lg border border-[#252B29]/20 px-3 py-2" />
          </label>
        </div>
      </div>
    );
  }

  const rows: { title: string; subtitle: string; meta: string }[] =
    section === 'shops'
      ? shops.map((s) => ({ title: s.name, subtitle: `${s.address} · ${s.city}`, meta: s.status }))
      : section === 'customers'
        ? customers.map((c) => ({ title: c.name, subtitle: c.phone, meta: c.consentStatus }))
        : section === 'users'
          ? users.map((u) => ({ title: u.displayName, subtitle: u.email, meta: u.role }))
          : section === 'qr-codes'
            ? qrCodes.map((q) => ({ title: q.name, subtitle: `/q/${q.slug}`, meta: `${q.scans} scans · ${q.status}` }))
            : section === 'campaigns'
              ? campaigns.map((c) => ({ title: c.name, subtitle: c.description, meta: c.status }))
              : section === 'offers'
                ? coupons.map((c) => ({ title: `${c.code} — ${c.title}`, subtitle: `Min ₹${c.minOrderValue}`, meta: `${c.redemptionCount}/${c.totalLimit}` }))
                : loyaltyPrograms.map((p) => ({ title: p.name, subtitle: p.rewardDescription, meta: `${p.requiredStamps} stamps` }));

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold text-[#252B29] capitalize">{section.replace('-', ' ')}</h1>
      <div className="rounded-xl border border-[#252B29]/12 bg-white divide-y divide-[#252B29]/10">
        {rows.map((r, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-[#252B29]">{r.title}</p>
              <p className="text-xs text-[#75817B]">{r.subtitle}</p>
            </div>
            <span className="font-mono text-xs text-[#75817B] capitalize">{r.meta}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
