import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Building2,
  CreditCard,
  FileText,
  Gift,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { UnnatiLogo } from './UnnatiLogo';
import { Link, useRouter } from '../lib/router';
import { useUnnati } from '../lib/store';

const ADMIN_NAV = [
  { to: '/admin', label: 'Admin Overview', icon: LayoutDashboard },
  { to: '/admin/merchants', label: 'Merchants', icon: Building2 },
  { to: '/admin/shops', label: 'Shops', icon: MapPin },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/users', label: 'Users & Roles', icon: ShieldCheck },
  { to: '/admin/qr-codes', label: 'QR Codes', icon: QrCode },
  { to: '/admin/templates', label: 'Templates', icon: LayoutTemplate },
  { to: '/admin/campaigns', label: 'Campaigns', icon: Megaphone },
  { to: '/admin/offers', label: 'Offers & Coupons', icon: Gift },
  { to: '/admin/loyalty', label: 'Loyalty Programmes', icon: Award },
  { to: '/admin/subscriptions', label: 'Subscriptions & Plans', icon: CreditCard },
  { to: '/admin/payments', label: 'Payments & Cashfree', icon: Receipt },
  { to: '/admin/analytics', label: 'Platform Analytics', icon: BarChart3 },
  { to: '/admin/support', label: 'Support Tickets', icon: HelpCircle },
  { to: '/admin/content', label: 'Content Management', icon: FileText },
  { to: '/admin/settings', label: 'System Settings', icon: Settings },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: ShieldCheck },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { currentUser, signOut } = useUnnati();
  const [open, setOpen] = useState(false);

  const activeItem = ADMIN_NAV.find((i) => i.to === pathname) || ADMIN_NAV[0];

  const navContent = (
    <div className="flex h-full flex-col bg-[#252B29] text-[#F4F2EA]">
      <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/" className="shrink-0">
          <UnnatiLogo variant="full" tone="light" />
        </Link>
        <button type="button" onClick={() => setOpen(false)} className="lg:hidden text-white/70">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="px-5 py-2.5 border-b border-white/10 text-[11px] font-semibold tracking-wider text-[#E4BD70] uppercase">
        Super Admin Portal
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                active ? 'bg-[#E4BD70] text-[#153B35]' : 'text-[#F4F2EA]/75 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-white/10 space-y-1">
        <Link to="/merchant" className="block rounded-lg px-3 py-2 text-xs font-medium text-[#F4F2EA]/80 hover:bg-white/5">
          View Merchant Portal
        </Link>
        <button
          type="button"
          onClick={() => {
            signOut();
            navigate('/');
          }}
          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#F4F2EA]/75 hover:bg-white/5 cursor-pointer"
        >
          <LogOut className="h-4 w-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#EAE6D9]/45 text-[#252B29]">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">{navContent}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <div className="relative w-64 max-w-[82vw] h-full z-10">{navContent}</div>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#252B29]/12 px-4 md:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setOpen(true)} className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#252B29]/15">
              <Menu className="h-4 w-4" />
            </button>
            <p className="text-sm truncate">
              <span className="text-[#75817B]">Admin</span>
              <span className="mx-2 text-[#75817B]">/</span>
              <span className="font-display font-bold text-[#252B29]">{activeItem.label}</span>
            </p>
          </div>
          <span className="text-xs text-[#75817B] hidden sm:inline">
            {currentUser?.displayName || 'Admin'} · Super Admin
          </span>
        </header>
        <main className="flex-1 p-5 md:p-7 max-w-[1360px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
