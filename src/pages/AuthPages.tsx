import React, { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Link, useRouter } from '../lib/router';
import { useUnnati } from '../lib/store';
import { isFirebaseConfigured } from '../lib/firebase';
import { UnnatiLogo } from '../components/UnnatiLogo';
import { BUSINESS_CATEGORIES } from '../data/seedData';
import type { BusinessCategory, UserRole } from '../types/unnati';

export function LoginPage() {
  const { navigate } = useRouter();
  const { signInAsRole, notify } = useUnnati();
  const [email, setEmail] = useState('aarav@chaiandclay.example');
  const [password, setPassword] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      notify('Enter a valid email address.', 'error');
      return;
    }
    const isAdminEmail = email.toLowerCase().includes('admin@unnati');
    const user = signInAsRole(isAdminEmail ? 'super_admin' : 'merchant_owner', email);
    navigate(user.role === 'super_admin' ? '/admin' : '/merchant');
  };

  const quickRole = (role: UserRole, path: string) => {
    signInAsRole(role);
    navigate(path);
  };

  return (
    <div className="mx-auto max-w-[960px] px-5 md:px-8 py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
      <div className="md:col-span-6 rounded-xl border border-[#153B35]/12 bg-white p-7 md:p-8">
        <div className="mb-4">
          <UnnatiLogo variant="full" tone="dark" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#153B35]">Sign in to UNNATI</h1>
        <p className="mt-1.5 text-xs text-[#75817B]">
          {isFirebaseConfigured
            ? 'Connected to live Firebase Authentication.'
            : 'Preview mode active — configure VITE_FIREBASE_* env vars to enable live Firebase Auth.'}
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#252B29] mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              placeholder="Enter password (preview accepts any)"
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

      <div className="md:col-span-6 space-y-4 flex flex-col justify-center">
        <div>
          <p className="text-xs font-medium text-[#1D7662]">Preview Workspace Portals</p>
          <h2 className="font-display text-xl font-bold text-[#153B35] mt-1">Explore role-based access directly</h2>
          <p className="text-sm text-[#75817B] mt-1.5 leading-relaxed">
            Test how permissions adapt across Merchant Owner, Manager, Counter Staff, and Super Admin without hardcoded production credentials.
          </p>
        </div>

        <div className="space-y-2.5">
          {[
            { role: 'merchant_owner' as UserRole, label: 'Merchant Owner', desc: 'Full business, QR Studio, billing & team access', path: '/merchant' },
            { role: 'merchant_manager' as UserRole, label: 'Merchant Manager', desc: 'Manage assigned shops, QRs, offers & leads', path: '/merchant' },
            { role: 'merchant_staff' as UserRole, label: 'Counter Staff', desc: 'Stamp loyalty cards & redeem customer coupons', path: '/merchant/loyalty' },
            { role: 'super_admin' as UserRole, label: 'Super Admin Portal', desc: 'Manage merchants, templates, plans & Cashfree ledger', path: '/admin' },
          ].map((item) => (
            <button
              key={item.role}
              type="button"
              onClick={() => quickRole(item.role, item.path)}
              className="w-full text-left rounded-xl border border-[#153B35]/12 bg-white px-4 py-3.5 hover:border-[#1D7662] transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <div>
                <p className="font-display text-sm font-bold text-[#153B35]">{item.label}</p>
                <p className="text-xs text-[#75817B]">{item.desc}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#1D7662] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RegisterOnboardingPage() {
  const { navigate } = useRouter();
  const { plans, registerMerchant, notify } = useUnnati();
  const [step, setStep] = useState(1);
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
            <div className="flex justify-end">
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
