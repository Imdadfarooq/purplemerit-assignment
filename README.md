# Creators.app — Login & Bookings

The creator **sign-in / onboarding** flow and the **1:1 bookings** flow from the Figma file *Assignment*, built with React + TypeScript on the front end and Node.js (Express + TypeScript) on the back end.

## Quick start

```bash
npm install          # installs both workspaces
npm run dev          # API on :4000, web app on http://localhost:5173
```

Demo account (seeded on first run):

| Method | Value |
| --- | --- |
| Email | `aanya@example.com` / `Creator@123` |
| Mobile | `+91 98765 43210`. In development the OTP is shown in a toast and logged by the API |
| Onboarding demo | `new.creator@example.com` / `Creator@123` — starts at **Complete your profile** (3f) → **Your website** (3g) → dashboard |

Any other email or number takes you through **sign up**: create password or OTP → complete profile → your website → dashboard.

Other scripts: `npm test` (API tests), `npm run typecheck`, `npm run build`, `npm start` (serves API + built app on one port), `npm run seed` (reset demo data).

> **Previewing time-based states:** in development a small **Demo** pill (bottom-left) moves the next call into its *join window* (C48 / C51) or makes it *live* (C50 / C51b), and can reset the demo data. It isn't included in production builds.

## Screen map (Figma → route)

| Figma frame(s) | Route / component |
| --- | --- |
| Landing Page — Lo-Fi | `/` · `LandingPage` (also the blurred backdrop behind auth) |
| 3a Sign in / up (email, mobile, filled, invalid email) | `/signin`, `/signin?method=phone` · `SignInPage` |
| 3b Existing account (filled, incorrect password) | `/signin/password` · `PasswordPage` |
| 3b-recovery-1/2 Reset password, Check inbox | `/signin/forgot`, `/signin/forgot/sent` (+ `/reset-password?token=` for the emailed link) |
| 3c New account (weak password) | `/signin/create` · `CreatePasswordPage` |
| 3e OTP verification (filled, incorrect code) | `/signin/verify` · `OtpPage` |
| 3f Profile completion (all states, crop, upload failed) | `/onboarding/profile` · `ProfilePage`, `CropPhotoModal` |
| 3g Your website (preview + customize) | `/onboarding/website` · `WebsitePage` |
| C0 First-time intro | `/bookings` before availability is saved · `BookingsIntro` |
| C1 Calls landing, C23 details panel, C36 decline modal, C32 refund toast + undo, C49 ⋯ menu, C48/C50 join states | `/bookings` · `CallsLanding`, `RequestPanel`, `DeclineModal`, `MoreMenu` |
| C5 Availability, C25 add hours, C26/C26b copy hours, C27 unavailable days, C40/C40b save, C41/C42 unsaved changes | `/bookings/availability` · `AvailabilityPage` and children |
| C51 / C51b “Any page” call notification | `CallNotifications` (mounted in the app shell) |

The annotation on 3a is implemented: returning users skip profile/website and go straight to the dashboard (`user.nextStep` from the API).
Because `aanya@example.com` has already onboarded, it never sees 3f/3g. Use the onboarding demo account above, or open them again any time from the app: **account menu → Edit profile / Customize website**, or click the *Your website* pill in the sidebar. Reopened this way, the screens save and return to the dashboard instead of onboarding.

## Architecture

```
client/  React 18 + Vite + TypeScript
  src/styles/tokens.css   Design tokens copied 1:1 from the Figma variables
  src/components/ui/      Button, TextField, Modal (dialog + side panel + mobile sheet), Toast, Checkbox, Avatar…
  src/features/<flow>/    Feature folders: auth, onboarding, shell, bookings (+ availability)
  src/lib/api.ts          Fetch wrapper: in-memory access token, single-flight refresh on 401
server/  Express + TypeScript
  src/modules/<domain>/   auth, profile, availability, calls (routes → service → store)
  src/db/store.ts         JSON-file store behind small repository calls (swap for Postgres/Mongo)
```

**Front end:** CSS Modules with shared tokens (no runtime CSS-in-JS). TanStack Query handles server state and optimistic updates (decline). Signed-in areas are route-level code-split. Fonts (Geist, Inter, Manrope and the website fonts) are self-hosted via Fontsource. Icons are Phosphor, the same set the design uses. Layouts follow the 1440px frames and collapse to tablet and mobile: the sidebar becomes a drawer, modals become bottom sheets, grids stack.

**Back end:** Zod validation on every input. bcrypt passwords. Short-lived JWT access tokens plus rotating refresh tokens in an httpOnly cookie, with server-side sessions so they can be revoked. Hashed OTPs with expiry, a resend cooldown and an attempt cap. One-time reset tokens. Helmet and CORS allow-list. Rate limiting on auth routes. Magic-byte checks on avatar uploads. Pino logging. Business rules live in services:

- The first accepted request wins a contested slot; competing requests are released and refunded.
- Declines refund the fan, with a 60s undo.
- Requests expire after 48h or 2h before the call.
- Availability blocks can't overlap.
- Unavailable-day ranges can't overlap, and the API reports booked calls that fall inside them.

### API (all under `/api`)

| | |
| --- | --- |
| `POST auth/identify` | `{email}` or `{phone}` → `{exists, hasPassword}` |
| `POST auth/login`, `auth/register` | email + password → session |
| `POST auth/otp/send`, `auth/otp/verify` | mobile sign-in / sign-up |
| `POST auth/password/forgot`, `auth/password/reset` | reset flow |
| `POST auth/refresh`, `auth/logout` · `GET auth/me` | session |
| `GET profile/username-availability` · `POST profile/avatar` · `PUT profile` · `PUT profile/website` | onboarding |
| `GET/PUT availability` · `POST availability/unavailable(/preview)` · `DELETE availability/unavailable/:id` | hours, rules, days off |
| `GET calls` · `GET calls/next` · `POST calls/:id/accept \| decline \| undo-decline` · `POST calls/cancel` | requests & upcoming calls |

## Notes and assumptions

- **Seeded demo data:** call dates are generated relative to *now*, so the dashboard always shows realistic "today / in 2h" states. The calls landing shows fan requests; brand calls are handled by the AI agent.
- **Not connected:** sending SMS and email, payments/refunds and Google/Apple OAuth need provider credentials. The integration points are marked in the services, and the social buttons return a clear "not configured" message.
- **Pricing tab:** there is no Figma frame for it, so it shows read-only prices.
- **"Cancel all upcoming calls" (C49):** this destructive action asks for confirmation before running.
- **Production:** `NODE_ENV=production` requires real `JWT_*` secrets (see `server/.env.example`). The dev routes and Demo controls are disabled.
