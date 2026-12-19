import React, { useState } from 'react';
import { Award, Check, Gift } from 'lucide-react';
import { useUnnati } from '../../lib/store';
import type { OfferCoupon } from '../../types/unnati';

export function OffersCouponsPage() {
  const { activeMerchant, shops, coupons, redemptions, addCoupon, toggleCoupon, redeemCoupon } = useUnnati();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<OfferCoupon['discountType']>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderValue, setMinOrderValue] = useState(200);
  const [totalLimit, setTotalLimit] = useState(100);
  const [expiryDate, setExpiryDate] = useState('2027-06-30');

  // Redemption form state
  const [redeemCode, setRedeemCode] = useState('');
  const [redeemName, setRedeemName] = useState('');
  const [redeemPhone, setRedeemPhone] = useState('');
  const [redeemOrder, setRedeemOrder] = useState(500);
  const [redeemFeedback, setRedeemFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const myCoupons = coupons.filter((c) => c.merchantId === activeMerchant?.id);
  const myRedemptions = redemptions.filter((r) => r.merchantId === activeMerchant?.id);
  const merchantShopIds = shops.filter((s) => s.merchantId === activeMerchant?.id).map((s) => s.id);

  const handleRedeem = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemCoupon(redeemCode, redeemName, redeemPhone, Number(redeemOrder));
    if (!res.ok) {
      setRedeemFeedback({ ok: false, msg: res.error || 'Could not redeem coupon.' });
      return;
    }
    setRedeemFeedback({ ok: true, msg: `Successfully redeemed ${redeemCode.toUpperCase()}!` });
    setRedeemCode('');
    setRedeemName('');
    setRedeemPhone('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Offers & Coupons</h1>
        <p className="text-sm text-[#75817B]">Enforce expiry, minimum order values, and per-customer redemption limits cleanly.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeMerchant || !title.trim() || !code.trim()) return;
            addCoupon({
              merchantId: activeMerchant.id,
              shopIds: merchantShopIds,
              title: title.trim(),
              description: `Promotional offer ${code.toUpperCase()}`,
              code,
              discountType,
              discountValue: Number(discountValue),
              minOrderValue: Number(minOrderValue),
              startDate: new Date().toISOString().slice(0, 10),
              expiryDate,
              totalLimit: Number(totalLimit),
              perCustomerLimit: 1,
              singleUse: true,
              active: true,
            });
            setTitle('');
            setCode('');
          }}
          className="lg:col-span-7 rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-4"
        >
          <h2 className="font-display text-base font-bold text-[#153B35]">Create New Offer / Coupon</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Offer title (e.g. Weekend 20% Off)" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
            <input required value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CODE (e.g. SAVE20)" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono uppercase" />
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as OfferCoupon['discountType'])} className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
              <option value="percentage">Percentage Discount</option>
              <option value="fixed">Fixed Amount (₹)</option>
              <option value="free_delivery">Free Delivery</option>
              <option value="free_gift">Free Gift</option>
              <option value="bogo">Buy X Get Y</option>
            </select>
            <input type="number" value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} placeholder="Value" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
            <input type="number" value={minOrderValue} onChange={(e) => setMinOrderValue(Number(e.target.value))} placeholder="Min order (₹)" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
            <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
            <input type="number" value={totalLimit} onChange={(e) => setTotalLimit(Number(e.target.value))} placeholder="Total redemption limit" className="rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
          </div>
          <button type="submit" className="rounded-lg bg-[#153B35] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
            Publish Coupon
          </button>
        </form>

        <form onSubmit={handleRedeem} className="lg:col-span-5 rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#1D7662]">
            <Gift className="h-4 w-4" />
            <h2 className="font-display text-base font-bold text-[#153B35]">Validate & Redeem at Counter</h2>
          </div>
          <input required value={redeemCode} onChange={(e) => setRedeemCode(e.target.value.toUpperCase())} placeholder="Coupon code (e.g. BREW15)" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
          <input required value={redeemName} onChange={(e) => setRedeemName(e.target.value)} placeholder="Customer name" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          <input required value={redeemPhone} onChange={(e) => setRedeemPhone(e.target.value)} placeholder="Customer mobile" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          <input required type="number" value={redeemOrder} onChange={(e) => setRedeemOrder(Number(e.target.value))} placeholder="Order value (₹)" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm font-mono" />
          {redeemFeedback && (
            <p className={`text-xs font-medium ${redeemFeedback.ok ? 'text-[#1D7662]' : 'text-red-700'}`}>{redeemFeedback.msg}</p>
          )}
          <button type="submit" className="w-full rounded-lg bg-[#1D7662] py-2.5 text-sm font-semibold text-white cursor-pointer">
            Validate & Mark Redeemed
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {myCoupons.map((c) => (
          <div key={c.id} className="rounded-xl border border-[#153B35]/12 bg-white p-5 flex justify-between items-start gap-4">
            <div>
              <p className="font-mono text-sm font-bold text-[#1D7662]">{c.code}</p>
              <h3 className="font-display text-base font-bold text-[#153B35]">{c.title}</h3>
              <p className="text-xs text-[#75817B] mt-1">
                {c.redemptionCount}/{c.totalLimit} redeemed · {c.claimCount} claimed · Expires {c.expiryDate}
              </p>
            </div>
            <button type="button" onClick={() => toggleCoupon(c.id)} className="text-xs font-semibold text-[#153B35] hover:underline cursor-pointer">
              {c.active ? 'Pause' : 'Activate'}
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#153B35]/12 bg-white p-5">
        <h2 className="font-display text-sm font-bold text-[#153B35] mb-3">Redemption Audit History</h2>
        <div className="divide-y divide-[#153B35]/10 text-xs">
          {myRedemptions.map((r) => (
            <div key={r.id} className="py-2.5 flex justify-between gap-4">
              <span><strong>{r.couponCode}</strong> · {r.customerName} ({r.customerPhone})</span>
              <span className="font-mono tabular-nums text-[#75817B]">₹{r.orderValue} · By {r.redeemedBy}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LoyaltyPage() {
  const { activeMerchant, loyaltyPrograms, loyaltyMembers, awardLoyaltyStamp, redeemLoyaltyReward } = useUnnati();
  const myPrograms = loyaltyPrograms.filter((p) => p.merchantId === activeMerchant?.id);
  const myMembers = loyaltyMembers.filter((m) => m.merchantId === activeMerchant?.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Loyalty Programmes</h1>
        <p className="text-sm text-[#75817B]">Merchant-controlled stamp validation with daily caps and auditable reward redemptions.</p>
      </div>

      {myPrograms.map((prog) => (
        <div key={prog.id} className="rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-2">
          <div className="flex items-center gap-2 text-[#C89F4F]">
            <Award className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold text-[#153B35]">{prog.name}</h2>
          </div>
          <p className="text-sm text-[#252B29]/80">{prog.rewardDescription}</p>
          <p className="text-xs text-[#75817B]">
            Target: {prog.requiredStamps} stamps · Cap: {prog.dailyStampCap} stamp/day · Valid {prog.validityDays} days
          </p>
        </div>
      ))}

      <div className="overflow-x-auto rounded-xl border border-[#153B35]/12 bg-white">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#153B35]/12 bg-[#F4F2EA]/60 text-xs text-[#75817B]">
              <th className="p-3.5">Member</th>
              <th className="p-3.5">Mobile</th>
              <th className="p-3.5 text-right">Progress</th>
              <th className="p-3.5 text-right">Rewards Ready</th>
              <th className="p-3.5 text-right">Staff Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#153B35]/10">
            {myMembers.map((m) => {
              const prog = myPrograms.find((p) => p.id === m.programId);
              const available = m.rewardsEarned - m.rewardsRedeemed;
              return (
                <tr key={m.id}>
                  <td className="p-3.5 font-semibold text-[#153B35]">{m.customerName}</td>
                  <td className="p-3.5 font-mono text-xs">{m.customerPhone}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{m.stamps} / {prog?.requiredStamps || 6}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-[#1D7662]">{available}</td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex gap-2">
                      <button type="button" onClick={() => awardLoyaltyStamp(m.id)} className="rounded-md bg-[#153B35] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                        +1 Stamp
                      </button>
                      {available > 0 && (
                        <button type="button" onClick={() => redeemLoyaltyReward(m.id)} className="inline-flex items-center gap-1 rounded-md bg-[#1D7662] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">
                          <Check className="h-3 w-3" /> Redeem
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
