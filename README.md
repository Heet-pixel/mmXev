# MarketMinds x EquiVerse (website + member login + live market data)

1. Install Node 18+ and MongoDB (local) or use a MongoDB Atlas URI.
2. `npm install`
3. `node server.js`  ->  open http://localhost:3000  (the website loads first)

The website is public and shows live prices (ticker + index card) and the index chart. Nothing else is shown there.
Flow: "Log in" -> email / OTP / password -> privacy policy (once) -> "Dashboard" (full NSE/BSE app, news, movers). Admins use /admin.

Env vars: MONGODB_URI, ADMIN_EMAIL (default heetshah), ADMIN_PASSWORD (default 12312312), PORT,
SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/SMTP_FROM (AWS SES SMTP; without them the OTP prints in the server console),
COOKIE_SECURE=1 behind HTTPS.

The website opens even if MongoDB is down (login resumes once it is reachable).
Numbers always show: live while the market is open, last close when closed, and the last saved snapshot (data/ folder)
if the data provider is unreachable. Source: Yahoo Finance, may be delayed up to ~15 minutes.
marketxverse-dashboard/ is your original client ledger, unchanged and run separately.

## Merged update: SIP / Mutual Funds / Insurance directory + Ice theme

- **New section `#explore`** on the website (nav: "SIP & Insurance"): tabs for SIP, Mutual Funds and Insurance, search by name,
  10 providers per tab, "Official website" and per-provider "Ask on WhatsApp" buttons, a category risk notice and a WhatsApp CTA.
  Footer links such as `/#explore-insurance` open the right tab.
- **Edit the providers** in `site/assets/providers.js` (add / remove / reorder; keep `category` as `sip`, `mutual-funds` or `insurance`).
  Verify every website URL before launch. Descriptions are neutral on purpose (no returns, rankings or "best" claims).
- **Theme:** default is now "Ice" (white + pale glacier blue). The dark theme is still available from the sun/moon button.
  Colours are CSS variables at the top of `site/assets/site.css`.
- **WhatsApp:** one number everywhere (`919370667346`). In JS it is `WA_NUMBER` at the top of `site/assets/site.js`.
- Member pages (`public/`) were re-coloured to match and the login/privacy card no longer overflows on phones.
- Run as before: `npm install` then `node server.js`.

## SEO / search metadata
- Production URL is `https://mmxev.com`. `SITE_URL` may override it, but a missing, non-https or localhost value is ignored, so canonical / Open Graph / JSON-LD / sitemap / robots never contain localhost.
- `/sitemap.xml` lists only public indexable pages (currently `/`; `PUBLIC_PAGES` in `server.js`). `/robots.txt` blocks login, admin, app, privacy and `/api/`, and points to the sitemap.
- Metadata lives in the `<head>` of `site/index.html` (placeholders `%%SITE_URL%%` are filled by the server).
- Render env vars: `SITE_URL=https://mmxev.com`, `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional `COOKIE_SECURE=1` and `SMTP_*`.

## Dark default + MMXEV branding
- **Default theme is now dark.** Light ("Ice") is opt-in from the sun/moon button; the choice is saved in `localStorage` key `mm-theme` and is shared by the website and the member pages (login / privacy / dashboard / admin).
- Top ticker label is now **MM × EV**; the nav brand is the **MMXEV** wordmark image `site/assets/mmxev-logo.png` (cropped from the master logo).
