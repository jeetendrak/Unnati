import { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AlertTriangle, Check } from 'lucide-react';
import { useUnnati } from '../../lib/store';
import { DAILY_SCAN_SERIES } from '../../data/seedData';
import type { TeamMember } from '../../types/unnati';

export function MerchantAnalyticsPage() {
  const { activeMerchant, qrCodes, shops } = useUnnati();
  const myShops = shops.filter((s) => s.merchantId === activeMerchant?.id);
  const shopData = myShops.map((s) => ({
    name: s.name.split(' ')[0],
    scans: qrCodes.filter((q) => q.shopId === s.id).reduce((sum, q) => sum + q.scans, 0),
    clicks: qrCodes.filter((q) => q.shopId === s.id).reduce((sum, q) => sum + q.clicks, 0),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Analytics</h1>
        <p className="text-sm text-[#75817B]">Sample preview breakdown by day and shop location.</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#153B35]/12 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#153B35] mb-4">Daily Engagement</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DAILY_SCAN_SERIES}>
                <CartesianGrid strokeDasharray="3 3" stroke="#153B3514" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="scans" name="Scans" fill="#153B35" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clicks" name="Clicks" fill="#1D7662" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-xl border border-[#153B35]/12 bg-white p-5">
          <h2 className="font-display text-base font-bold text-[#153B35] mb-4">By Shop Location</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shopData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#153B3514" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#75817B' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="scans" name="Scans" fill="#153B35" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clicks" name="Clicks" fill="#E4BD70" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionBillingPage() {
  const { activeMerchant, activePlan, plans, qrCodes, shops, team, cashfreeHealth, orders, notify } = useUnnati();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [checkoutMsg, setCheckoutMsg] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const usedQrs = qrCodes.filter((q) => q.merchantId === activeMerchant?.id && q.status !== 'archived').length;
  const usedShops = shops.filter((s) => s.merchantId === activeMerchant?.id && s.status !== 'archived').length;
  const usedStaff = team.filter((t) => t.merchantId === activeMerchant?.id && t.status !== 'revoked').length;
  const myOrders = orders.filter((o) => o.merchantId === activeMerchant?.id);

  const initiateCashfreeOrder = async (planId: string) => {
    if (!activeMerchant) return;
    setBusyPlan(planId);
    setCheckoutMsg(null);
    try {
      const res = await fetch('/api/cashfree/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantId: activeMerchant.id,
          planId,
          billingCycle,
          customerEmail: activeMerchant.email,
          customerPhone: activeMerchant.phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutMsg(data.error + (data.note ? ` ${data.note}` : ''));
        notify('Cashfree credentials not yet configured on server', 'info');
      } else {
        setCheckoutMsg(`Order ${data.orderId} created (${data.environment}). Session ready for Cashfree Checkout SDK.`);
        notify(`Cashfree order ${data.orderId} created`);
      }
    } catch {
      setCheckoutMsg('Unable to reach payment backend right now.');
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#153B35]">Subscription & Billing</h1>
          <p className="text-sm text-[#75817B]">
            Current plan: <strong className="text-[#153B35]">{activePlan?.name}</strong> · Status: {activeMerchant?.subscriptionStatus}
          </p>
        </div>
        <div className="inline-flex rounded-lg bg-white border border-[#153B35]/12 p-1 self-start">
          <button type="button" onClick={() => setBillingCycle('monthly')} className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${billingCycle === 'monthly' ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`}>Monthly</button>
          <button type="button" onClick={() => setBillingCycle('annual')} className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${billingCycle === 'annual' ? 'bg-[#153B35] text-white' : 'text-[#75817B]'}`}>Annual</button>
        </div>
      </div>

      {/* Truthful Cashfree configuration notice */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3 text-xs text-amber-950">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
        <div>
          <p className="font-semibold">
            Cashfree Gateway Status: {cashfreeHealth.configured ? `Connected (${cashfreeHealth.environment})` : 'Not Configured on Server'}
          </p>
          <p className="mt-0.5">
            Set <span className="font-mono">CASHFREE_APP_ID</span>, <span className="font-mono">CASHFREE_SECRET_KEY</span>, and <span className="font-mono">CASHFREE_WEBHOOK_SECRET</span> in server environment / Firebase Secret Manager. Paid subscriptions activate exclusively after verified HMAC-SHA256 webhooks.
          </p>
        </div>
      </div>

      {checkoutMsg && (
        <div className="rounded-lg border border-[#153B35]/20 bg-white p-4 text-xs text-[#153B35]">{checkoutMsg}</div>
      )}

      {/* Usage Meters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'QR Codes', used: usedQrs, limit: activePlan?.qrLimit || 3 },
          { label: 'Shop Locations', used: usedShops, limit: activePlan?.shopLimit || 1 },
          { label: 'Team Seats', used: usedStaff, limit: activePlan?.staffLimit || 1 },
        ].map((u) => (
          <div key={u.label} className="rounded-xl border border-[#153B35]/12 bg-white p-4">
            <div className="flex justify-between text-xs mb-2">
              <span className="font-semibold text-[#153B35]">{u.label}</span>
              <span className="font-mono tabular-nums text-[#75817B]">{u.used} / {u.limit}</span>
            </div>
            <div className="h-2 rounded-full bg-[#F4F2EA] overflow-hidden">
              <div className="h-full bg-[#1D7662]" style={{ width: `${Math.min(100, (u.used / Math.max(1, u.limit)) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>

      {/* Plans */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {plans.filter((p) => p.active).map((p) => {
          const isCurrent = p.id === activeMerchant?.planId;
          const amount = billingCycle === 'annual' ? p.annualPriceInr : p.monthlyPriceInr;
          return (
            <div key={p.id} className={`rounded-xl border p-5 flex flex-col justify-between bg-white ${isCurrent ? 'border-[#1D7662] ring-1 ring-[#1D7662]' : 'border-[#153B35]/12'}`}>
              <div>
                <h3 className="font-display font-bold text-[#153B35]">{p.name}</h3>
                <p className="font-mono text-2xl font-bold text-[#153B35] mt-2 tabular-nums">₹{amount.toLocaleString('en-IN')}</p>
                <p className="text-xs text-[#75817B] mt-2">{p.qrLimit} QRs · {p.shopLimit} shops · {p.staffLimit} staff</p>
              </div>
              <button
                type="button"
                disabled={isCurrent || amount === 0 || busyPlan === p.id}
                onClick={() => initiateCashfreeOrder(p.id)}
                className="mt-5 w-full rounded-lg bg-[#153B35] py-2 text-xs font-semibold text-white disabled:opacity-45 cursor-pointer"
              >
                {isCurrent ? 'Current Plan' : busyPlan === p.id ? 'Creating order...' : amount === 0 ? 'Free Tier' : 'Pay via Cashfree'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-[#153B35]/12 bg-white p-5">
        <h2 className="font-display text-sm font-bold text-[#153B35] mb-3">Payment Order History</h2>
        <div className="divide-y divide-[#153B35]/10 text-xs">
          {myOrders.map((o) => (
            <div key={o.orderId} className="py-2.5 flex justify-between gap-4">
              <span className="font-mono text-[#153B35]">{o.orderId} · {o.planName} ({o.billingCycle})</span>
              <span className="font-mono tabular-nums capitalize">₹{o.amountInr} · {o.status} · {o.environment}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TeamPage() {
  const { activeMerchant, team, shops, inviteTeamMember, updateTeamMember } = useUnnati();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamMember['role']>('merchant_staff');

  const myTeam = team.filter((t) => t.merchantId === activeMerchant?.id);
  const shopIds = shops.filter((s) => s.merchantId === activeMerchant?.id).map((s) => s.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Team & Staff</h1>
        <p className="text-sm text-[#75817B]">Assign Owners, Managers, and Counter Staff with scoped permissions.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!activeMerchant || !name.trim() || !email.includes('@')) return;
          const res = inviteTeamMember({
            merchantId: activeMerchant.id,
            name: name.trim(),
            email: email.trim(),
            role,
            assignedShopIds: shopIds.slice(0, 1),
          });
          if (res.ok) {
            setName('');
            setEmail('');
          }
        }}
        className="rounded-xl border border-[#153B35]/12 bg-white p-5 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff name" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <select value={role} onChange={(e) => setRole(e.target.value as TeamMember['role'])} className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
          <option value="merchant_staff">Counter Staff</option>
          <option value="merchant_manager">Manager</option>
        </select>
        <button type="submit" className="rounded-lg bg-[#153B35] px-4 py-2 text-sm font-semibold text-white cursor-pointer">Invite Member</button>
      </form>

      <div className="rounded-xl border border-[#153B35]/12 bg-white divide-y divide-[#153B35]/10">
        {myTeam.map((t) => (
          <div key={t.id} className="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-[#153B35]">{t.name}</p>
              <p className="text-xs text-[#75817B]">{t.email} · {t.role.replace('merchant_', '')} · {t.status}</p>
            </div>
            {t.role !== 'merchant_owner' && (
              <button
                type="button"
                onClick={() => updateTeamMember(t.id, { status: t.status === 'revoked' ? 'active' : 'revoked' })}
                className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
              >
                {t.status === 'revoked' ? 'Restore' : 'Revoke'}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const { activeMerchant, notifications, markNotificationsRead } = useUnnati();
  const list = notifications.filter((n) => n.merchantId === activeMerchant?.id);
  return (
    <div className="space-y-5 max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Notifications</h1>
        <button type="button" onClick={markNotificationsRead} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D7662] cursor-pointer">
          <Check className="h-3.5 w-3.5" /> Mark all read
        </button>
      </div>
      <div className="rounded-xl border border-[#153B35]/12 bg-white divide-y divide-[#153B35]/10">
        {list.map((n) => (
          <div key={n.id} className={`p-4 ${n.read ? 'opacity-70' : ''}`}>
            <p className="text-sm font-semibold text-[#153B35]">{n.title}</p>
            <p className="text-xs text-[#75817B] mt-0.5">{n.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MerchantSettingsPage() {
  const { resetDemoData, cashfreeHealth } = useUnnati();
  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-2xl font-bold text-[#153B35]">Settings</h1>
      <div className="rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-3 text-sm">
        <p className="font-semibold text-[#153B35]">External Channels</p>
        <p className="text-xs text-[#75817B]">Email, SMS, and WhatsApp Business API delivery are not configured in this preview environment. No fake delivery receipts are generated.</p>
        <p className="text-xs text-[#75817B]">Cashfree environment: <span className="font-mono">{cashfreeHealth.environment}</span> ({cashfreeHealth.configured ? 'Configured' : 'Awaiting credentials'})</p>
      </div>
      <div className="rounded-xl border border-[#153B35]/12 bg-white p-6 flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-sm text-[#153B35]">Reset Preview Workspace</p>
          <p className="text-xs text-[#75817B]">Restore the sample merchants, QR codes, coupons, and loyalty data.</p>
        </div>
        <button type="button" onClick={resetDemoData} className="rounded-lg border border-[#153B35]/20 px-4 py-2 text-xs font-semibold text-[#153B35] cursor-pointer">
          Restore Defaults
        </button>
      </div>
    </div>
  );
}

export function MerchantSupportPage() {
  const { activeMerchant, tickets, createSupportTicket } = useUnnati();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const myTickets = tickets.filter((t) => t.merchantId === activeMerchant?.id);

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="font-display text-2xl font-bold text-[#153B35]">Help & Support</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!activeMerchant || !subject.trim()) return;
          createSupportTicket({
            merchantId: activeMerchant.id,
            merchantName: activeMerchant.businessName,
            subject: subject.trim(),
            category: 'qr_setup',
            priority: 'normal',
            message: message.trim(),
          });
          setSubject('');
          setMessage('');
        }}
        className="rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-3"
      >
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <textarea rows={3} required value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your question..." className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#153B35] px-5 py-2 text-sm font-semibold text-white cursor-pointer">Submit Ticket</button>
      </form>
      <div className="rounded-xl border border-[#153B35]/12 bg-white divide-y divide-[#153B35]/10">
        {myTickets.map((t) => (
          <div key={t.id} className="p-4 flex justify-between items-center text-sm">
            <div>
              <p className="font-semibold text-[#153B35]">{t.subject}</p>
              <p className="text-xs text-[#75817B]">{t.id} · {t.message}</p>
            </div>
            <span className="text-xs capitalize text-[#1D7662]">{t.status.replace('_', ' ')}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
