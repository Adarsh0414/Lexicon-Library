/* =========================================================
   BREVO OTP EMAIL WORKER (Cloudflare Worker)
   =========================================================
   This is the ONLY safe place for your Brevo API key to live.
   Lexicon Library's frontend is a static site (GitHub Pages) —
   it has no server, so it can never hold a secret. This worker
   is a tiny, free, always-on server that does exactly one job:

     1. Receives { email, name, passcode, time, purpose } from
        js/auth.js
     2. Fills those values into the fixed HTML email template
        below (the client never sends HTML — it only sends the
        four values, so it can't inject arbitrary email content)
     3. Calls Brevo's transactional email API using your secret
        API key, which lives only in this Worker's encrypted
        environment — never shipped to the browser
     4. Returns { ok: true } or an error to js/auth.js

   ---- ONE-TIME SETUP ----
   1. Create a free Brevo account: https://www.brevo.com
   2. Verify a sender: Brevo dashboard -> Senders, Domains &
      Dedicated IPs -> add + verify the "from" email you'll use
      below (single sender verification is enough to start).
   3. Get your API key: Brevo dashboard -> Settings -> SMTP & API
      -> API Keys -> Generate a new API key. Copy it.
   4. Create a free Cloudflare account: https://dash.cloudflare.com
   5. Install Wrangler (Cloudflare's CLI) if you don't have it:
        npm install -g wrangler
   6. From this `worker/` folder, log in and deploy:
        wrangler login
        wrangler deploy
      (wrangler.toml in this folder already names the worker
      "lexicon-otp-worker" — deploying gives you a URL like
      https://lexicon-otp-worker.<your-subdomain>.workers.dev)
   7. Set your secrets (never put these in wrangler.toml or git):
        wrangler secret put BREVO_API_KEY
        wrangler secret put SENDER_EMAIL     # the address you verified in step 2
   8. Edit ALLOWED_ORIGIN below to match exactly where your site
      is hosted (e.g. https://adarsh0414.github.io), then deploy
      again with `wrangler deploy`.
   9. Copy the Worker URL from step 6 into js/config.js as
      BREVO_PROXY_URL (see js/config.example.js).

   That's it — requestOtp() in js/auth.js now sends real emails
   through Brevo without ever exposing your API key.
   ========================================================= */

// Only requests from your own site are allowed to trigger a send.
// NOTE: an Origin header can be spoofed by non-browser clients
// (curl, scripts), so this is a basic guardrail against casual
// abuse/bots finding the URL — not a substitute for the shared
// PROXY_SECRET check below, which you should also set.
const ALLOWED_ORIGINS = [
    'http://localhost:8000',
    'https://adarsh0414.github.io'
];

const SENDER_NAME = 'Lexicon Library';

function emailHtml(name, passcode, time) {
    return `<div style="font-family: system-ui, sans-serif, Arial; font-size: 16px; background-color: #fff8f1">
  <div style="max-width: 600px; margin: auto; padding: 16px">
    <a style="text-decoration: none; outline: none" href="https://adarsh0414.github.io/Lexicon-Library/" target="_blank">
      <img
        style="height: 32px; vertical-align: middle"
        height="32px"
        src="https://adarsh0414.github.io/Lexicon-Library/assets/favicon-48.png"
        alt="logo"
      />
    </a>
    <div style="font-family: system-ui, sans-serif, Arial; font-size: 14px">
</div>
    <p>Hello <strong>${name}</strong>,</p>
    <p>Welcome to <strong>Lexicon Library</strong>! We're excited to have you with us.</p>
    <p>
      Your account has been successfully created, and you're now ready to explore all the great features we offer.
    </p>
    <p style="padding-top: 14px; border-top: 1px solid #eaeaea">
    To authenticate, please use the following One Time Password (OTP):
  </p>
    <p style="font-size: 22px"><strong>${passcode}</strong></p>
    <p>This OTP will be valid for 5 minutes till <strong>${time}</strong>.
    <p>
      <p>
    Do not share this OTP with anyone. If you didn't make this request, you can safely ignore this email.<br /><br/>Lexicon Library will never contact you about this email or ask for any login codes by phone call. Beware of phishing scams.
  </p>
      <a
        style="
          display: inline-block;
          text-decoration: none;
          outline: none;
          color: #fff;
          background-color: #fc0038;
          padding: 8px 16px;
          border-radius: 4px;
        "
        href="https://adarsh0414.github.io/Lexicon-Library/"
        target="_blank"
      >
        Visit Lexicon Library!
      </a>
    </p>
    
    <p>Thanks for visiting Lexicon Library!</p>
  </div>
</div>`;
}

