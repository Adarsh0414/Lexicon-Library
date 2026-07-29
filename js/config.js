/* =========================================================
   LOCAL CONFIG
   =========================================================
   Fill in BREVO_PROXY_URL with your deployed Cloudflare Worker
   URL (see worker/otp-worker.js for the one-time setup steps),
   then just open login.html / signup.html normally — js/auth.js
   reads this from window.APP_CONFIG automatically.
   ========================================================= */

window.APP_CONFIG = {
    // e.g. 'https://lexicon-otp-worker.your-subdomain.workers.dev'
    BREVO_PROXY_URL: 'https://lexicon-otp-worker.lexicon-library-0414.workers.dev',

    // Optional: only needed if you set a PROXY_SECRET on the worker
    // (wrangler secret put PROXY_SECRET). Leave blank otherwise.
    BREVO_PROXY_SECRET: ''
};
