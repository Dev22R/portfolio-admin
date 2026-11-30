# Portfolio Admin Panel

A mobile-first, PWA-ready React + Tailwind CSS admin panel for managing your portfolio backend (status, contact messages, visitor analytics, email delivery logs, and Firebase Web Push notifications).

## Tech Stack

- **React 19 + Vite** (plain JavaScript / JSX, ES Modules, `jsconfig.json`)
- **Tailwind CSS v4** (`@tailwindcss/vite` + semantic CSS theme tokens for Light & Dark mode)
- **React Router v7** (route-level lazy code splitting + View Transitions API)
- **TanStack Query v5** (caching, optimistic updates, background refetch)
- **Lucide React** (icons)
- **Firebase Cloud Messaging** (foreground + background Web Push via `public/firebase-messaging-sw.js`)
- **ESLint + Prettier** (`prettier-plugin-tailwindcss`) & **Vitest + React Testing Library**

---

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in your `VITE_API_URL` and public `VITE_FIREBASE_*` values.

3. **Run development server:**
   ```bash
   npm run dev
   ```
   > `predev` automatically runs `node scripts/generate-sw.mjs` to generate `public/firebase-messaging-sw.js` from your `.env` values.

4. **Lint, Test, and Production Build:**
   ```bash
   npm run lint
   npm run test:run
   npm run build
   ```

---

## Environment Variables (`.env.example`)

All frontend variables are public client configuration (never place secrets in `VITE_*`):

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend API base URL ending in `/api/v1` (e.g. `/api/v1` for proxy mode, or `https://your-app.onrender.com/api/v1` for direct mode) |
| `VITE_SITE_NAME` | Display name in top bar, browser title, and PWA manifest |
| `VITE_FIREBASE_API_KEY` | Firebase Web App API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `VITE_FIREBASE_PROJECT_ID` | Firebase Project ID |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase Cloud Messaging Sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase Web App ID |
| `VITE_FIREBASE_VAPID_KEY` | Firebase Web Push VAPID public key |

---

## Deploying to Vercel (Recommended: Same-Origin Proxy Mode)

The backend uses `httpOnly` cookies (`portfolio_access_token`, `portfolio_refresh_token`). Cross-site cookies (admin on `vercel.app`, backend on `onrender.com`) can be blocked by Safari/iOS Intelligent Tracking Prevention and strict Chrome privacy settings.

**Proxy mode is strongly recommended:**
1. In `vercel.json`, update the `/api/:path*` rewrite destination from `https://your-backend.onrender.com/api/:path*` to your real Render backend URL.
2. In the **Vercel Dashboard → Project Settings → Environment Variables**, set:
   - `VITE_API_URL=/api/v1`
   - All `VITE_FIREBASE_*` variables and `VITE_SITE_NAME`.
3. `vercel.json` also includes:
   - SPA fallback rewrite (`/* -> /index.html`)
   - `X-Robots-Tag: noindex, nofollow, noarchive`
   - Strict `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.

If you use **Direct Mode** (`VITE_API_URL=https://your-backend.onrender.com/api/v1`) instead:
- Add your admin origin to `CORS_ORIGINS` on the backend.
- Set `COOKIE_SAME_SITE=none` on the backend.

---

## Firebase Web Push Setup & Testing

1. In Firebase Console → **Project Settings → Cloud Messaging → Web Push certificates**, generate a key pair and copy the public key into `VITE_FIREBASE_VAPID_KEY`.
2. Add your Web App config into `VITE_FIREBASE_*`.
3. Ensure the backend has the matching Firebase Admin SDK service account credentials.
4. `scripts/generate-sw.mjs` injects the public Firebase config into `public/firebase-messaging-sw.js` during `predev` and `prebuild`.

### Testing Push Notifications
- **Desktop (Chrome / Edge / Firefox):** Sign in, open **Settings → Enable on this device** (or tap the Bell icon), grant permission, and click **Send test notification**.
- **Android (Chrome):** Open the deployed HTTPS site, sign in, enable notifications in **Settings**, and test both foreground (app open) and background (tab minimized) alerts.
- **iOS (Safari 16.4+):** iOS only supports Web Push for **installed PWAs**. Tap **Share → Add to Home Screen**, open the installed app from your Home Screen, sign in, and enable notifications in **Settings**.
