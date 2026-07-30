# Lexicon Library — Edition

A full multi-page Lexicon Library application with **email-based
two-factor authentication (2FA)**, a live analytics dashboard, and complete
CRUD (Create, Read, Update, Delete) for books and borrow records — built
with plain HTML, CSS and JavaScript. No backend server, database, or build
step required.

## ✨ Features

- 🔐 **Passwordless email sign-in** — enter just your email, then a
  6-digit one-time code sent to your inbox before you're let in
- 📝 **Sign up** — new users create an account with just their name and
  email, then verify it with the same one-time code flow
- 👤 **Profile page** — view/edit your name+phone, see role and
  member-since date, plus **reading-stat badges** (Bookworm / Page Turner
  / Library Legend) and a **My Reservations** list
- 📊 **Futuristic dashboard** — animated gradient hero, glassmorphic
  floating stat cards, live "system online" indicator, animated count-up
  numbers, and 3 live charts (bar / pie / line)
- 📚 **Books** — searchable, filterable **table or card/grid view** with
  generated cover art, star ratings, full **Add / Edit / Delete**, and
  **bulk select + bulk delete**
- 📖 **Book detail pages** — cover, average rating, an auto-generated
  blurb, full borrow history, and a **Reserve / wishlist** button for
  books that are currently out
- 🗂️ **Borrow Records** — searchable, filterable table with **Add / Edit /
  Delete**, one-click "mark as returned", **bulk mark-returned/delete**,
  **CSV export**, and a **printable borrow receipt** per record
- 📈 **Reports** — top borrowed books, status breakdown (doughnut chart),
  genre popularity, and an **overdue fines calculator** (₹10/day) with
  CSV export
- 🌓 **Dark mode**, a **⌘K / Ctrl+K command palette** to jump anywhere or
  search books instantly, a **notifications bell** (overdue items +
  reservations ready for pickup), and a **`?` keyboard-shortcuts overlay**
  — all available from a floating toolbar on every page
- ⏰ Overdue status is recalculated against today's date on every page
  load, so it never goes stale
- 🔔 Toast notifications confirm every action
- 🎨 Consistent glass/gradient design language across every page, now
  with a matching dark theme
- 🔌 **Minimal external runtime dependencies** — Chart.js is bundled
  locally, icons are inline SVG, fonts use safe system stacks. The only
  network call the app ever makes is the *optional* real OTP email send,
  via a small Cloudflare Worker that proxies to Brevo (see below) —
  everything else works fully offline.

### Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Open the command palette (search books, jump to any page) |
| `Ctrl/Cmd + D` | Toggle dark mode |
| `?` | Show the shortcuts overlay |
| `Esc` | Close any open panel |

## Folder structure

```
lms-app/
├── login.html             Sign in: email only, then a code is emailed
├── signup.html            Create an account: name + email
├── otp.html               6-digit email verification code (shared by login + signup)
├── profile.html           View/edit your name + phone, reading badges, reservations
├── index.html             Dashboard (futuristic hero + stats + charts)
├── books.html             Books catalog — table/grid views, ratings, bulk actions
├── book-detail.html       Single book: cover, rating, blurb, history, reserve
├── records.html           Borrow records (Add / Edit / Delete / Return / bulk / CSV / print)
├── reports.html           Analytics reports + overdue fines
├── css/
│   └── style.css          All styling incl. dark mode (design tokens at the top of the file)
├── js/
│   ├── icons.js           Inline SVG icon set
│   ├── data.js             Sample data, localStorage helpers, ratings/reservations/fines
│   ├── auth.js             Sign-up/login validation + OTP generation/verification/session
│   ├── nav.js              Builds the sidebar nav + user badge on every page
│   ├── enhance.js          Dark mode, command palette, notifications, shortcuts overlay
│   ├── dashboard.js        Dashboard logic + charts + animated counters
│   ├── books.js            Books page logic (views, ratings, bulk actions)
│   ├── book-detail.js      Book detail page logic
│   ├── records.js          Borrow records page logic (bulk, CSV, print)
│   └── reports.js          Reports page logic + charts + fines
├── assets/
│   └── bookshelf-pattern.svg   Original decorative illustration (no stock photos)
├── vendor/
│   └── chart.umd.min.js    Chart.js, bundled locally
├── worker/
│   ├── otp-worker.js       Cloudflare Worker: proxies OTP emails to Brevo, keeping the API key secret
│   └── wrangler.toml       Deploy config for the Worker (see setup steps inside otp-worker.js)
└── README.md
```

## How to run it

**Quickest — just open it:**
Double-click `login.html`.

**Recommended — run a local server** (needed for data to persist properly
across pages in some browsers, since Chrome isolates `localStorage` per
file when opened directly via `file://`):

```
python -m http.server 8000
```

Then visit **http://localhost:8000/login.html**.

## 🔑 Demo login

```
Email: admin@library.com
```

There's no password — just enter that email on the login screen and click
"Send me a code". You'll then be asked for a 6-digit verification code,
which is emailed to you via Brevo. The code is never shown on screen. If
delivery fails for any reason, you'll see a popup telling you to request a
new code.