function corsHeaders(origin) {
    return {
        'Access-Control-Allow-Origin':
            ALLOWED_ORIGINS.includes(origin) ? origin : 'null',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Proxy-Key',
        'Vary': 'Origin'
    };
}

function json(body, status, origin) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) }
    });
}

// Very small per-worker-instance limiter to blunt casual abuse.
// Cloudflare Workers are stateless across instances/restarts, so
// this is a soft speed bump, not a hard quota — pair it with
// Brevo's own daily sending limits on the free plan for the real backstop.
const recentSends = new Map();
function tooSoon(key, minGapMs) {
    const last = recentSends.get(key);
    const now = Date.now();
    if (last && now - last < minGapMs) return true;
    recentSends.set(key, now);
    return false;
}

export default {
    async fetch(request, env) {
        const origin = request.headers.get('Origin') || '';

        if (request.method === 'OPTIONS') {
            return new Response(null, { headers: corsHeaders(origin) });
        }
        if (request.method !== 'POST') {
            return json({ ok: false, error: 'Method not allowed' }, 405, origin);
        }
        if (!ALLOWED_ORIGINS.includes(origin)) {
            return json({ ok: false, error: 'Origin not allowed' }, 403, origin);
        }
        // Lightweight shared-secret check. Set PROXY_SECRET with
        // `wrangler secret put PROXY_SECRET` and the matching value
        // in js/config.js as BREVO_PROXY_SECRET. Since this file is
        // static and public, treat this as a bot filter, not a real
        // secret.
        if (env.PROXY_SECRET) {
            const supplied = request.headers.get('X-Proxy-Key') || '';
            if (supplied !== env.PROXY_SECRET) {
                return json({ ok: false, error: 'Unauthorized' }, 401, origin);
            }
        }

        let payload;
        try {
            payload = await request.json();
        } catch {
            return json({ ok: false, error: 'Invalid JSON body' }, 400, origin);
        }

        const email = String(payload.email || '').trim().toLowerCase();
        const name = String(payload.name || '').trim().slice(0, 100);
        const passcode = String(payload.passcode || '').trim();
        const time = String(payload.time || '').trim().slice(0, 40);

        if (!/^\S+@\S+\.\S+$/.test(email)) {
            return json({ ok: false, error: 'Invalid email address' }, 400, origin);
        }
        if (!/^\d{4,8}$/.test(passcode)) {
            return json({ ok: false, error: 'Invalid passcode format' }, 400, origin);
        }

        if (tooSoon(email, 20 * 1000)) {
            return json({ ok: false, error: 'Please wait before requesting another code.' }, 429, origin);
        }

        if (!env.BREVO_API_KEY || !env.SENDER_EMAIL) {
            return json({ ok: false, error: 'Worker is not configured (missing secrets).' }, 500, origin);
        }

        const brevoResp = await fetch('https://api.brevo.com/v3/smtp/email', {
            method: 'POST',
            headers: {
                'accept': 'application/json',
                'content-type': 'application/json',
                'api-key': env.BREVO_API_KEY
            },
            body: JSON.stringify({
                sender: { name: SENDER_NAME, email: env.SENDER_EMAIL },
                to: [{ email, name: name || email }],
                subject: `Welcome to Lexicon Library, ${name || 'User'}!`,
                htmlContent: emailHtml(name, passcode, time)
            })
        });

        if (!brevoResp.ok) {
            const detail = await brevoResp.text().catch(() => '');
            console.error('Brevo send failed:', brevoResp.status, detail);
            return json({ ok: false, error: 'Email provider rejected the send.' }, 502, origin);
        }

        return json({ ok: true }, 200, origin);
    }
};
