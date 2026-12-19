export const UNNATI_BADGE_SRC = '/assets/aistudio/Unnati_Business_Growth_Badge_c253acc4.png';
export const UNNATI_HORIZONTAL_LOGO_SRC = '/assets/aistudio/Unnati_Growth_Logo_with_QR_Icon_d758c3d1.png';

interface LogoProps {
  variant?: 'full' | 'icon' | 'badge';
  tone?: 'dark' | 'light';
  className?: string;
}

export function UnnatiLogo({ variant = 'full', tone = 'dark', className = '' }: LogoProps) {
  if (variant === 'badge') {
    return (
      <img
        src={UNNATI_BADGE_SRC}
        alt="UNNATI — Har Business Ki Unnati"
        referrerPolicy="no-referrer"
        className={`object-contain shrink-0 drop-shadow-sm ${className || 'h-20 w-20'}`}
      />
    );
  }

  if (variant === 'icon') {
    return (
      <img
        src={UNNATI_BADGE_SRC}
        alt="UNNATI"
        referrerPolicy="no-referrer"
        className={`h-8 w-8 rounded-full object-contain shrink-0 ${className}`}
      />
    );
  }

  // Dark tone = sits on light surfaces (warm ivory / white header, cards, login)
  if (tone === 'dark') {
    return (
      <span className={`inline-flex items-center whitespace-nowrap shrink-0 ${className}`}>
        <img
          src={UNNATI_HORIZONTAL_LOGO_SRC}
          alt="UNNATI — उन्नति · Har Business Ki Unnati"
          referrerPolicy="no-referrer"
          className="h-11 w-auto object-contain mix-blend-multiply"
        />
      </span>
    );
  }

  // Light tone = sits on dark surfaces (forest green footer, merchant & admin sidebars)
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={UNNATI_BADGE_SRC}
        alt="UNNATI"
        referrerPolicy="no-referrer"
        className="h-9 w-9 rounded-full object-contain shrink-0"
      />
      <span className="font-display text-[19px] font-extrabold tracking-[0.06em] text-[#F4F2EA]">
        UNNATI
      </span>
    </span>
  );
}
