# OhoMed developer guide

This guide is for someone who is new to the repository and wants to run, test, extend or deploy OhoMed.

## 1. Prerequisites

- Node.js 22 or newer
- npm with workspace support
- A Sarvam API key for live OCR, voice questions, translation and speech

Install dependencies from the repository root:

```bash
npm install
```

## 2. Environment

Keep secrets in a local `.env` file or the deployment provider’s secret store. Never commit API keys.

```bash
SARVAM_API_KEY=your_server_side_key
SARVAM_API_BASE_URL=https://api.sarvam.ai   # optional
VITE_API_ORIGIN=http://localhost:4000        # optional for a separate client/API origin
OHOMED_GTIN_MAP={}                           # optional reviewed barcode mappings
SCAN_METRICS=0                               # optional process-local counters
```

Without `SARVAM_API_KEY`, the offline demo samples, local catalogue and unit tests still work, but real OCR and live voice features are unavailable.

## 3. Run locally

Use two terminals from the repository root:

```bash
npm run dev:api       # API on http://localhost:4000
npm run dev:client    # web client on http://localhost:5173
```

Open `http://localhost:5173`. Camera and microphone access generally require localhost or HTTPS.

## 4. Important API routes

The API is implemented in `apps/api/src/server.ts` and is also bundled for Vercel.

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | Health and Sarvam configuration status |
| GET | `/api/samples` | Offline fictional demo samples |
| GET | `/api/i18n/:locale` | Localized UI strings |
| POST | `/api/scans` | Create a pack or prescription scan session |
| GET | `/api/scans/:scanId` | Read the current scan decision/result |
| POST | `/api/scans/:scanId/answers` | Submit a clarification answer |
| POST | `/api/scans/:scanId/voice-answer` | Submit a spoken clarification/question |
| POST | `/api/scans/:scanId/prescription` | Attach a prescription image or sample |
| POST | `/api/tts` | Request localized speech for bounded text |
| POST | `/api/results/:scanId/playback` | Authorize playback of a result section |
| POST | `/api/items/:itemId/reviews` | Prototype review decision endpoint |
| DELETE | `/api/sessions/:scanId` | Revoke a scan session |

Requests that create or change a session require the consent and revision fields defined in `packages/contracts`. Session tokens are sensitive and expire.

## 5. External services

- **Sarvam AI:** Document AI OCR, Saaras speech-to-text, chat models, Prism topic selection, Bulbul v4 Flash text-to-speech and translation.
- **openFDA:** Optional catalogue-label enrichment only, enabled by `npm run catalog:import -- --fetch-fda`.
- **Browser APIs:** Camera, microphone, audio, file upload and optional `BarcodeDetector`.
- **PDF.js:** Local PDF rendering in the prescription scanner.
- **Google Maps:** A link for finding a nearby pharmacy; OhoMed does not call the Maps API.
- **Vercel:** Supported deployment target for the bundled API and web client.

See the README’s [Services and APIs used](../README.md#services-and-apis-used) and [Data sources and provenance](../README.md#data-sources-and-provenance) sections for links and boundaries.

## 6. Catalogue workflow

1. Add only reviewed records to `scripts/data/indian-common-medicines.json`.
2. Include the exact brand, ingredient strengths, formulation, manufacturer, OCR aliases and `sourceRevision`.
3. Run `npm run catalog:import` to regenerate `packages/domain/src/brands.ts` and `packages/domain/src/monographs.ts`.
4. Add recognition coverage in the domain tests.
5. Run type checking, the full test suite and production builds.

The catalogue currently contains 200 brand-strength-form records. A monograph is the shared ingredient/strength/form safety record; an OCR alias is an alternate spelling or label format. Do not add a brand-only shortcut or infer a product from a lookalike name.

## 7. Validate changes

```bash
npm run typecheck
OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test
npm run build:api:vercel
npm run build:web
git diff --check
```

The tests use simulated Sarvam responses and do not measure real-world OCR accuracy on packaging.

## 8. Deploy to Vercel

The repository includes `vercel.json`. The configured build is:

```bash
npm run build:api:vercel && npm run build:web
```

Set `SARVAM_API_KEY` as a server-side Vercel environment variable. Do not expose it as a `VITE_*` variable. After deployment, check `/health` and then test a sample scan before testing real photos.

## 9. Troubleshooting

### The web client cannot reach the API

Confirm both dev servers are running and that `VITE_API_ORIGIN` points to the API origin. The Vite development proxy normally forwards `/api` and `/health` to port 4000.

### Live OCR or voice is unavailable

Check that `SARVAM_API_KEY` is present on the API process, not only in the browser environment. The health response reports whether Sarvam is enabled.

### Camera or microphone permission fails

Use `http://localhost:5173` during local development or HTTPS on a deployed site. Check browser permissions and try the upload fallback.

### A medicine is not identified

The scanner requires printed evidence for the brand, formulation, ingredients and amounts. Check the strip for glare or missing text. Do not substitute a similar name; add the unlisted name to the review queue and verify it with a pharmacist before importing.

### Tests try to open a local port

Use the documented in-memory command:

```bash
OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test
```

## 10. Contribution checklist

Before opening a pull request:

- Explain the user-facing change.
- Include source links for medicine data and exact strengths.
- Add or update tests.
- Run typecheck, tests and both production builds.
- Check `git diff --check`.
- Do not commit `.env`, API keys, patient data, photos or unreviewed medicine substitutions.

