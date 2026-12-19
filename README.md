# Goals — Offline-First Planner

A free, local-only, offline-first Progressive Web App (PWA) for connected five-horizon planning (**Daily → Weekly → Monthly → Yearly → Lifetime**), habits, reviews, focus sessions, and insights.

- **100% Free & Local**: No login, no cloud, no ads, no subscriptions, and no backend. Everything is stored locally on your device in IndexedDB.
- **Installable PWA**: Works offline with relative paths (`./`), a precaching service worker, home-screen shortcuts, and icons for Android, desktop, and iOS Safari.
- **Bilingual**: English (LTR) and Urdu (RTL).

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy to GitHub Pages

1. Run `npm run build` — static assets output to `dist/` with relative paths (`base: './'`).
2. Push to GitHub and configure **Settings → Pages → Source: GitHub Actions** to publish `dist/`.
3. Open your HTTPS GitHub Pages URL and tap **Install app** (or **Add to Home Screen** on iOS Safari).

---

Developed by [Grashie Technologix](https://grashietechnologix.com/)
