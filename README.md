# Class X Internal Assessment Folios (PWA)

An offline-capable, installable Progressive Web App (PWA) for managing Class X Internal Assessment Folios, Aspirational Component marks, Master Mark Entry, Automatic Mark Distribution, Subject-Wise Marks Adjustment, and A4 Portrait/Landscape PDF printing.

## Features
- **100% Offline Support**: Cached via `service-worker.js` (`ia-folios-v1.0.0`). Works offline after first load.
- **Persistent Local Storage**: Student roster, marks, school/session settings, page margins, and print layouts are saved automatically in `localStorage` and protected with `navigator.storage.persist()`.
- **Backup & Restore**: Export/Import JSON backups and `.xlsx`/`.csv` spreadsheets from **School & Session Settings**.
- **Installable PWA**: Works in standalone window mode on Windows 10/11 (Chrome/Edge) and Android (Chrome).
- **Safe Updates**: Detects new Service Worker versions and prompts with an **Update Now** banner without clearing student data.
- **PDF-like Sheet View & A4 Printing**: Colored headings, seamless print/PDF layout, customizable margins, rows-per-page, and signature spacing.

## Folder Structure
- `index.html` — Main application shell & PWA metadata
- `manifest.json` — Web App Manifest (`standalone`, icons, theme/background colors)
- `service-worker.js` — Offline caching & safe update lifecycle
- `styles.css` — UI, PDF-like sheet view, and `@media print` rules
- `js/state.js` — Student roster, settings, storage, and mark calculations
- `js/print.js` — A4 page layout, margins, preview, and print scaling
- `js/distribution.js` — Automatic mark distribution (with subject relative offsets) & subject-wise adjustment
- `js/modals.js` — Student & school/session settings, JSON backup/restore, Excel import/export
- `js/app.js` — Sheet rendering and keyboard navigation
- `js/pwa.js` — Install button, offline indicator, and Service Worker update manager
- `icons/` — App icons (`72×72` through `512×512`, plus `192×192` and `512×512` maskable)

## How to Host (Required for PWA Installation & Service Worker)
Service Workers and PWA installation require **HTTPS** (or `http://localhost` for local testing).

### Option 1: Static Hosting (Recommended)
Upload the contents of `School_Assessment_PWA/` to any static host:
- **GitHub Pages**: Push to a repository and enable Pages in Settings.
- **Cloudflare Pages / Netlify / Vercel**: Drag-and-drop the folder into the dashboard.

### Option 2: Local Testing
Run any local static server in this folder (for example `npx serve .` or `python -m http.server 8080`) and open `http://localhost:8080` in Chrome or Edge.

## Installing the App
- **Windows 10 / 11 (Chrome or Edge)**: Open the hosted URL, click **📲 Install App** in the top bar (or the install icon in the address bar), and confirm **Install**.
- **Android (Chrome)**: Open the hosted URL, tap **📲 Install App** or the **⋮** menu → **Install app** / **Add to Home screen**.
