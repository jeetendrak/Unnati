import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useUnnati } from '../lib/store';
import { isFirebaseConfigured, signInWithGooglePopup } from '../lib/firebase';
import { isAdminEmail } from '../lib/permissions';
import { UnnatiLogo } from '../components/UnnatiLogo';
import { BUSINESS_CATEGORIES } from '../data/seedData';
import type { BusinessCategory } from '../types/unnati';

function GoogleColorLogo({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { navigate } = useRouter();
  const { signInAsRole, notify } = useUnnati();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      notify('Enter a valid email address.', 'error');
      return;
    }
    const adminMatch = isAdminEmail(email);
    const user = signInAsRole(adminMatch ? 'super_admin' : 'merchant_owner', email.trim());
    navigate(user.role === 'super_admin' ? '/admin' : '/merchant');
  };

  const handleGoogleSignIn = async () => {
    setGoogleNotice(null);
    if (!isFirebaseConfigured) {
      setGoogleNotice(
        'Google sign-in is not yet connected on this server. Add your Firebase web configuration to enable live Google authentication, or sign in with your email below.'
      );
      return;
    }
    setGoogleLoading(true);
    try {
      const cred = await signInWithGooglePopup();
      const userEmail = cred.user.email || '';
      const adminMatch = isAdminEmail(userEmail);
      const signedIn = signInAsRole(adminMatch ? 'super_admin' : 'merchant_owner', userEmail);
      navigate(signedIn.role === 'super_admin' ? '/admin' : '/merchant');
    } catch {
      setGoogleNotice('Google sign-in was cancelled or could not be completed. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[440px] px-5 py-16">
      <div className="rounded-xl border border-[#153B35]/12 bg-white p-7 md:p-8 shadow-xs">
        <div className="mb-5 flex justify-center">
          <UnnatiLogo variant="full" tone="dark" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#153B35] text-center">Sign in to UNNATI</h1>
        <p className="mt-1.5 text-xs text-[#75817B] text-center">
          Access your QR campaigns, analytics, offers, and customer loyalty hub.
        </p>

        {/* Official 4-color Google Sign-In */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading}
          className="mt-6 w-full inline-flex items-center justify-center gap-3 rounded-lg border border-[#153B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#252B29] hover:bg-[#F4F2EA] hover:border-[#153B35]/35 transition-colors disabled:opacity-60 cursor-pointer"
        >
          <GoogleColorLogo className="h-[18px] w-[18px] shrink-0" />
          <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google'}</span>
        </button>

        {googleNotice && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 leading-relaxed">
            {googleNotice}
          </p>
        )}

        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-[#153B35]/10" />
          <span className="text-[11px] font-medium text-[#75817B]">or sign in with email</span>
          <span className="h-px flex-1 bg-[#153B35]/10" />
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#252B29] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@business.com"
              className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm"
              required
            />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-medium text-[#252B29]">Password</label>
              <Link to="/forgot-password" className="text-xs text-[#1D7662] hover:underline">Forgot password?</Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm"
            />
          </div>
          <button type="submit" className="w-full rounded-lg bg-[#153B35] py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
            Sign In
          </button>
        </form>

        <p className="mt-5 text-xs text-[#75817B] text-center">
          New to UNNATI?{' '}
          <Link to="/register" className="font-semibold text-[#153B35] hover:underline">Register your business</Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterOnboardingPage() {
  const { navigate } = useRouter();
  const { plans, registerMerchant, notify } = useUnnati();
  const [step, setStep] = useState(1);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [form, setForm] = useState({
    ownerName: '',
    email: '',
    phone: '',
    businessName: '',
    category: 'Cafe' as BusinessCategory,
    city: 'Bengaluru',
    shopName: '',
    planId: 'plan_growth',
  });

  const handleFinish = () => {
    if (!form.ownerName.trim() || !form.email.includes('@') || !form.businessName.trim()) {
      notify('Please complete owner name, valid email, and business name.', 'error');
      return;
    }
    registerMerchant(form);
    navigate('/merchant');
  };

  return (
    <div className="mx-auto max-w-[740px] px-5 md:px-8 py-14">
      <div className="mb-8">
        <p className="text-xs font-medium text-[#1D7662]">Merchant Onboarding</p>
        <h1 className="font-display text-3xl font-bold text-[#153B35] mt-1">Launch your UNNATI growth hub</h1>
        <div className="mt-5 flex items-center gap-3 text-xs font-medium">
          {[1, 2, 3].map((s) => (
            <div key={s} className={`flex items-center gap-2 ${step >= s ? 'text-[#153B35]' : 'text-[#75817B]'}`}>
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs ${step > s ? 'bg-[#1D7662] text-white' : step === s ? 'bg-[#153B35] text-white' : 'border border-[#153B35]/20'}`}>
                {step > s ? <Check className="h-3.5 w-3.5" /> : s}
              </span>
              <span>{s === 1 ? 'Account' : s === 2 ? 'Business & Shop' : 'Plan'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#153B35]/12 bg-white p-7 md:p-8 space-y-5">
        {step === 1 && (
          <>
            <button
              type="button"
              onClick={async () => {
                setGoogleNotice(null);
                if (!isFirebaseConfigured) {
                  setGoogleNotice(
                    'Google sign-in is not yet connected on this server. Add your Firebase web configuration to enable live Google authentication, or enter your details below.'
                  );
                  return;
                }
                try {
                  const cred = await signInWithGooglePopup();
                  setForm((prev) => ({
                    ...prev,
                    ownerName: cred.user.displayName || prev.ownerName,
                    email: cred.user.email || prev.email,
                  }));
                  notify('Google account connected — complete your business details next.');
                  setStep(2);
                } catch {
                  setGoogleNotice('Google sign-in was cancelled or could not be completed. Please try again.');
                }
              }}
              className="w-full inline-flex items-center justify-center gap-3 rounded-lg border border-[#153B35]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#252B29] hover:bg-[#F4F2EA] transition-colors cursor-pointer"
            >
              <GoogleColorLogo className="h-[18px] w-[18px] shrink-0" />
              <span>Continue with Google</span>
            </button>

            {googleNotice && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 leading-relaxed">
                {googleNotice}
              </p>
            )}

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-[#153B35]/10" />
              <span className="text-[11px] font-medium text-[#75817B]">or register with email</span>
              <span className="h-px flex-1 bg-[#153B35]/10" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Owner full name</label>
                <input value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} placeholder="e.g. Kavita Deshmukh" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Mobile / WhatsApp</label>
                <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98200 00000" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Business email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="owner@mybusiness.in" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
            </div>
            <div className="flex items-center justify-between">
              <Link to="/login" className="text-xs font-medium text-[#75817B] hover:text-[#153B35]">Already have an account? Sign in</Link>
              <button
                type="button"
                onClick={() => {
                  if (!form.ownerName.trim() || !form.email.includes('@')) {
                    notify('Enter your name and a valid email address.', 'error');
                    return;
                  }
                  setStep(2);
                }}
                className="rounded-lg bg-[#153B35] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer"
              >
                Continue →
              </button>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Business name</label>
                <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} placeholder="e.g. Saffron Spice Bakery" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Category</label>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as BusinessCategory })} className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm bg-white">
                  {BUSINESS_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">First shop / branch name</label>
                <input value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} placeholder="e.g. MG Road Flagship" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">City</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Pune" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
              </div>
            </div>
            <div className="flex justify-between">
              <button type="button" onClick={() => setStep(1)} className="text-sm font-medium text-[#75817B] cursor-pointer">← Back</button>
              <button
                type="button"
                onClick={() => {
                  if (!form.businessName.trim()) {
                    notify('Enter your business name.', 'error');
                    return;
                  }
                  setStep(3);
                }}
                className="rounded-lg bg-[#153B35] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer"
              >
                Choose Plan →
              </button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p className="text-xs text-[#75817B]">Select a starting plan. Paid plans begin with a 14-day trial; live charges activate only via verified Cashfree payment.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {plans.filter((p) => p.active).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setForm({ ...form, planId: p.id })}
                  className={`text-left rounded-lg border p-4 cursor-pointer transition-colors ${
                    form.planId === p.id ? 'border-[#153B35] bg-[#153B35]/5' : 'border-[#153B35]/15'
                  }`}
                >
                  <div className="flex justify-between items-baseline">
                    <span className="font-display font-bold text-[#153B35] text-sm">{p.name}</span>
                    <span className="font-mono text-xs font-semibold">₹{p.monthlyPriceInr}/mo</span>
                  </div>
                  <p className="text-xs text-[#75817B] mt-1">{p.qrLimit} QRs · {p.shopLimit} shops · {p.staffLimit} staff</p>
                </button>
              ))}
            </div>
            <div className="flex justify-between pt-2">
              <button type="button" onClick={() => setStep(2)} className="text-sm font-medium text-[#75817B] cursor-pointer">← Back</button>
              <button type="button" onClick={handleFinish} className="rounded-lg bg-[#153B35] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1D7662] cursor-pointer">
                Enter Merchant Dashboard
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-[460px] px-5 py-16">
      <div className="rounded-xl border border-[#153B35]/12 bg-white p-8">
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Reset password</h1>
        <p className="mt-2 text-xs text-[#75817B]">
          When Firebase Authentication is connected, a secure password recovery email is sent directly by Firebase Auth.
        </p>
        {submitted ? (
          <p className="mt-6 text-sm text-[#1D7662] font-medium">Recovery flow initiated for {email}.</p>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="mt-6 space-y-4">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@business.com" className="w-full rounded-lg border border-[#153B35]/20 px-3 py-2.5 text-sm" />
            <button type="submit" className="w-full rounded-lg bg-[#153B35] py-2.5 text-sm font-semibold text-white cursor-pointer">Send Reset Link</button>
          </form>
        )}
        <Link to="/login" className="block text-center mt-5 text-xs text-[#153B35] hover:underline">← Back to sign in</Link>
      </div>
    </div>
  );
}
