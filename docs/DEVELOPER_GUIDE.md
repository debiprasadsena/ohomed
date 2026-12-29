# OhoMed developer guide

[OhoMed](../README.md) · [Architecture](SYSTEM_ARCHITECTURE.md) · [Medicine catalogue](MEDICINE_CATALOGUE.md) · [Changelog](CHANGELOG.md)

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

Without `SARVAM_API_KEY`, the fictional sample scenarios, local catalogue and unit tests still work, but real OCR and live voice features are unavailable.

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
| GET | `/api/samples` | Fictional demo samples |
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

Requests that create or change a session require the consent and revision fields defined in `packages/contracts`. Treat signed session tokens as sensitive. Additional pack views have a five-minute window.

## 5. External services

- **[Sarvam AI](https://www.sarvam.ai/)** — the main AI service. OhoMed uses Sarvam Document AI for prescription/PDF OCR, Saaras speech-to-text for mixed-language voice questions, Sarvam chat models for bounded extraction and answer generation, Prism for topic safety classification, Bulbul v4 Flash for localized speech, and Sarvam Translate for language translation. These requests use the server-side `SARVAM_API_KEY`.
- **[openFDA Drug Label API](https://open.fda.gov/apis/drug/label/)** — optional catalogue-enrichment verification when running `npm run catalog:import -- --fetch-fda`; it is not required at runtime and does not identify a medicine from a photo.
- **Browser platform APIs** — camera and microphone capture, audio playback, file/PDF upload, and optional `BarcodeDetector` support. These run on the user’s device; no separate camera or barcode vendor is used.
- **[PDF.js](https://mozilla.github.io/pdf.js/)** — local PDF rendering and page extraction in the prescription/PDF scanner.
- **[Google Fonts](https://fonts.google.com/)** — Plus Jakarta Sans typography loaded by the web client.
- **[Google Maps](https://maps.google.com/)** — the “find a nearby pharmacy” link opens a Maps search; OhoMed does not call the Maps API or store location data.
- **[Vercel](https://vercel.com/)** — supported deployment target for the bundled API; local development and tests do not depend on Vercel.

Medicine data is reviewed from official manufacturer lists, CDSCO/NLEM and Jan Aushadhi references, and pharmacy listings for exact strengths. Those are catalogue sources, not runtime services.

## 6. Catalogue workflow

Read the [medicine catalogue](MEDICINE_CATALOGUE.md) for the full product list, [source references](MEDICINE_CATALOGUE.md#data-sources-and-provenance) and [expansion procedure](MEDICINE_CATALOGUE.md#adding-a-product). The importer merges the seed data into the existing catalogue. Removing a seed entry alone does not remove the runtime record.

Run `npm run catalog:docs` to refresh the table without importing products. A normal `npm run catalog:import` also refreshes it through the npm post-import hook. Inspect the diff before committing.

## 7. Validate changes

```bash
npm run catalog:docs -- --check
npm run typecheck
OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test
npm run build:api:vercel
npm run build:web
git diff --check
```

The tests use simulated Sarvam responses and do not measure real-world OCR accuracy on packaging.

### Browser walkthrough

1. Start with English and select **Try a sample**. Open **Clear strip**, tap **Ingredients**, then change languages. Confirm the sample marker stays visible and the translated buttons fit.
2. Try **Look-alike conflict** and **Retired label**. Both should withhold identification. Close the message and verify that the home screen is usable again.
3. Choose **Handwritten prescription** and tap **Medicines**. Check that the answer waits for a playback request. Asking by voice can start spoken playback, so test with headphones.
4. With the live key configured, test camera permission denial, photo upload, a second view of the same pack, a spoken follow-up and interrupted playback. Use non-personal test material. Record browser, device and language separately from automated results.
5. Simulate an unavailable playback endpoint after a successful topic response. Confirm the answer stays visible and **Listen** retries playback without requesting microphone access.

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

Use `http://localhost:5173` during local development or HTTPS on a deployed site. Check browser permissions. For camera issues, use **Upload photo or PDF**. For microphone issues, tap a topic instead.

### An answer or its audio fails

If a topic request fails, **Try again** repeats the topic. If the text is visible but speech failed, tap **Listen** to retry playback. Check the API key and audio output. Voice turns are held in process memory, so replay can fail after a server restart. Start a new sample or scan if the previous turn is unavailable.

### A medicine is not identified

The scanner requires printed evidence for the brand, formulation, ingredients and amounts. Check the strip for glare or missing text. Do not substitute a similar name; add the unlisted name to the review queue and verify it with a pharmacist before importing.

### Tests try to open a local port

Use the documented in-memory command:

```bash
OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test
```

## 10. Scanner and voice reference

- `node --import tsx scripts/build-prompts.ts` generates missing camera clips with Sarvam credits. The 66 bundled files cover six prompts per language. Replace the corresponding clips when changing prompt text or speaker.
- On browsers with BarcodeDetector, optional `OHOMED_GTIN_MAP` accepts a JSON object mapping reviewed GTINs to current catalogue IDs. The default is empty. A conflict blocks identification. The camera discards other QR fields and never visits scanned URLs.
- `SCAN_METRICS=1` logs process-local outcome counts without labels or photos. Session tokens contain signed scan data and should be treated as sensitive.

### Voice questions and documents

After a successful scan, OhoMed asks what you want to know. Tap a topic, choose **Ask by voice**, or open **View full result**. The microphone records one question at a time. Pause to submit or tap **Send**. The message icon opens the conversation history, where you can replay a specific answer.

**Adult fever information (English).** After a pack or prescription scan, ask “What medicines are commonly used for fever in adults?” Tap **Explore medicines** to open the ingredient list, then select an ingredient for uses and precautions. Spoken questions can trigger spoken replies. This feature uses a limited set of general phrases and two fixed summaries tied to catalogue revisions in `packages/domain/src/feverGuide.ts`. It does not assess personal suitability, check combinations with a scan, or provide doses. The summaries need clinical review before release.

**Medicine packs.** Ask about uses, side effects, ingredients or precautions. Saaras v4 transcribes mixed-language questions with catalogue keyterms. Prism selects a supported topic, and the API uses the matched record to answer. You can interrupt playback to ask a follow-up. Unclear speech prompts clarification, and personal dosing questions route to professional advice. Voice questions cannot change the pack match.

**Prescriptions.** The summary groups selected lines under medicines, lab tests and instructions. It can omit unclear text and dates from test lines. Check the original document for the complete wording and timing. Tapped prescription topics stay silent until you request playback. Asking by voice can start a spoken reply. Use headphones or listen in private.

Run `OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test` to exercise API handlers without a localhost listener. Run `node --import tsx scripts/benchmark-speech.ts` only for live benchmarking. It uses Sarvam credits for a public example in all 11 languages. The gap measures first server-side audio availability after localized screen data is ready, excluding capture, recognition, browser buffering and speaker output.

## 11. Repository structure

```text
├── apps/
│   ├── client/          # Vite + React + TypeScript PWA (PDF.js, auto-crop, voice)
│   ├── api/             # Node.js + TypeScript + Zod API (Vercel-ready bundle in api/index.mjs)
│   └── worker/          # Async background job worker scaffold
└── packages/
    ├── contracts/       # Shared Zod schemas, language capability flags & 11-language UI strings
    └── domain/          # Pure safety/decision rules & Indian medicine catalogue
```

## 12. Contribution checklist

Before opening a pull request:

- Explain the user-facing change.
- Include source links for medicine data and exact strengths.
- Add or update tests.
- Run typecheck, tests and both production builds.
- Check `git diff --check`.
- Do not commit `.env`, API keys, patient data, photos or unreviewed medicine substitutions.

