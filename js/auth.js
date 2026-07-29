/* =========================================================
   AUTHENTICATION + EMAIL OTP MODULE
   =========================================================

   FLOW (fully passwordless — email + one-time code only)
   1. signup.html     -> user enters name + email, an account is
                          created (registerUser), a 6-digit OTP is
                          generated and "sent", then the user is
                          redirected to otp.html
   2. login.html      -> user enters just their email; if it matches
                          a registered account, a 6-digit OTP is
                          generated and "sent", then the user is
                          redirected to otp.html
   3. otp.html        -> user enters the 6-digit code; on success a
                          session flag is stored and the user is sent
                          to index.html. The screen adapts its title
                          and its "back" link depending on whether the
                          code was requested from signup or login.
   4. index/books/records/reports/profile.html -> each calls
                          guardPage() on load; if there's no valid
                          session, the user is bounced back to
                          login.html

   EMAIL DELIVERY (Brevo, via a Cloudflare Worker proxy)
   OTPs are always sent by real email — the code is never shown on
   screen, for privacy. If sending fails for any reason, the user sees
   a popup telling them delivery failed and to request a new code.

   IMPORTANT: this site is static (no backend), and Brevo's API key is
   a secret that must never sit in frontend JS — anyone could view-source
   it and send spam through your account. So the actual Brevo call is
   made by a small Cloudflare Worker (see worker/otp-worker.js), and this
   file just calls that worker's URL. The worker is the only place your
   real Brevo API key ever lives.

   ---- SETUP (do this once) ----
     1. Follow the setup steps at the top of worker/otp-worker.js to
        create your Brevo account + API key and deploy the Cloudflare
        Worker. You'll end up with a worker URL like:
          https://lexicon-otp-worker.<your-subdomain>.workers.dev
     2. Copy js/config.example.js to js/config.js and paste that worker
        URL in as BREVO_PROXY_URL (js/config.js is gitignored, so it
        never gets committed/pushed to GitHub — see README.md).
   ========================================================= */

// Real values live in js/config.js (gitignored — not committed),
// loaded via window.APP_CONFIG. Falls back to placeholders if
// config.js hasn't been created yet, so the app doesn't crash.
const APP_CONFIG = window.APP_CONFIG || {};
const BREVO_PROXY_URL    = APP_CONFIG.BREVO_PROXY_URL    || '';
const BREVO_PROXY_SECRET = APP_CONFIG.BREVO_PROXY_SECRET || '';

const OTP_TTL_MS = 5 * 60 * 1000;      // OTP valid for 5 minutes
const RESEND_COOLDOWN_MS = 45 * 1000;  // 45s before "Resend code" is enabled
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hour session

function generateOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Looks up whether an email belongs to a registered account.
 */
function isRegisteredEmail(email) {
    return !!Store.findUserByEmail(email);
}

/**
 * Creates a new account. Returns { ok, reason? }.
 */
function registerUser(name, email) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    if (!cleanName) return { ok: false, reason: 'Please enter your full name.' };
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return { ok: false, reason: 'Please enter a valid email address.' };
    if (Store.findUserByEmail(cleanEmail)) return { ok: false, reason: 'An account with this email already exists. Please sign in instead.' };

    Store.addUser({
        email: cleanEmail,
        name: cleanName,
        role: 'Member',
        phone: '',
        joinedAt: new Date().toISOString().slice(0, 10)
    });
    return { ok: true, email: cleanEmail };
}

/**
 * Generates an OTP, stores it (with expiry) in sessionStorage, and
 * emails it to the user via Brevo (through the Cloudflare Worker proxy
 * in worker/otp-worker.js). The OTP itself is never returned to the
 * caller and never shown on screen, for privacy.
 * `purpose` is 'login' or 'signup' — otp.html uses it to adapt its
 * heading and its "back" link.
 *
 * Resolves with { email } on success. Rejects on failure (proxy not
 * configured, network error, Brevo rejected the send, etc.) — callers
 * should catch this and show showOtpFailedPopup() rather than
 * displaying the code.
 */
