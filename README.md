# GST Notice Copilot

Working prototype of **GST Notice Copilot** (Masters India UI) built with React, Vite, Tailwind CSS, React Router, `pdfjs-dist`, `jspdf`, and Vercel serverless functions (`/api/extract` & `/api/draft`).

## Screens & Implemented Features

1. **Notice Inbox (`/`)**
   - Multi-GSTIN summary KPIs (`5` open notices, `3` due this week / `1 overdue`, `₹85.1L` total amount at risk).
   - Filter tabs (`All 7`, `New 3`, `In review 2`, `Replied 2`), GSTIN dropdown filter, and top search bar.
   - Upload any GST notice PDF (`pdfjs-dist` extracts text client-side) or click **Try sample** (`/samples/asmt10_sample.pdf`).
2. **Notice Detail — Summary (`/notice/:id`)**
   - Real PDF viewer powered by `pdfjs-dist` with page navigation and zoom controls (`-` / `+`).
   - AI Summary card with confidence badge (shows `"Please verify these facts"` whenever confidence `< 0.7`).
   - CBIC DIN verification status card; when DIN is not found (e.g., the Gujarat ASMT-10 notice), displays a red warning banner (`"This may not be a genuine notice – verify on the CBIC site before replying"`) and disables **Start reply**.
   - Clickable **Extracted facts** grid — clicking any fact reveals the verbatim `source_quote` from the notice text.
3. **Mismatch Breakdown (`/notice/:id/breakdown`)**
   - Pure JavaScript reconciliation engine (`src/utils/reconcile.js`) matching `purchase_register.json` (63 invoices, GSTIN `27AAKCV4821M1Z6`, FY 2024-25) vs `gstr2b.json` vs `vendor_filings.json` (40 vendors).
   - Classifies every invoice into `Vendor filed nil 3B` (`₹11.8L`), `Vendor filed late` (`₹12.3L`), `Not in GSTR-2B` (`₹9.4L`), or `Our booking error` (`₹4.7L`), with actions `Defend` (`₹24.1L`), `Reverse ITC` (`₹9.6L`), and `Chase vendor` (`₹4.5L` across 12 pending vendors).
   - Interactive reason filter bar & cards, invoice/vendor search, pagination, and CSV export (`Export reconciliation`).
4. **Reply Drafter (`/notice/:id/reply`)**
   - Calls `/api/draft` with only the JS-computed reconciliation summary to generate the Form GST ASMT-11 reply.
   - Editable reply textarea, formatting controls, **Copy**, **Regenerate**, **Add DRC-03 challan** ARN input, and **Download for portal** (exports ASMT-11 PDF + Annexure A CSV).
   - Working **Before you submit** checklist (`2 of 5` live counter), **Request approval** workflow, and **Thumbs up / down** feedback logged to `console` and `localStorage`.

## Architecture: AI Extracts + Drafts, Code Does the Math

- **Client PDF Parsing (`src/utils/pdf.js`)**: `pdfjs-dist` extracts raw text from uploaded PDFs directly in the browser without uploading files externally.
- **Serverless AI Extraction (`/api/extract`)**: Sends extracted notice text to Gemini (`gemini-2.5-flash`) using `process.env.GEMINI_API_KEY` (never exposed to the browser) with a strict JSON-only prompt that forbids inventing numbers or dates (`null` if absent). Falls back to deterministic mock extraction when `GEMINI_API_KEY` is unset.
- **Deterministic JS Reconciliation (`src/utils/reconcile.js`)**: All invoice matching, reason classification, action assignment, and rupee aggregations run in plain JavaScript so totals always equal the notice amount (`₹38,20,000`).
- **Serverless Reply Drafting (`/api/draft`)**: Sends only the verified JS reconciliation summary to Gemini to draft the Form GST ASMT-11 reply using those exact numbers (with automatic mock fallback if `GEMINI_API_KEY` is unset).

## Setup Steps

```bash
# 1. Install dependencies
npm install

# 2. Optional: configure Gemini API key for live AI extraction & drafting
cp .env.example .env
# Add GEMINI_API_KEY=your_key_here to .env

# 3. Verify reconciliation dataset math (63 invoices, 40 vendors, ₹38,20,000)
npm run verify:data

# 4. Run locally
npm run dev
```

## Deploy to Vercel

```bash
npx vercel --prod
```

Set `GEMINI_API_KEY` in your Vercel project environment variables if you want live Gemini responses (otherwise `/api/extract` and `/api/draft` use the built-in mock fallbacks).

## Live URL

- **Production App:** https://assignmentt-tau.vercel.app
- **GitHub Repository:** https://github.com/Ayushishm/gst-notice-copilot
