import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { UnnatiLogo } from './UnnatiLogo';
import { Link, useRouter } from '../lib/router';
import { useUnnati } from '../lib/store';
import { canAccessAdminPortal, canAccessMerchantPortal } from '../lib/permissions';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useRouter();
  const { currentUser, settings } = useUnnati();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Features', to: '/features' },
    { label: 'Industries', to: '/industries' },
    { label: 'Templates', to: '/templates' },
    { label: 'Pricing', to: '/pricing' },
    { label: 'Contact', to: '/contact' },
  ];

  const primaryCta = currentUser
    ? canAccessAdminPortal(currentUser.role)
      ? { label: 'Open Admin', to: '/admin' }
      : canAccessMerchantPortal(currentUser.role)
        ? { label: 'Dashboard', to: '/merchant' }
        : { label: 'Explore QR', to: '/q/chai-and-clay-hub' }
    : { label: 'Start Growing', to: '/register' };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F2EA] text-[#252B29]">
      {/* Strict 3-zone top bar contract */}
      <header className="sticky top-0 z-40 bg-[#F4F2EA]/95 backdrop-blur-sm border-b border-[#153B35]/10">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D7662] rounded">
            <UnnatiLogo variant="full" tone="dark" />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#252B29]/80">
            {navItems.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#153B35] ${
                    active ? 'text-[#153B35] underline underline-offset-8 decoration-[#1D7662] decoration-2' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-4 shrink-0">
            {!currentUser && (
              <Link
                to="/login"
                className="whitespace-nowrap shrink-0 text-sm font-semibold text-[#153B35] hover:text-[#1D7662] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D7662] rounded"
              >
                Sign In
              </Link>
            )}
            <Link
              to={primaryCta.to}
              className="whitespace-nowrap shrink-0 rounded-lg bg-[#153B35] px-5 py-2.5 text-sm font-semibold text-[#F4F2EA] transition-colors hover:bg-[#1D7662] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D7662]"
            >
              {primaryCta.label}
            </Link>
          </div>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#153B35]/15 text-[#153B35]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#153B35]/10 bg-[#FFFFFF] px-5 py-4 space-y-3">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-[#252B29]"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-[#153B35]/10 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-medium text-[#153B35]"
              >
                Sign in
              </Link>
              <Link
                to={primaryCta.to}
                onClick={() => setMobileOpen(false)}
                className="block text-center rounded-lg bg-[#153B35] px-4 py-2.5 text-sm font-semibold text-[#F4F2EA]"
              >
                {primaryCta.label}
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#153B35] text-[#F4F2EA]">
        <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-4">
            <UnnatiLogo variant="badge" className="h-20 w-20" />
            <p className="text-sm text-[#F4F2EA]/80 leading-relaxed max-w-xs">
              <span className="font-devanagari font-semibold text-[#E4BD70]">उन्नति</span> · Har Business Ki Unnati.
              <br />
              Scan. Connect. Grow.
            </p>
            <p className="text-xs text-[#F4F2EA]/60">
              {settings.supportEmail} · {settings.supportPhone}
            </p>
          </div>

          <div className="md:col-span-2 space-y-2.5 text-sm">
            <p className="font-semibold text-[#E4BD70] mb-3">Platform</p>
            <Link to="/features" className="block text-[#F4F2EA]/75 hover:text-white">Features</Link>
            <Link to="/how-it-works" className="block text-[#F4F2EA]/75 hover:text-white">How It Works</Link>
            <Link to="/templates" className="block text-[#F4F2EA]/75 hover:text-white">QR Templates</Link>
            <Link to="/industries" className="block text-[#F4F2EA]/75 hover:text-white">Industries</Link>
            <Link to="/pricing" className="block text-[#F4F2EA]/75 hover:text-white">Pricing</Link>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-semibold text-[#E4BD70] mb-3">Access</p>
            <Link to="/login" className="block text-[#F4F2EA]/75 hover:text-white">Sign In</Link>
            <Link to="/register" className="block text-[#F4F2EA]/75 hover:text-white">Register Business</Link>
            <Link to="/q/chai-and-clay-hub" className="block text-[#F4F2EA]/75 hover:text-white">Live Sample QR Page</Link>
            <Link to="/faq" className="block text-[#F4F2EA]/75 hover:text-white">FAQ</Link>
            <Link to="/about" className="block text-[#F4F2EA]/75 hover:text-white">About UNNATI</Link>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <p className="font-semibold text-[#E4BD70] mb-3">Policies</p>
            <Link to="/terms" className="block text-[#F4F2EA]/75 hover:text-white">Terms & Conditions</Link>
            <Link to="/privacy" className="block text-[#F4F2EA]/75 hover:text-white">Privacy Policy</Link>
            <Link to="/refund-policy" className="block text-[#F4F2EA]/75 hover:text-white">Refund & Cancellation</Link>
            <Link to="/contact" className="block text-[#F4F2EA]/75 hover:text-white">Contact Support</Link>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto max-w-[1240px] px-5 md:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#F4F2EA]/60">
            <span>© {new Date().getFullYear()} UNNATI. Built for Indian businesses.</span>
            <span>Firebase project reference: unnati-qr-007 · Cashfree sandbox ready</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
