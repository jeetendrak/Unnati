import { useState } from 'react';
import { Copy, Download, ExternalLink, LayoutGrid, List, Pause, Play, Printer, Search, Trash2 } from 'lucide-react';
import { Link } from '../../lib/router';
import { useUnnati } from '../../lib/store';
import { QrCardPreview } from '../../components/QrCardPreview';
import { buildQrPayload, downloadCsv, exportQrStandeePdf } from '../../lib/qrUtils';
import { QR_PURPOSE_META } from '../../data/seedData';
import type { Lead, QrCode } from '../../types/unnati';

export function MyQrCodesPage() {
  const { activeMerchant, qrCodes, shops, updateQrCode, deleteQrCode, duplicateQrCode, notify } = useUnnati();
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'draft'>('all');
  const [confirmDelete, setConfirmDelete] = useState<QrCode | null>(null);

  const myQrs = qrCodes.filter((q) => {
    if (q.merchantId !== activeMerchant?.id || q.status === 'archived') return false;
    if (statusFilter !== 'all' && q.status !== statusFilter) return false;
    if (search && !q.name.toLowerCase().includes(search.toLowerCase()) && !q.slug.includes(search.toLowerCase())) return false;
    return true;
  });

  const shopName = (id: string) => shops.find((s) => s.id === id)?.name || 'Main Shop';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">My QR Codes</h1>
          <p className="text-sm text-[#75817B]">Dynamic QR experiences — preview, pause, duplicate, export, or delete anytime.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#153B35]/15 bg-white p-0.5">
            <button type="button" onClick={() => setView('table')} className={`p-1.5 rounded cursor-pointer ${view === 'table' ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`} aria-label="Table view"><List className="h-4 w-4" /></button>
            <button type="button" onClick={() => setView('cards')} className={`p-1.5 rounded cursor-pointer ${view === 'cards' ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`} aria-label="Card view"><LayoutGrid className="h-4 w-4" /></button>
          </div>
          <Link to="/merchant/qr-studio" className="rounded-lg bg-[#153B35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D7662] whitespace-nowrap">
            + New QR
          </Link>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-[#75817B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or slug..." className="w-full rounded-lg border border-[#153B35]/15 bg-white pl-9 pr-3 py-2 text-sm" />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {(['all', 'active', 'paused', 'draft'] as const).map((st) => (
            <button key={st} type="button" onClick={() => setStatusFilter(st)} className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize cursor-pointer ${statusFilter === st ? 'bg-[#153B35] text-white' : 'bg-white border border-[#153B35]/12 text-[#75817B]'}`}>
              {st}
            </button>
          ))}
        </div>
      </div>

      {myQrs.length === 0 ? (
        <div className="rounded-xl border border-[#153B35]/12 bg-white p-10 text-center space-y-3">
          <p className="font-display text-base font-bold text-[#153B35]">No QR codes found</p>
          <p className="text-sm text-[#75817B]">Create a new dynamic QR code in QR Studio or clear your current filters.</p>
          <Link to="/merchant/qr-studio" className="inline-flex rounded-lg bg-[#153B35] px-4 py-2 text-xs font-semibold text-white">
            Create Your First QR
          </Link>
        </div>
      ) : view === 'table' ? (
        <div className="overflow-x-auto rounded-xl border border-[#153B35]/12 bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#153B35]/12 bg-[#F4F2EA]/60 text-xs text-[#75817B]">
                <th className="p-3.5 font-semibold">QR Name</th>
                <th className="p-3.5 font-semibold">Type</th>
                <th className="p-3.5 font-semibold">Shop</th>
                <th className="p-3.5 font-semibold text-right">Scans</th>
                <th className="p-3.5 font-semibold text-right">Clicks</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#153B35]/10">
              {myQrs.map((qr) => (
                <tr key={qr.id} className="hover:bg-[#F4F2EA]/40">
                  <td className="p-3.5">
                    <p className="font-semibold text-[#153B35]">{qr.name}</p>
                    <p className="font-mono text-[11px] text-[#75817B]">/q/{qr.slug}</p>
                  </td>
                  <td className="p-3.5 text-xs text-[#252B29]">{QR_PURPOSE_META[qr.purpose].shortLabel}</td>
                  <td className="p-3.5 text-xs text-[#75817B]">{shopName(qr.shopId)}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{qr.scans.toLocaleString('en-IN')}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-[#1D7662]">{qr.clicks.toLocaleString('en-IN')}</td>
                  <td className="p-3.5 text-xs capitalize font-medium text-[#153B35]">{qr.status}</td>
                  <td className="p-3.5">
                    <div className="flex items-center justify-end gap-2.5">
                      <Link to={`/q/${qr.slug}?from=qrs`} title="Open live page" className="text-[#1D7662] hover:text-[#153B35]"><ExternalLink className="h-4 w-4" /></Link>
                      <button type="button" title={qr.status === 'active' ? 'Pause' : 'Resume'} onClick={() => updateQrCode(qr.id, { status: qr.status === 'active' ? 'paused' : 'active' })} className="text-[#75817B] hover:text-[#153B35] cursor-pointer">
                        {qr.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      </button>
                      <button type="button" title="Duplicate" onClick={() => duplicateQrCode(qr.id)} className="text-[#75817B] hover:text-[#153B35] cursor-pointer"><Copy className="h-4 w-4" /></button>
                      <button type="button" title="Export 4x6 PDF" onClick={async () => { await exportQrStandeePdf(qr, activeMerchant?.businessName || 'UNNATI', '4x6'); notify('Exported 4×6 standee PDF'); }} className="text-[#75817B] hover:text-[#153B35] cursor-pointer"><Printer className="h-4 w-4" /></button>
                      <button type="button" title="Delete QR" aria-label={`Delete ${qr.name}`} onClick={() => setConfirmDelete(qr)} className="text-[#75817B] hover:text-red-700 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {myQrs.map((qr) => (
            <div key={qr.id} className="rounded-xl border border-[#153B35]/12 bg-white p-4 space-y-3 min-w-0">
              <QrCardPreview compact payload={buildQrPayload(qr)} businessName={activeMerchant?.businessName || ''} appearance={qr.appearance} />
              <div className="min-w-0">
                <p className="font-display text-sm font-bold text-[#153B35] truncate">{qr.name}</p>
                <p className="text-xs text-[#75817B] font-mono truncate">/q/{qr.slug} · {qr.scans} scans · {qr.status}</p>
              </div>
              <div className="flex gap-2">
                <Link to={`/q/${qr.slug}?from=qrs`} className="flex-1 text-center rounded-md bg-[#153B35] py-1.5 text-xs font-semibold text-white">Open</Link>
                <button type="button" onClick={() => updateQrCode(qr.id, { status: qr.status === 'active' ? 'paused' : 'active' })} className="rounded-md border border-[#153B35]/20 px-3 py-1.5 text-xs font-medium cursor-pointer">
                  {qr.status === 'active' ? 'Pause' : 'Resume'}
                </button>
                <button type="button" title="Delete QR" aria-label={`Delete ${qr.name}`} onClick={() => setConfirmDelete(qr)} className="rounded-md border border-red-200 px-2.5 py-1.5 text-red-700 hover:bg-red-50 cursor-pointer">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#153B35]/15 bg-white p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-[#153B35]">Delete QR code?</h2>
              <p className="text-sm text-[#75817B]">
                <strong className="text-[#252B29]">{confirmDelete.name}</strong> (<span className="font-mono text-xs">/q/{confirmDelete.slug}</span>) will be permanently removed. Any printed standees using this slug will stop opening.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteQrCode(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Delete QR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CampaignsPage() {
  const { activeMerchant, campaigns, shops, qrCodes, addCampaign } = useUnnati();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const merchantShops = shops.filter((s) => s.merchantId === activeMerchant?.id);
  const myCampaigns = campaigns.filter((c) => c.merchantId === activeMerchant?.id);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#153B35]">Campaigns</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!activeMerchant || !name.trim()) return;
          addCampaign({
            merchantId: activeMerchant.id,
            shopId: merchantShops[0]?.id || '',
            name: name.trim(),
            description: description.trim(),
            startDate: new Date().toISOString().slice(0, 10),
            endDate: '2027-03-31',
            status: 'active',
          });
          setName('');
          setDescription('');
        }}
        className="rounded-xl border border-[#153B35]/12 bg-white p-5 flex flex-col sm:flex-row gap-3"
      >
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Campaign name" className="flex-1 rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Placement / goal" className="flex-1 rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#153B35] px-5 py-2 text-sm font-semibold text-white cursor-pointer whitespace-nowrap">Create Campaign</button>
      </form>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {myCampaigns.map((c) => {
          const linked = qrCodes.filter((q) => q.campaignId === c.id);
          const scans = linked.reduce((s, q) => s + q.scans, 0);
          return (
            <div key={c.id} className="rounded-xl border border-[#153B35]/12 bg-white p-5 space-y-2">
              <div className="flex justify-between items-baseline">
                <h3 className="font-display text-base font-bold text-[#153B35]">{c.name}</h3>
                <span className="text-xs capitalize text-[#1D7662] font-medium">{c.status}</span>
              </div>
              <p className="text-xs text-[#75817B]">{c.description}</p>
              <p className="text-xs font-mono text-[#252B29] pt-2 border-t border-[#153B35]/10">
                {linked.length} QR codes · {scans.toLocaleString('en-IN')} total scans · {c.startDate} to {c.endDate}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CustomersPage() {
  const { activeMerchant, customers } = useUnnati();
  const [search, setSearch] = useState('');
  const list = customers.filter(
    (c) => c.merchantId === activeMerchant?.id && (!search || c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search))
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">Customers</h1>
          <p className="text-sm text-[#75817B]">Strictly scoped to customers who interacted with {activeMerchant?.businessName}.</p>
        </div>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or mobile..." className="rounded-lg border border-[#153B35]/15 bg-white px-3 py-2 text-sm" />
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#153B35]/12 bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#153B35]/12 bg-[#F4F2EA]/60 text-xs text-[#75817B]">
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Mobile</th>
              <th className="p-3.5 text-right">Loyalty Stamps</th>
              <th className="p-3.5 text-right">Coupons Used</th>
              <th className="p-3.5">Consent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#153B35]/10">
            {list.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5 font-medium text-[#153B35]">{c.name}</td>
                <td className="p-3.5 font-mono text-xs">{c.phone}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{c.loyaltyStamps}</td>
                <td className="p-3.5 text-right font-mono tabular-nums">{c.couponsRedeemed}/{c.couponsClaimed}</td>
                <td className="p-3.5 text-xs capitalize text-[#1D7662]">{c.consentStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function LeadsPage() {
  const { activeMerchant, activePlan, leads, updateLead, notify } = useUnnati();
  const list = leads.filter((l) => l.merchantId === activeMerchant?.id);

  const exportLeads = () => {
    if (!activePlan?.csvExportEnabled) {
      notify('Upgrade to Growth or higher to export CSV files.', 'error');
      return;
    }
    downloadCsv(
      ['Name', 'Phone', 'Email', 'Source QR', 'Status', 'Consent At', 'Enquiry'],
      list.map((l) => [l.name, l.phone, l.email, l.qrName, l.status, l.consentAt, l.enquiry]),
      `UNNATI-leads-${activeMerchant?.id}.csv`
    );
    notify('Exported leads CSV');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">Leads</h1>
          <p className="text-sm text-[#75817B]">Every lead carries an explicit logged consent timestamp.</p>
        </div>
        <button type="button" onClick={exportLeads} className="inline-flex items-center gap-1.5 rounded-lg border border-[#153B35]/20 bg-white px-4 py-2 text-xs font-semibold text-[#153B35] cursor-pointer">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-[#153B35]/12 bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#153B35]/12 bg-[#F4F2EA]/60 text-xs text-[#75817B]">
              <th className="p-3.5">Lead</th>
              <th className="p-3.5">Source QR</th>
              <th className="p-3.5">Enquiry</th>
              <th className="p-3.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#153B35]/10">
            {list.map((l) => (
              <tr key={l.id}>
                <td className="p-3.5">
                  <p className="font-semibold text-[#153B35]">{l.name}</p>
                  <p className="font-mono text-xs text-[#75817B]">{l.phone}</p>
                </td>
                <td className="p-3.5 text-xs text-[#75817B]">{l.qrName}</td>
                <td className="p-3.5 text-xs text-[#252B29] max-w-xs">{l.enquiry || '—'}</td>
                <td className="p-3.5">
                  <select
                    value={l.status}
                    onChange={(e) => updateLead(l.id, { status: e.target.value as Lead['status'] })}
                    className="rounded border border-[#153B35]/20 bg-white px-2 py-1 text-xs capitalize"
                  >
                    {['new', 'contacted', 'qualified', 'converted', 'lost'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReviewsAndSocialPage({ mode }: { mode: 'reviews' | 'social' }) {
  const { activeMerchant, qrCodes } = useUnnati();
  const filtered = qrCodes.filter(
    (q) =>
      q.merchantId === activeMerchant?.id &&
      (mode === 'reviews'
        ? q.purpose === 'google_review' || q.purpose === 'smart_qr'
        : q.purpose === 'instagram' || q.purpose === 'whatsapp' || q.purpose === 'smart_qr')
  );
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">
          {mode === 'reviews' ? 'Google Reviews' : 'Social & WhatsApp Engagement'}
        </h1>
        <p className="text-sm text-[#75817B]">
          {mode === 'reviews'
            ? 'Tracks review-link click-throughs accurately. UNNATI never claims a review was posted when only the link was opened.'
            : 'Click-through tracking for WhatsApp chats and social profiles — without claiming messages were sent.'}
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((qr) => (
          <div key={qr.id} className="rounded-xl border border-[#153B35]/12 bg-white p-5 flex items-center justify-between">
            <div>
              <p className="font-display font-bold text-[#153B35]">{qr.name}</p>
              <p className="text-xs text-[#75817B] font-mono">/q/{qr.slug}</p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <p className="text-lg font-bold text-[#153B35]">{qr.clicks}</p>
              <p className="text-[11px] text-[#75817B]">link clicks</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