Don't have an account? Click **"Create an account"** on the login screen to
sign up with just a name and email — you'll verify it with the same
one-time code flow, and then be signed straight in.

## 📧 Enabling email delivery (required)

OTPs are sent for real via **Brevo** — nothing is shown on screen, so this
step is required before login/signup will work.

Brevo's API key is a secret, and this site has no server of its own to
hide it in — so a small free **Cloudflare Worker** sits in between as a
proxy. It's the only place your real Brevo API key ever lives; the
browser only ever talks to the Worker, never to Brevo directly.

1. **Brevo**: create a free account at **https://www.brevo.com**, verify
   a sender email (Senders, Domains & Dedicated IPs), then grab an API
   key from Settings -> SMTP & API -> API Keys.
2. **Cloudflare Worker**: full step-by-step instructions (including the
   exact `wrangler` commands) are in the comment block at the top of
   `worker/otp-worker.js`. In short: install Wrangler, `wrangler login`,
   set `BREVO_API_KEY` / `SENDER_EMAIL` as Worker secrets, edit
   `ALLOWED_ORIGIN` in that file to match your site's URL, then
   `wrangler deploy`. You'll get back a URL like:
   ```
   https://lexicon-otp-worker.<your-subdomain>.workers.dev
   ```
3. Copy the config template to a real (gitignored) config file:
   ```
   cp js/config.example.js js/config.js          # Mac/Linux
   Copy-Item js/config.example.js js/config.js    # Windows PowerShell
   ```
4. Open `js/config.js` and paste in your Worker URL:
   ```js
   window.APP_CONFIG = {
       BREVO_PROXY_URL: 'https://lexicon-otp-worker.<your-subdomain>.workers.dev',
       BREVO_PROXY_SECRET: '' // optional, see step 5
   };
   ```
5. *(Optional but recommended)* Set a `PROXY_SECRET` on the Worker
   (`wrangler secret put PROXY_SECRET`) and put the same value in
   `BREVO_PROXY_SECRET` above. This is a light bot-filter, not real
   secrecy — see the note below — but it stops casual scanners from
   finding your Worker URL and firing emails through it.
6. That's it — OTPs will now be sent as real emails using the template
   in `worker/otp-worker.js`. You'll also want to update the seed
   account in `DEFAULT_USERS` in `js/data.js` to use your own real
   email address (or just sign up with it once the app is running).

**Why a separate config.js?** `js/config.js` is listed in `.gitignore`,
so `git add` / `git push` never picks it up. `js/auth.js` reads it from
`window.APP_CONFIG` at runtime and falls back to an empty string if
`js/config.js` doesn't exist yet (e.g. right after a fresh `git clone`).

> **Heads up:** unlike EmailJS's public key, a Brevo API key is a true
> secret and must **never** appear in any file the browser downloads —
> that includes `js/config.js` once deployed, since anyone can read it
> via "View Source"/Network tab. That's exactly why the Brevo key lives
> only in the Cloudflare Worker's encrypted secrets, set with
> `wrangler secret put`, and the frontend only ever holds the Worker's
> public URL (which is meant to be callable, the same way any API
> endpoint is). The Worker also checks the request's `Origin` header and
> the optional `X-Proxy-Key` header before calling Brevo, and it builds
> the email HTML itself from fixed values (email/name/passcode/time) —
> the browser can never send arbitrary email content through it.

Until you fill in a real `BREVO_PROXY_URL`, requesting an OTP will fail
and you'll see the "Couldn't send OTP" popup — that's expected and
confirms the flow is wired up correctly.

> This project intentionally uses a serverless Worker instead of a
> traditional always-on backend, since the whole app is static
> HTML/CSS/JS with no server of its own. The `requestOtp()` /
> `verifyOtp()` functions in `js/auth.js` are still written so you can
> swap in any other backend/API with minimal changes if you prefer.

## 🔒 Security note

This is a **front-end demo/capstone project** — the session and OTP are
stored in the browser (`localStorage` / `sessionStorage`), not validated
by a server, so this is **not production-grade security**. It's designed
to demonstrate the full 2FA *user flow and UX* end-to-end. For a real
deployment, OTP generation/verification and session tokens must be handled
server-side.

## Customizing

- Sample library data lives in `js/data.js` (`DEFAULT_BOOKS` /
  `DEFAULT_RECORDS`), along with the seed login account (`DEFAULT_USERS`).
  Accounts created via `signup.html` are stored the same way, under the
  `lms-users` localStorage key.
- Colors and fonts are CSS custom properties at the top of
  `css/style.css` (`:root { --forest: ...; --gold: ...; }`) — change those
  to re-theme the entire app in one place.
- Add a new genre by adding it to the `GENRES` array in `js/data.js`.
- Session length and OTP expiry/cooldown timers are configurable constants
  near the top of `js/auth.js` (`SESSION_TTL_MS`, `OTP_TTL_MS`,
  `RESEND_COOLDOWN_MS`).