function requestOtp(email, purpose) {
    const otp = generateOtp();
    const record = {
        email,
        otp,
        purpose: purpose || 'login',
        expiresAt: Date.now() + OTP_TTL_MS,
        resendAvailableAt: Date.now() + RESEND_COOLDOWN_MS
    };
    sessionStorage.setItem('lms-pending-otp', JSON.stringify(record));

    if (!BREVO_PROXY_URL) {
        return Promise.reject(new Error('BREVO_PROXY_URL is not configured in js/config.js.'));
    }

    const expiryLabel = new Date(record.expiresAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit'
    });
    const user = Store.findUserByEmail(email);
    const name = user ? user.name : '';

    const headers = { 'Content-Type': 'application/json' };
    if (BREVO_PROXY_SECRET) headers['X-Proxy-Key'] = BREVO_PROXY_SECRET;

    return fetch(BREVO_PROXY_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            email: email,
            name: name,
            passcode: otp,
            time: expiryLabel,
            purpose: record.purpose
        })
    }).then(async (res) => {
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error || `Proxy responded with ${res.status}`);
        }
        return { email };
    }).catch((err) => {
        console.error('Brevo OTP send failed:', err);
        sessionStorage.removeItem('lms-pending-otp');
        throw err;
    });
}

/**
 * Shows a popup telling the user the OTP email failed to send and
 * that they need to request it again. Shared across login.html,
 * signup.html and otp.html — the modal markup is injected on first
 * use so none of those pages need to duplicate it.
 */
function showOtpFailedPopup() {
    let overlay = document.getElementById('otp-fail-modal');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'otp-fail-modal';
        overlay.innerHTML =
            '<div class="modal">' +
                '<h3>Couldn\'t send OTP</h3>' +
                '<p style="color:var(--muted); font-size:14px; line-height:1.6; margin:0;">' +
                    'We couldn\'t email your one-time code. Please check your connection ' +
                    'and request the code again.' +
                '</p>' +
                '<div class="modal-actions">' +
                    '<button class="btn btn-forest" id="otp-fail-ok-btn">OK</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(overlay);
        document.getElementById('otp-fail-ok-btn').addEventListener('click', () => {
            overlay.classList.remove('active');
        });
    }
    overlay.classList.add('active');
}

function getPendingOtp() {
    const raw = sessionStorage.getItem('lms-pending-otp');
    return raw ? JSON.parse(raw) : null;
}

/**
 * Verifies a user-entered code against the pending OTP record.
 * On success, starts an authenticated session.
 */
function verifyOtp(inputCode) {
    const data = getPendingOtp();
    if (!data) return { ok: false, reason: 'No verification code was requested. Please log in again.' };
    if (Date.now() > data.expiresAt) return { ok: false, reason: 'This code has expired. Request a new one.' };
    if (inputCode !== data.otp) return { ok: false, reason: 'Incorrect code. Please check and try again.' };

    sessionStorage.removeItem('lms-pending-otp');
    localStorage.setItem('lms-session', JSON.stringify({
        email: data.email,
        loginAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS
    }));
    return { ok: true };
}

function isAuthed() {
    const raw = localStorage.getItem('lms-session');
    if (!raw) return false;
    try {
        const session = JSON.parse(raw);
        if (Date.now() > session.expiresAt) {
            localStorage.removeItem('lms-session');
            return false;
        }
        return true;
    } catch {
        return false;
    }
}

function currentUserEmail() {
    const raw = localStorage.getItem('lms-session');
    if (!raw) return null;
    try { return JSON.parse(raw).email; } catch { return null; }
}

function logout() {
    localStorage.removeItem('lms-session');
    sessionStorage.removeItem('lms-pending-otp');
    window.location.href = 'login.html';
}

/**
 * Call at the top of every protected page. Redirects to the login
 * screen if there is no valid session.
 */
function guardPage() {
    if (!isAuthed()) {
        window.location.href = 'login.html';
    }
}

/**
 * Call at the top of login.html — if the user already has a valid
 * session, skip straight to the dashboard instead of showing login again.
 */
function redirectIfAuthed() {
    if (isAuthed()) {
        window.location.href = 'index.html';
    }
}
