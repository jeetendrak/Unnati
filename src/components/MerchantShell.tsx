import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  Building2,
  CreditCard,
  Gift,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Menu,
  MessageSquare,
  QrCode,
  Settings,
  Share2,
  Sparkles,
  Star,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { UnnatiLogo } from './UnnatiLogo';
import { Link, useRouter } from '../lib/router';
import { useUnnati } from '../lib/store';
import { canAccessAdminPortal, getRoleLabel } from '../lib/permissions';

const NAV_GROUPS = [
  {
    label: 'Core',
    items: [
      { to: '/merchant', label: 'Overview', icon: LayoutDashboard },
      { to: '/merchant/business', label: 'My Business', icon: Building2 },
      { to: '/merchant/shops', label: 'Shops / Locations', icon: MapPin },
      { to: '/merchant/qr-studio', label: 'QR Studio', icon: Sparkles },
      { to: '/merchant/qr-codes', label: 'My QR Codes', icon: QrCode },
      { to: '/merchant/campaigns', label: 'Campaigns', icon: Megaphone },
    ],
  },
  {
    label: 'Engagement',
    items: [
      { to: '/merchant/customers', label: 'Customers', icon: Users },
      { to: '/merchant/leads', label: 'Leads', icon: MessageSquare },
      { to: '/merchant/reviews', label: 'Google Reviews', icon: Star },
      { to: '/merchant/social', label: 'Social Engagement', icon: Share2 },
      { to: '/merchant/offers', label: 'Offers & Coupons', icon: Gift },
      { to: '/merchant/loyalty', label: 'Loyalty Programmes', icon: Award },
      { to: '/merchant/label-studio', label: 'Label Studio', icon: Tag },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/merchant/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/merchant/subscription', label: 'Subscription & Billing', icon: CreditCard },
      { to: '/merchant/team', label: 'Team & Staff', icon: Users },
      { to: '/merchant/notifications', label: 'Notifications', icon: Bell },
      { to: '/merchant/settings', label: 'Settings', icon: Settings },
      { to: '/merchant/support', label: 'Help & Support', icon: HelpCircle },
    ],
  },
];

export function MerchantShell({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { currentUser, activeMerchant, activePlan, notifications, signOut } = useUnnati();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const unread = notifications.filter((n) => n.merchantId === activeMerchant?.id && !n.read).length;

  const activeItem = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === pathname) || NAV_GROUPS[0].items[0];

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#153B35] text-[#F4F2EA]">
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/10">
        <Link to="/" className="shrink-0">
          <UnnatiLogo variant="full" tone="light" />
        </Link>
        <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-[#F4F2EA]/70">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="px-4 py-3 border-b border-white/10">
        <p className="text-xs font-semibold text-white truncate">{activeMerchant?.businessName || 'Merchant Workspace'}</p>
        <p className="text-[11px] text-[#E4BD70] truncate">{activePlan?.name || 'Starter'} · {activeMerchant?.subscriptionStatus || 'trial'}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-[#F4F2EA]/45 uppercase">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#1D7662] text-white'
                        : 'text-[#F4F2EA]/75 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.to === '/merchant/notifications' && unread > 0 && (
                      <span className="font-mono text-[10px] font-bold text-[#E4BD70]">{unread}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        {currentUser && canAccessAdminPortal(currentUser.role) && (
          <Link to="/admin" className="block rounded-lg px-3 py-2 text-xs font-medium text-[#E4BD70] hover:bg-white/5">
            Switch to Admin Portal
          </Link>
        )}
        <button
          type="button"
          onClick={() => {
            signOut();
            navigate('/');
          }}
          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#F4F2EA]/75 hover:bg-white/5 hover:text-white cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F2EA] text-[#252B29]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[82vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#153B35]/10 px-4 md:px-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#153B35]/15 text-[#153B35]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="truncate text-sm">
              <span className="text-[#75817B]">Merchant</span>
              <span className="mx-2 text-[#75817B]">/</span>
              <span className="font-display font-semibold text-[#153B35]">{activeItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-[#75817B]">
              {currentUser?.displayName || 'Preview'} · {getRoleLabel(currentUser?.role || 'merchant_owner')}
            </span>
            <Link
              to="/merchant/qr-studio"
              className="whitespace-nowrap rounded-lg bg-[#153B35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D7662]"
            >
              Create QR
            </Link>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-7 max-w-[1320px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
