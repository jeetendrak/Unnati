import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import type { QrCode, QrDestinationConfig, SmartLinkItem } from '../types/unnati';

/** Strip accidental repeated protocol prefixes like https://https:// or http://https:// */
function collapseProtocols(raw: string): string {
  let value = raw.trim();
  while (/^(https?:\/\/)+(?=https?:\/\/)/i.test(value)) {
    value = value.replace(/^https?:\/\//i, '');
  }
  return value;
}

/** Validate external URLs to block javascript:, data:, or vbscript: injection. */
export function sanitizeSafeUrl(url: string | undefined | null): string {
  if (!url) return '';
  let trimmed = collapseProtocols(url);
  // Fix accidental domain-prefixed full URLs such as instagram.com/https://www.instagram.com/user
  const embeddedUrlMatch = trimmed.match(/^[a-z0-9.-]+\.[a-z]{2,}\/(https?:\/\/.+)$/i);
  if (embeddedUrlMatch) {
    trimmed = collapseProtocols(embeddedUrlMatch[1]);
  }
  if (/^(https?:|mailto:|tel:|upi:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;
  if (!trimmed.includes(':') && /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return '';
}

/**
 * Extract a clean Instagram username from any user input:
 * - "jeet_kulkarni" -> "jeet_kulkarni"
 * - "@jeet_kulkarni" -> "jeet_kulkarni"
 * - "instagram.com/jeet_kulkarni" -> "jeet_kulkarni"
 * - "https://www.instagram.com/jeet_kulkarni/?igsh=abc" -> "jeet_kulkarni"
 * - "instagram.com/https://www.instagram.com/jeet_kulkarni" -> "jeet_kulkarni"
 */
export function extractInstagramHandle(input: string | undefined | null): string {
  if (!input) return '';
  let value = input.trim();
  // Repeatedly peel off any leading protocol, www/m subdomain, instagram.com/, or @
  let prev = '';
  while (value !== prev) {
    prev = value;
    value = value
      .replace(/^https?:\/\//i, '')
      .replace(/^(www\.|m\.)?(instagram\.com|instagr\.am)\/?/i, '')
      .replace(/^@+/, '')
      .trim();
  }
  // Drop query strings, hash fragments, and trailing path segments (keep username)
  value = value.split(/[?#]/)[0].replace(/\/+$/, '');
  const segments = value.split('/').filter(Boolean);
  return (segments[0] || '').replace(/^@+/, '').trim();
}

/** Build a clean, non-duplicated Instagram profile URL from a handle or full URL. */
export function buildInstagramUrl(input: string | undefined | null): string {
  const handle = extractInstagramHandle(input);
  return handle ? `https://www.instagram.com/${handle}` : '';
}

/** Extract digits-only WhatsApp number even if user pasted a wa.me link. */
export function normalizeWhatsAppNumber(input: string | undefined | null): string {
  if (!input) return '';
  let value = input.trim();
  const phoneParam = value.match(/[?&]phone=([^&#]+)/i);
  if (phoneParam) {
    value = decodeURIComponent(phoneParam[1]);
  } else {
    value = value
      .replace(/^https?:\/\//i, '')
      .replace(/^(www\.)?(wa\.me|api\.whatsapp\.com\/send)\/?/i, '');
  }
  return value.replace(/\D/g, '');
}

/** Build a clean WhatsApp chat link without duplicate wa.me prefixes. */
export function buildWhatsAppUrl(numberOrUrl: string | undefined | null, message?: string): string {
  const digits = normalizeWhatsAppNumber(numberOrUrl);
  if (!digits) return '';
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${query}`;
}

/** Normalize any Smart Hub link value according to its link type. */
export function normalizeSmartLinkUrl(
  type: SmartLinkItem['type'],
  value: string | undefined | null
): string {
  if (!value) return '';
  if (type === 'instagram') return buildInstagramUrl(value);
  if (type === 'whatsapp') return buildWhatsAppUrl(value);
  if (type === 'phone') {
    const cleaned = value.trim().replace(/^tel:/i, '').replace(/[^\d+]/g, '');
    return cleaned ? `tel:${cleaned}` : '';
  }
  return sanitizeSafeUrl(value);
}

/** Normalize a QR destination config so saved records never carry double prefixes. */
export function normalizeQrDestination(dest: QrDestinationConfig): QrDestinationConfig {
  return {
    ...dest,
    instagramHandle: dest.instagramHandle !== undefined ? extractInstagramHandle(dest.instagramHandle) : undefined,
    whatsappNumber: dest.whatsappNumber !== undefined ? normalizeWhatsAppNumber(dest.whatsappNumber) : undefined,
    websiteUrl: dest.websiteUrl !== undefined ? (dest.websiteUrl.trim() ? sanitizeSafeUrl(dest.websiteUrl) : '') : undefined,
    googleReviewUrl:
      dest.googleReviewUrl !== undefined ? (dest.googleReviewUrl.trim() ? sanitizeSafeUrl(dest.googleReviewUrl) : '') : undefined,
    googleMapsUrl:
      dest.googleMapsUrl !== undefined ? (dest.googleMapsUrl.trim() ? sanitizeSafeUrl(dest.googleMapsUrl) : '') : undefined,
    smartLinks: dest.smartLinks?.map((link) => {
      if (link.type === 'instagram') {
        return { ...link, value: buildInstagramUrl(link.value) || link.value.trim() };
      }
      if (link.type === 'whatsapp') {
        return { ...link, value: normalizeWhatsAppNumber(link.value) || link.value.trim() };
      }
      if (link.type === 'phone') {
        return { ...link, value: link.value.trim() };
      }
      return { ...link, value: link.value.trim() ? sanitizeSafeUrl(link.value) || link.value.trim() : '' };
    }),
  };
}

/** Build the encoded payload string for any UNNATI QR code. */
export function buildQrPayload(qr: Pick<QrCode, 'slug' | 'purpose' | 'destination'>): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://unnati.app';

  // Direct standard payloads for Wi-Fi and direct UPI; dynamic /q/{slug} for tracked growth experiences
  if (qr.purpose === 'wifi' && qr.destination.wifiSsid) {
    const enc = qr.destination.wifiEncryption || 'WPA';
    const ssid = escapeWifiField(qr.destination.wifiSsid);
    const pwd = escapeWifiField(qr.destination.wifiPassword || '');
    return `WIFI:T:${enc};S:${ssid};P:${pwd};;`;
  }

  if (qr.purpose === 'upi' && qr.destination.upiId) {
    const params = new URLSearchParams({
      pa: qr.destination.upiId.trim(),
      pn: (qr.destination.upiPayeeName || 'UNNATI Merchant').trim(),
      cu: 'INR',
    });
    if (qr.destination.upiAmount) params.set('am', qr.destination.upiAmount.trim());
    if (qr.destination.upiNote) params.set('tn', qr.destination.upiNote.trim());
    return `upi://pay?${params.toString()}`;
  }

  return `${origin}/q/${qr.slug}`;
}

function escapeWifiField(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

/** Ensure any hex color string is a valid 6-digit #RRGGBB value. */
export function normalizeHexColor(hex: string | undefined | null, fallback: string): string {
  if (!hex) return fallback;
  const cleaned = hex.trim().replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toUpperCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned.split('').map((c) => c + c).join('').toUpperCase()}`;
  }
  return fallback;
}

/** Calculate WCAG relative luminance & contrast ratio between two hex colors. */
function hexToRgb(hex: string): [number, number, number] {
  const normalized = normalizeHexColor(hex, '#000000').replace('#', '');
  const num = parseInt(normalized, 16);
  if (Number.isNaN(num)) return [0, 0, 0];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const a = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const l1 = luminance(hexToRgb(hex1));
  const l2 = luminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

/**
 * Synchronously build a crisp QR SVG data URL using QRCode.create().
 * Guarantees every preview displays a real, scannable QR immediately with zero async flicker.
 */
export function generateQrSvgDataUrlSync(
  payload: string,
  opts: { fgColor?: string; bgColor?: string; margin?: number } = {}
): string {
  const text = (payload || 'https://unnati.app').trim() || 'https://unnati.app';
  const dark = normalizeHexColor(opts.fgColor, '#153B35');
  const light = normalizeHexColor(opts.bgColor, '#FFFFFF');
  const margin = opts.margin ?? 2;

  const levels: ('H' | 'M' | 'L')[] = ['M', 'L'];
  for (const level of levels) {
    try {
      const qr = QRCode.create(text, { errorCorrectionLevel: level });
      const size = qr.modules.size;
      const total = size + margin * 2;
      let path = '';
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (qr.modules.get(r, c)) {
            path += `M${c + margin},${r + margin}h1v1h-1z`;
          }
        }
      }
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch {
      // Try next error-correction level
    }
  }
  return '';
}

export async function generateQrDataUrl(
  payload: string,
  opts: { fgColor?: string; bgColor?: string; width?: number } = {}
): Promise<string> {
  const text = (payload || 'https://unnati.app').trim() || 'https://unnati.app';
  const dark = normalizeHexColor(opts.fgColor, '#153B35');
  const light = normalizeHexColor(opts.bgColor, '#FFFFFF');
  for (const level of ['H', 'M', 'L'] as const) {
    try {
      return await QRCode.toDataURL(text, {
        width: opts.width || 512,
        margin: 2,
        errorCorrectionLevel: level,
        color: { dark, light },
      });
    } catch {
      // Retry with lower error correction if payload is dense
    }
  }
  return generateQrSvgDataUrlSync(text, { fgColor: dark, bgColor: light });
}

export async function generateQrSvgString(
  payload: string,
  opts: { fgColor?: string; bgColor?: string } = {}
): Promise<string> {
  const text = (payload || 'https://unnati.app').trim() || 'https://unnati.app';
  const dark = normalizeHexColor(opts.fgColor, '#153B35');
  const light = normalizeHexColor(opts.bgColor, '#FFFFFF');
  for (const level of ['H', 'M', 'L'] as const) {
    try {
      return await QRCode.toString(text, {
        type: 'svg',
        margin: 2,
        errorCorrectionLevel: level,
        color: { dark, light },
      });
    } catch {
      // Retry with lower error correction if payload is dense
    }
  }
  throw new Error('Could not generate QR SVG');
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadSvg(svgString: string, filename: string): void {
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsv(headers: string[], rows: (string | number | undefined)[][], filename: string): void {
  const escape = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Generate a real print-ready PDF standee/poster using jsPDF. */
export async function exportQrStandeePdf(
  qr: QrCode,
  businessName: string,
  layout: 'A4' | 'A4-2up' | '4x6'
): Promise<void> {
  const payload = buildQrPayload(qr);
  const qrImg = await generateQrDataUrl(payload, {
    fgColor: qr.appearance.fgColor,
    bgColor: qr.appearance.bgColor,
    width: 720,
  });

  const doc =
    layout === '4x6'
      ? new jsPDF({ orientation: 'portrait', unit: 'in', format: [4, 6] })
      : new jsPDF({ orientation: layout === 'A4-2up' ? 'landscape' : 'portrait', unit: 'mm', format: 'a4' });

  const drawCard = (x: number, y: number, w: number, h: number, unitScale: number) => {
    // Card background
    doc.setFillColor(qr.appearance.cardBg || '#FFFFFF');
    doc.rect(x, y, w, h, 'F');

    // Outer hairline trim guide
    doc.setDrawColor(qr.appearance.accentColor || '#153B35');
    doc.setLineWidth(0.6 * unitScale);
    doc.rect(x + 6 * unitScale, y + 6 * unitScale, w - 12 * unitScale, h - 12 * unitScale);

    // Top accent bar
    doc.setFillColor(qr.appearance.accentColor || '#153B35');
    doc.rect(x + 6 * unitScale, y + 6 * unitScale, w - 12 * unitScale, 14 * unitScale, 'F');

    // Business name
    doc.setTextColor('#FFFFFF');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(layout === '4x6' ? 11 : 13);
    doc.text(businessName.toUpperCase(), x + w / 2, y + 14.5 * unitScale, { align: 'center' });

    // Headline
    doc.setTextColor(qr.appearance.textColor || '#153B35');
    doc.setFontSize(layout === '4x6' ? 16 : layout === 'A4-2up' ? 18 : 24);
    doc.text(qr.appearance.headline || 'Scan & Connect', x + w / 2, y + 36 * unitScale, {
      align: 'center',
      maxWidth: w - 24 * unitScale,
    });

    // Subtext
    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#75817B');
    doc.setFontSize(layout === '4x6' ? 9 : 11);
    doc.text(qr.appearance.subtext || 'Point your phone camera to open', x + w / 2, y + 46 * unitScale, {
      align: 'center',
      maxWidth: w - 26 * unitScale,
    });

    // QR Code centered
    const qrSize = Math.min(w * 0.58, h * 0.44);
    const qrX = x + (w - qrSize) / 2;
    const qrY = y + h * 0.34;
    doc.setFillColor(qr.appearance.bgColor || '#FFFFFF');
    doc.rect(qrX - 3 * unitScale, qrY - 3 * unitScale, qrSize + 6 * unitScale, qrSize + 6 * unitScale, 'F');
    doc.addImage(qrImg, 'PNG', qrX, qrY, qrSize, qrSize);

    // CTA pill area
    const ctaY = qrY + qrSize + 12 * unitScale;
    doc.setFillColor(qr.appearance.accentColor || '#1D7662');
    doc.roundedRect(x + w * 0.22, ctaY, w * 0.56, 12 * unitScale, 2 * unitScale, 2 * unitScale, 'F');
    doc.setTextColor('#FFFFFF');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(layout === '4x6' ? 9.5 : 11);
    doc.text(qr.appearance.ctaText || 'SCAN NOW', x + w / 2, ctaY + 7.5 * unitScale, { align: 'center' });

    // Footer & UNNATI mark
    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#75817B');
    doc.setFontSize(layout === '4x6' ? 7.5 : 9);
    doc.text(qr.appearance.footerText || 'Powered by UNNATI · Scan. Connect. Grow.', x + w / 2, y + h - 12 * unitScale, {
      align: 'center',
    });
  };

  if (layout === '4x6') {
    drawCard(0, 0, 4, 6, 1 / 25.4 * 1.45);
  } else if (layout === 'A4-2up') {
    drawCard(10, 12, 134, 186, 0.85);
    doc.setDrawColor('#CCCCCC');
    doc.setLineDashPattern([2, 2], 0);
    doc.line(148.5, 4, 148.5, 206);
    doc.setLineDashPattern([], 0);
    drawCard(153, 12, 134, 186, 0.85);
  } else {
    drawCard(15, 15, 180, 267, 1.15);
  }

  doc.save(`UNNATI-${qr.slug}-${layout}.pdf`);
}
