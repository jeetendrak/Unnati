/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RouterProvider, useRouter } from './lib/router';
import { UnnatiProvider, useUnnati } from './lib/store';
import { canAccessAdminPortal, canAccessMerchantPortal } from './lib/permissions';
import { PublicLayout } from './components/PublicLayout';
import { MerchantShell } from './components/MerchantShell';
import { AdminShell } from './components/AdminShell';
import { HomePage } from './pages/HomePage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  FeaturesPage,
  HowItWorksPage,
  IndustriesPage,
  LegalPage,
  PricingPage,
  TemplatesShowcasePage,
} from './pages/PublicSubPages';
import { ForgotPasswordPage, LoginPage, RegisterOnboardingPage } from './pages/AuthPages';
import { QrExperiencePage } from './pages/QrExperiencePage';
import { QrStudioPage } from './pages/merchant/QrStudioPage';
import { LabelStudioPage } from './pages/merchant/LabelStudioPage';
import {
  MerchantOverviewPage,
  MyBusinessPage,
  ShopsPage,
} from './pages/merchant/MerchantOverviewAndBusiness';
import {
  CampaignsPage,
  CustomersPage,
  LeadsPage,
  MyQrCodesPage,
  ReviewsAndSocialPage,
} from './pages/merchant/MerchantQrAndGrowth';
import { LoyaltyPage, OffersCouponsPage } from './pages/merchant/MerchantOffersAndLoyalty';
import {
  MerchantAnalyticsPage,
  MerchantSettingsPage,
  MerchantSupportPage,
  NotificationsPage,
  SubscriptionBillingPage,
  TeamPage,
} from './pages/merchant/MerchantOpsPages';
import {
  AdminGenericDirectoryPage,
  AdminMerchantsPage,
  AdminOverviewPage,
  AdminPaymentsPage,
  AdminPlansPage,
  AdminTemplatesPage,
} from './pages/admin/AdminPortalPages';

function AppRoutes() {
  const { pathname, navigate } = useRouter();
  const { currentUser, signInAsRole } = useUnnati();

  // 1. Mobile-first Customer QR Landing Route (/q/:slug)
  if (pathname.startsWith('/q/')) {
    const slug = pathname.replace('/q/', '').split('/')[0];
    return <QrExperiencePage slug={slug} />;
  }

  // 2. Merchant Dashboard Portal (/merchant/*)
  if (pathname === '/merchant' || pathname.startsWith('/merchant/')) {
    if (currentUser && !canAccessMerchantPortal(currentUser.role)) {
      return (
        <PublicLayout>
          <div className="mx-auto max-w-md px-6 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#153B35]">Merchant access required</h1>
            <p className="text-sm text-[#75817B]">Your current account does not have permission to view the merchant workspace.</p>
            <button type="button" onClick={() => navigate('/login')} className="rounded-lg bg-[#153B35] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer">
              Switch Account
            </button>
          </div>
        </PublicLayout>
      );
    }

    const renderMerchantPage = () => {
      switch (pathname) {
        case '/merchant': return <MerchantOverviewPage />;
        case '/merchant/business': return <MyBusinessPage />;
        case '/merchant/shops': return <ShopsPage />;
        case '/merchant/qr-studio': return <QrStudioPage />;
        case '/merchant/qr-codes': return <MyQrCodesPage />;
        case '/merchant/campaigns': return <CampaignsPage />;
        case '/merchant/customers': return <CustomersPage />;
        case '/merchant/leads': return <LeadsPage />;
        case '/merchant/reviews': return <ReviewsAndSocialPage mode="reviews" />;
        case '/merchant/social': return <ReviewsAndSocialPage mode="social" />;
        case '/merchant/offers': return <OffersCouponsPage />;
        case '/merchant/loyalty': return <LoyaltyPage />;
        case '/merchant/label-studio': return <LabelStudioPage />;
        case '/merchant/analytics': return <MerchantAnalyticsPage />;
        case '/merchant/subscription': return <SubscriptionBillingPage />;
        case '/merchant/team': return <TeamPage />;
        case '/merchant/notifications': return <NotificationsPage />;
        case '/merchant/settings': return <MerchantSettingsPage />;
        case '/merchant/support': return <MerchantSupportPage />;
        default: return <MerchantOverviewPage />;
      }
    };

    return <MerchantShell>{renderMerchantPage()}</MerchantShell>;
  }

  // 3. Super Admin Portal (/admin/*)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!currentUser || !canAccessAdminPortal(currentUser.role)) {
      return (
        <PublicLayout>
          <div className="mx-auto max-w-md px-6 py-20 text-center space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#153B35]">Super Admin access required</h1>
            <p className="text-sm text-[#75817B]">
              Production admin roles are verified server-side via Firestore Security Rules. For preview evaluation, enter the Super Admin workspace below.
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => signInAsRole('super_admin')}
                className="rounded-lg bg-[#252B29] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Preview Super Admin
              </button>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="rounded-lg border border-[#153B35]/20 px-5 py-2.5 text-sm font-semibold text-[#153B35] cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </div>
        </PublicLayout>
      );
    }

    const renderAdminPage = () => {
      switch (pathname) {
        case '/admin': return <AdminOverviewPage />;
        case '/admin/merchants': return <AdminMerchantsPage />;
        case '/admin/templates': return <AdminTemplatesPage />;
        case '/admin/subscriptions': return <AdminPlansPage />;
        case '/admin/payments':
        case '/admin/transactions': return <AdminPaymentsPage />;
        case '/admin/analytics': return <AdminOverviewPage />;
        default: {
          const section = pathname.replace('/admin/', '');
          return <AdminGenericDirectoryPage section={section} />;
        }
      }
    };

    return <AdminShell>{renderAdminPage()}</AdminShell>;
  }

  // 4. Public Website Routes
  const renderPublicPage = () => {
    switch (pathname) {
      case '/': return <HomePage />;
      case '/features': return <FeaturesPage />;
      case '/how-it-works': return <HowItWorksPage />;
      case '/industries': return <IndustriesPage />;
      case '/templates': return <TemplatesShowcasePage />;
      case '/pricing': return <PricingPage />;
      case '/about': return <AboutPage />;
      case '/contact': return <ContactPage />;
      case '/faq': return <FaqPage />;
      case '/login': return <LoginPage />;
      case '/register': return <RegisterOnboardingPage />;
      case '/forgot-password': return <ForgotPasswordPage />;
      case '/terms': return <LegalPage type="terms" />;
      case '/privacy': return <LegalPage type="privacy" />;
      case '/refund-policy': return <LegalPage type="refund" />;
      default: return <HomePage />;
    }
  };

  return <PublicLayout>{renderPublicPage()}</PublicLayout>;
}

export default function App() {
  return (
    <RouterProvider>
      <UnnatiProvider>
        <AppRoutes />
      </UnnatiProvider>
    </RouterProvider>
  );
}
