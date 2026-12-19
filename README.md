# UNNATI (उन्नति) — Har Business Ki Unnati

**Scan. Connect. Grow.** — A QR-powered business growth and customer engagement multi-tenant SaaS platform designed for Indian businesses.

## Key Modules Included
1. **Public Website**: Home, Features, How It Works, Industries, Pricing, Templates Showcase, About, Contact, FAQ, Legal Policies (Terms, Privacy, Refund & Cancellation), Login, Register/Onboarding, Forgot Password.
2. **Customer QR Experiences (`/q/:slug`)**: Mobile-first, zero-login-friction scan pages supporting all 11 destination types (Google Review, Instagram Follow, WhatsApp Chat, Website/Custom Link, Google Maps, UPI Payment with explicit initiation vs confirmation notice, Smart QR multi-action hub, Guest Wi-Fi, Lead Capture with consent, Coupon/Offer claim, and Loyalty stamp card).
3. **QR Studio**: Guided 10-step creator with 12 original UNNATI design templates, live scannable QR generation (`qrcode`), WCAG contrast validation, custom colors/frames/branding, validation checklist, and **PNG, SVG, A4 PDF, A4 Two-Card PDF, and 4×6 inch Standee PDF** exports (`jspdf`).
4. **Label Studio**: Guided parcel label & promotional sticker generator (Thank-You, Review Request, WhatsApp Reorder, Instagram Follow, Discount, Coupon, Loyalty Insert) with live QR placement and print PDF export.
5. **Merchant Dashboard (`/merchant/*`)**: Multi-shop management, My QR Codes (table & cards, dynamic destination edits, pause/resume/duplicate/archive), Campaigns, Customers, Leads (pipeline + CSV export), Google Reviews, Social Engagement, Offers & Coupons (limit & expiry validation), Loyalty Programmes (merchant-controlled stamping with daily caps), Analytics (`recharts`), Subscription & Billing, Team & Staff RBAC, Notifications, Settings, Help & Support.
6. **Super Admin Portal (`/admin/*`)**: Executive overview, Merchants (create/verify/suspend/reactivate/assign plans), Shops, Customers, Users, QR Codes, Template Manager (create/edit/duplicate/publish/archive), Campaigns, Offers, Loyalty, Subscription Plan Editor, Cashfree Payment Reconciliation, Transactions, Analytics, Support Tickets, Content Management, System Settings, and Audit Logs.

## Environment Configuration (`.env`)
Copy `.env.example` to `.env` and fill in your values. Never commit `.env` or secret keys.

### Firebase Project (`unnati-qr-007`)
1. Open [Firebase Console — unnati-qr-007](https://console.firebase.google.com/project/unnati-qr-007/overview).
2. Enable **Authentication** (Google & Email/Password), **Cloud Firestore**, **Firebase Storage**, and **App Check**.
3. Copy your Web App credentials into `VITE_FIREBASE_*` environment variables.
4. Deploy rules, indexes, and Cloud Functions:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage:rules
   cd functions && npm install && npm run build && cd ..
   firebase deploy --only functions
   ```

### Cashfree Payment Gateway (Sandbox First)
Secrets MUST only live on the backend (`process.env` or Firebase Secret Manager — never prefixed with `VITE_`):
```bash
firebase functions:secrets:set CASHFREE_APP_ID
firebase functions:secrets:set CASHFREE_SECRET_KEY
firebase functions:secrets:set CASHFREE_WEBHOOK_SECRET
```
Configure your Cashfree webhook URL to:
- Express backend: `https://<your-domain>/api/cashfree/webhook`
- Firebase Cloud Functions: `https://<region>-unnati-qr-007.cloudfunctions.net/cashfreeWebhook`

## Deployment
- **Local development**: `npm install && npm run dev` (starts Express + Vite on port `3000`)
- **Production build & start (Hostinger Node.js Web App)**: `npm run build && NODE_ENV=production npm start`
- **Staging (Vercel)**: Build command `npm run build`, configure environment variables in project settings (keeping Cashfree secrets server-side only).
