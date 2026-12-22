# Clothing Rental Software

Modern, responsive clothing rental showroom management prototype — configurable for any rental business via Settings (business name, location, branding).

## Features
- **Dashboard:** KPI cards, monthly rental revenue & inventory mix charts, recent bookings, return reminders, and live activity feed.
- **Inventory Management:** 16 preloaded garments with studio photography, search/filters, grid/table views, add/edit/archive/delete, multi-photo upload, auto-generated Garment IDs & QR tokens.
- **QR Tracking & Hang-Tag Studio:** Genuine scannable QR codes (`qrcode.react`) linking to garment detail pages, live camera QR scanner (`html5-qrcode`) with manual ID fallback, printable 3-column hang-tags, bulk printing, disable/enable tags, and lost-tag token revocation & regeneration.
- **10-Step Showroom Booking Wizard:** Customer & garment selection, automatic overlap conflict detection, pricing/deposit/advance calculation, booking statuses, and printable receipt with QR code.
- **Customers, Returns & Issue, Cleaning & Maintenance, Reports & Settings:** Full CRM & payment ledger, handover/return inspection with photo uploads & late/damage fees, 6-stage care pipeline, Recharts analytics with CSV export, role switcher, and local storage persistence.

## Getting Started
```bash
npm install
npm run dev
```

To expose on your local Wi-Fi network (for phone/tablet testing):
```bash
npm run dev -- --host 0.0.0.0 --port 5173
```

To create a production build:
```bash
npm run build
```

## Notes
- Frontend prototype persists data in browser `localStorage` (resettable via **Settings → Reset Demo Data**).
- Data models and storage layer (`src/types/index.ts`, `src/services/storage.ts`, `src/context/StoreContext.tsx`) are structured for straightforward integration with a Laravel REST API + MySQL database.
