import { useMemo } from 'react';
import { generateQrSvgDataUrlSync, getContrastRatio, normalizeHexColor } from '../lib/qrUtils';
import type { QrAppearance } from '../types/unnati';

interface QrCardPreviewProps {
  payload: string;
  businessName: string;
  appearance: QrAppearance;
  compact?: boolean;
  className?: string;
}

export function QrCardPreview({
  payload,
  businessName,
  appearance,
  compact = false,
  className = '',
}: QrCardPreviewProps) {
  const fgColor = normalizeHexColor(appearance.fgColor, '#153B35');
  const bgColor = normalizeHexColor(appearance.bgColor, '#FFFFFF');
  const cardBg = normalizeHexColor(appearance.cardBg, '#FFFFFF');
  const accentColor = normalizeHexColor(appearance.accentColor, '#153B35');
  const textColor = normalizeHexColor(appearance.textColor, '#153B35');

  const dataUrl = useMemo(
    () =>
      generateQrSvgDataUrlSync(payload || 'https://unnati.app', {
        fgColor,
        bgColor,
        margin: 2,
      }),
    [payload, fgColor, bgColor]
  );

  const contrast = getContrastRatio(fgColor, bgColor);
  const isLowContrast = contrast < 3.5;

  const isDarkCard =
    cardBg === '#153B35' ||
    cardBg === '#1D7662' ||
    cardBg === '#252B29' ||
    textColor === '#F4F2EA' ||
    textColor === '#FFFFFF';

  const frameBorderClass =
    appearance.frameStyle === 'card_border'
      ? 'border'
      : appearance.frameStyle === 'heritage_frame'
        ? 'border-2'
        : appearance.frameStyle === 'receipt'
          ? 'border border-dashed'
          : 'border border-black/5';

  const isArch = appearance.frameStyle === 'arch';
  // Mathematically inscribed QR sizes so square corners stay strictly inside the semicircular arch curve
  const qrSizeClass = isArch
    ? compact
      ? 'h-28 w-28'
      : 'h-40 w-40'
    : compact
      ? 'h-28 w-28'
      : 'h-44 w-44';

  const archContainerClass = compact
    ? 'w-[156px] max-w-full rounded-t-[78px] rounded-b-lg pt-10 pb-3 px-4 border-[1.5px]'
    : 'w-[216px] max-w-full rounded-t-[108px] rounded-b-xl pt-14 pb-4 px-5 border-[1.5px]';

  return (
    <div
      className={`relative min-w-0 overflow-hidden rounded-xl transition-all duration-200 ${frameBorderClass} ${compact ? 'p-4' : 'p-6'} ${className}`}
      style={{
        backgroundColor: cardBg,
        color: textColor,
        borderColor:
          appearance.frameStyle === 'heritage_frame'
            ? accentColor
            : isDarkCard
              ? 'rgba(255,255,255,0.14)'
              : 'rgba(21,59,53,0.14)',
      }}
    >
      {/* Bold Band Header */}
      {appearance.frameStyle === 'bold_band' && (
        <div
          className={`${compact ? '-mx-4 -mt-4 mb-3 px-4 py-2 text-[10px]' : '-mx-6 -mt-6 mb-5 px-6 py-3 text-[11px]'} text-center font-semibold uppercase tracking-[0.14em] text-white break-words`}
          style={{ backgroundColor: accentColor }}
        >
          {businessName || 'YOUR BUSINESS'}
        </div>
      )}

      {/* Heritage corner ticks */}
      {appearance.frameStyle === 'heritage_frame' && (
        <>
          <span className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 border-t-2 border-l-2" style={{ borderColor: accentColor }} />
          <span className="pointer-events-none absolute top-2.5 right-2.5 h-3.5 w-3.5 border-t-2 border-r-2" style={{ borderColor: accentColor }} />
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b-2 border-l-2" style={{ borderColor: accentColor }} />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b-2 border-r-2" style={{ borderColor: accentColor }} />
        </>
      )}

      {/* Business label (when not bold band) */}
      {appearance.frameStyle !== 'bold_band' && (
        <p
          className={`text-center font-medium tracking-[0.12em] uppercase break-words ${compact ? 'text-[10px] mb-1.5' : 'text-[11px] mb-2'}`}
          style={{ color: isDarkCard ? 'rgba(244,242,234,0.78)' : '#75817B' }}
        >
          {businessName || 'Your Business'}
        </p>
      )}

      {/* Headline */}
      <h4
        className={`text-center font-display font-bold tracking-tight text-balance break-words [overflow-wrap:anywhere] ${compact ? 'text-base leading-snug' : 'text-xl leading-tight'}`}
        style={{ color: textColor }}
      >
        {appearance.headline || 'Scan & Connect'}
      </h4>

      {/* Subtext */}
      {!compact && appearance.subtext && (
        <p
          className="mt-1.5 text-center text-xs leading-relaxed mx-auto max-w-[260px] break-words [overflow-wrap:anywhere]"
          style={{ color: isDarkCard ? 'rgba(244,242,234,0.76)' : '#75817B' }}
        >
          {appearance.subtext}
        </p>
      )}

      {/* QR Container */}
      <div className={`mx-auto flex justify-center ${compact ? 'my-3' : 'my-5'}`}>
        <div
          className={`relative flex items-center justify-center ${
            isArch ? archContainerClass : 'p-2.5 rounded-lg'
          }`}
          style={{
            backgroundColor: bgColor,
            borderColor: isArch ? accentColor : 'transparent',
          }}
        >
          {/* Scanner corners */}
          {appearance.frameStyle === 'corners' && (
            <>
              <span className="pointer-events-none absolute -top-1.5 -left-1.5 h-5 w-5 rounded-tl-md border-t-[3px] border-l-[3px]" style={{ borderColor: accentColor }} />
              <span className="pointer-events-none absolute -top-1.5 -right-1.5 h-5 w-5 rounded-tr-md border-t-[3px] border-r-[3px]" style={{ borderColor: accentColor }} />
              <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-5 w-5 rounded-bl-md border-b-[3px] border-l-[3px]" style={{ borderColor: accentColor }} />
              <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-5 w-5 rounded-br-md border-b-[3px] border-r-[3px]" style={{ borderColor: accentColor }} />
            </>
          )}

          {dataUrl ? (
            <img
              src={dataUrl}
              alt={`QR code for ${businessName}`}
              className={`${qrSizeClass} aspect-square shrink-0 object-contain block rounded-sm`}
            />
          ) : (
            <div className={`${qrSizeClass} aspect-square shrink-0 bg-[#F4F2EA] flex items-center justify-center text-xs text-[#75817B] rounded-sm`}>
              QR unavailable
            </div>
          )}

          {/* Optional center monogram */}
          {appearance.showCenterBadge && appearance.centerBadgeText && (
            <div
              className="pointer-events-none absolute flex items-center justify-center rounded-md border-2 border-white font-display font-bold shadow-xs"
              style={{
                width: isArch ? (compact ? '26px' : '34px') : `${Math.min(26, Math.max(14, appearance.logoSizePct || 18))}%`,
                aspectRatio: '1 / 1',
                top: isArch ? 'auto' : undefined,
                bottom: isArch ? (compact ? '55px' : '79px') : undefined,
                backgroundColor: accentColor,
                color: accentColor === '#E4BD70' ? '#153B35' : '#FFFFFF',
                fontSize: compact ? '9px' : '11px',
              }}
            >
              {appearance.centerBadgeText.slice(0, 3)}
            </div>
          )}
        </div>
      </div>

      {/* CTA line */}
      <div className="flex justify-center">
        <span
          className={`inline-block max-w-full rounded-md font-medium text-center leading-tight break-words ${compact ? 'px-3 py-1 text-[11px]' : 'px-4 py-1.5 text-xs'}`}
          style={{
            backgroundColor: accentColor,
            color: accentColor === '#E4BD70' ? '#153B35' : '#FFFFFF',
          }}
        >
          {appearance.ctaText || 'Scan with camera'}
        </span>
      </div>

      {/* Footer note */}
      {!compact && (
        <p
          className="mt-4 text-center text-[10px] tracking-wide break-words [overflow-wrap:anywhere]"
          style={{ color: isDarkCard ? 'rgba(244,242,234,0.6)' : '#75817B' }}
        >
          {appearance.footerText || 'Powered by UNNATI · Scan. Connect. Grow.'}
        </p>
      )}

      {/* Low contrast safety warning */}
      {isLowContrast && !compact && (
        <p className="mt-2 text-center text-[11px] font-medium text-amber-700 bg-amber-50 rounded px-2 py-1">
          Low QR contrast ({contrast}:1). Darken foreground for reliable scanning.
        </p>
      )}
    </div>
  );
}
