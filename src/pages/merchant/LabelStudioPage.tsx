import { useState } from 'react';
import { Printer } from 'lucide-react';
import { useUnnati } from '../../lib/store';
import { QrCardPreview } from '../../components/QrCardPreview';
import { buildQrPayload, exportQrStandeePdf } from '../../lib/qrUtils';

const LABEL_TYPES = [
  { id: 'thank_you', title: 'Thank-You Parcel Insert', headline: 'Thank you for your order!', sub: 'We appreciate supporting a local business.' },
  { id: 'review', title: 'Review Request Sticker', headline: 'Loved your delivery?', sub: 'Scan to share an honest Google review.' },
  { id: 'reorder', title: 'WhatsApp Reorder Label', headline: 'Reorder directly on WhatsApp', sub: 'Save fees and message us for fresh dispatch.' },
  { id: 'instagram', title: 'Instagram Follow Insert', headline: 'Tag us in your story!', sub: 'Follow for new arrivals & behind-the-scenes.' },
  { id: 'coupon', title: 'Discount Coupon Sticker', headline: '15% Off Your Next Order', sub: 'Show code at checkout or reorder via WhatsApp.' },
  { id: 'loyalty', title: 'Loyalty Stamp Reminder', headline: 'Collect Your Visit Stamp', sub: 'Scan to track your reward card progress.' },
];

export function LabelStudioPage() {
  const { activeMerchant, qrCodes, notify } = useUnnati();
  const merchantQrs = qrCodes.filter((q) => q.merchantId === activeMerchant?.id);
  const [labelType, setLabelType] = useState(LABEL_TYPES[0]);
  const [linkedQrId, setLinkedQrId] = useState(merchantQrs[0]?.id || '');
  const [headline, setHeadline] = useState(LABEL_TYPES[0].headline);
  const [subtext, setSubtext] = useState(LABEL_TYPES[0].sub);
  const [cardBg, setCardBg] = useState('#F4F2EA');
  const [accentColor, setAccentColor] = useState('#153B35');
  const [format, setFormat] = useState<'4x6' | 'A4-2up' | 'A4'>('A4-2up');

  const linkedQr = merchantQrs.find((q) => q.id === linkedQrId) || merchantQrs[0];
  const payload = linkedQr ? buildQrPayload(linkedQr) : 'https://unnati.app';

  const handleExport = async () => {
    if (!linkedQr) return;
    await exportQrStandeePdf(
      {
        ...linkedQr,
        appearance: {
          ...linkedQr.appearance,
          headline,
          subtext,
          cardBg,
          accentColor,
          textColor: cardBg === '#153B35' ? '#F4F2EA' : '#153B35',
          frameStyle: 'receipt',
        },
      },
      activeMerchant?.businessName || 'UNNATI Business',
      format
    );
    notify(`Exported ${labelType.title} (${format} PDF)`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Label Studio</h1>
        <p className="text-sm text-[#75817B]">Create parcel stickers, thank-you cards, and reorder inserts linked to your dynamic QR codes.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[#153B35]/12 bg-white p-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-[#153B35] mb-2">1. Choose Label Type</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {LABEL_TYPES.map((lt) => (
                <button
                  key={lt.id}
                  type="button"
                  onClick={() => {
                    setLabelType(lt);
                    setHeadline(lt.headline);
                    setSubtext(lt.sub);
                  }}
                  className={`text-left rounded-lg border p-3 cursor-pointer ${
                    labelType.id === lt.id ? 'border-[#153B35] bg-[#153B35]/5' : 'border-[#153B35]/12'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#153B35]">{lt.title}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#153B35] mb-1">2. Link Dynamic QR</label>
              <select value={linkedQrId} onChange={(e) => setLinkedQrId(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                {merchantQrs.map((q) => <option key={q.id} value={q.id}>{q.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#153B35] mb-1">Print Sheet Format</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as '4x6' | 'A4-2up' | 'A4')} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm bg-white">
                <option value="A4-2up">A4 Two-Card Layout</option>
                <option value="4x6">4 × 6 inch Parcel Insert</option>
                <option value="A4">Full A4 Sheet</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-semibold text-[#153B35]">3. Configure Wording</label>
            <input value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
            <input value={subtext} onChange={(e) => setSubtext(e.target.value)} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2 text-sm" />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="text-xs font-medium">
              Card Surface
              <select value={cardBg} onChange={(e) => setCardBg(e.target.value)} className="ml-2 rounded border border-[#153B35]/20 px-2 py-1 bg-white">
                <option value="#F4F2EA">Warm Ivory</option>
                <option value="#FFFFFF">Pure White</option>
                <option value="#153B35">Forest Green</option>
              </select>
            </label>
            <label className="text-xs font-medium">
              Accent
              <select value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="ml-2 rounded border border-[#153B35]/20 px-2 py-1 bg-white">
                <option value="#153B35">Forest Green</option>
                <option value="#1D7662">Growth Teal</option>
                <option value="#E4BD70">Champagne Gold</option>
              </select>
            </label>
          </div>

          <button type="button" onClick={handleExport} className="inline-flex items-center gap-2 rounded-lg bg-[#153B35] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
            <Printer className="h-4 w-4" /> Download Print-Ready PDF
          </button>
        </div>

        <div className="lg:col-span-5">
          <QrCardPreview
            payload={payload}
            businessName={activeMerchant?.businessName || 'Your Brand'}
            appearance={{
              fgColor: '#153B35',
              bgColor: '#FFFFFF',
              cardBg,
              accentColor,
              textColor: cardBg === '#153B35' ? '#F4F2EA' : '#153B35',
              dotStyle: 'rounded',
              frameStyle: 'receipt',
              showCenterBadge: false,
              centerBadgeText: '',
              logoSizePct: 18,
              headline,
              subtext,
              instructions: '',
              ctaText: 'Scan now',
              footerText: `${labelType.title} · UNNATI`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
