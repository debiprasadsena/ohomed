![OhoMed — Scan it. Hear it. Understand it.](apps/client/public/og-image.png)

# OhoMed

**Scan it. Hear it. Understand it.**

OhoMed is an accessible, voice-and-touch medicine companion built with **Sarvam AI** for a progressive rural India (created for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)). Scan the printed side of a medicine pack and hear the result in your language. The camera asks for another view when the label is incomplete.

The current catalogue release contains **150 brand records, 85 ingredient monographs and 120 OCR aliases**. This is an expanded starter catalogue, not a complete list of India's essential medicines. Match accuracy, medical content and translations require review before clinical use. The app does not contain the licensed CDSCO dataset.

## Current catalogue release

- Added a final batch of reviewed, high-use Indian brand mappings, including Dolo 500, ParaCIP 500, IBUgesic 400, OCid 20, Telsartan 40, Telartan 40, Amlodac 5, Glycomet 500, Eltroxin 50 and Thyrox 50.
- Brand aliases normalize common OCR variations such as missing hyphens, spacing, casing and strength formatting.
- New entries reuse reviewed ingredient monographs and preserve the printed strength and formulation required for a match.
- Run `npm run catalog:import` after editing `scripts/data/indian-common-medicines.json` to regenerate the typed catalogue.
- The catalogue remains intentionally smaller than the National List of Essential Medicines; future additions will be reviewed in batches with source references.

Release verification: **97 automated tests passed**, type checks passed, and both the Vercel API and production web builds completed successfully.

See the [change log](CHANGELOG.md) for updates since the last push and the results of the label comparison.

## Pack scanner configuration

- Real photos require a server-side `SARVAM_API_KEY`. The demo samples remain available offline from the provider.
- Run `npm run catalog:import` after adding checked records to `scripts/data/indian-common-medicines.json`. Preserve the source revision for each strength and formulation.
- `node --import tsx scripts/build-prompts.ts` generates missing camera clips with Sarvam credits. The 66 bundled files cover six prompts per language. Replace the corresponding clips when changing prompt text or speaker.
- On browsers with BarcodeDetector, optional `OHOMED_GTIN_MAP` accepts a JSON object mapping reviewed GTINs to current catalogue IDs. The default is empty. A conflict blocks identification. The camera discards other QR fields and never visits scanned URLs.
- `SCAN_METRICS=1` logs process-local outcome counts without labels or photos. Scan follow-ups expire after five minutes. Session tokens contain signed scan data and should be treated as sensitive.

## Voice questions and documents

After a pack match, tap the microphone to ask about the current medicine. Saaras v4 transcribes mixed-language speech with catalogue keyterms. Prism chooses a bounded topic. The API reads general uses, precautions or side effects from the current record. Unclear speech prompts clarification and personal dosing requests route to professional advice. No voice answer can change a pack match. The microphone records one turn at a time.

Prescription scans display unverified text in page and block order. Check it against the original. Automatic speech plays a caution. Tapping Listen requests private playback of the transcription in its original wording. Partial document results and oversized PDFs require another upload.

Run `OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test` to exercise API handlers without a localhost listener. Run `node --import tsx scripts/benchmark-speech.ts` only for live benchmarking. It uses Sarvam credits for a public example in all 11 languages. The gap measures first server-side audio availability after localized screen data is ready, excluding capture, recognition, browser buffering and speaker output.

## The Problem

Across rural India, many patients and caregivers struggle to recognize their medicines and take the right dose safely:

- **Stamped paper slips:** Local pharmacies often hand out medicine strips with a small stamped paper slip on the back, leaving people to interpret dosing from faint or incomplete notes.
- **Unreadable prescriptions:** Printed and handwritten prescriptions are often in English or medical shorthand that patients cannot easily read or understand.
- **Language & literacy barriers:** Most medicine labels and leaflets are not available in spoken local Indian languages.

## What OhoMed Solves

Most households across India already have access to a smartphone. OhoMed turns that phone into a calm, no-login PWA companion that works through **camera, touch, and voice** in **11 languages** (English + Hindi, Odia, Malayalam, Kannada, Telugu, Tamil, Marathi, Bengali, Gujarati, and Punjabi):

1. **Dual Medicine & Prescription Scanners:**
   - **Medicine strip scan** uses the sharpest stable frame and checks for glare. A unique catalogue match requires a printed brand, form and matching ingredient amounts. Pack scans withhold dosing instructions.
   - **Prescription & PDF Scan (Sarvam Document AI `/doc-ai/v1`):** Full-screen camera with Adobe Scan-style auto-crop and ink contrast clean-up, plus native multi-page **PDF** upload support.
2. **Guided recapture** keeps the camera open for up to three views of one strip. Demos retain their interactive choices.
3. **Local-language speech** streams Bulbul v4 Flash MP3 over HTTP. Browsers without MP3 MediaSource support play the same voice after download. Reusable clips share a bounded process-local cache.
4. **Safe Pharmacist / ASHA Handoff:** If strength or identity still cannot be confirmed safely, OhoMed stops and advises checking with a nearby pharmacist or ASHA worker.

## App Screens

| Language Picker | Home (Medicine & Rx) | Native Script (Odia) | Verified Result & Voice |
| :---: | :---: | :---: | :---: |
| ![Choose native language](docs/assets/screen-language.png) | ![Home screen with dual Medicine and Prescription scanners](docs/assets/screen-home.png) | ![Odia native script Home UI](docs/assets/screen-home-odia.png) | ![Verified medicine details with Listen and Slower voice controls](docs/assets/screen-result.png) |
| *11 Indian languages with progressive wheel picker* | *Dual Medicine & Prescription scanners + PDF/photo upload* | *Instant native-script UI & voice switching (Odia shown)* | *Verified ingredients, directions, limits & spoken guidance* |

## Repository Structure

```text
├── apps/
│   ├── client/          # Vite + React + TypeScript PWA (PDF.js, auto-crop, voice)
│   ├── api/             # Node.js + TypeScript + Zod API (Vercel-ready bundle in api/index.mjs)
│   └── worker/          # Async background job worker scaffold
└── packages/
    ├── contracts/       # Shared Zod schemas, language capability flags & 11-language UI strings
    └── domain/          # Pure safety/decision rules & Indian medicine catalogue
```

## Developer Guide

### Prerequisites

- Node.js 22 or newer
- npm with workspace support
- A Sarvam API key for live camera, document and speech requests

Copy the required environment values into your local shell or `.env` file. Keep `SARVAM_API_KEY` server-side; never expose it in the client bundle.

### Useful commands

```bash
# Install dependencies
npm install

# Start development servers
npm run dev:api       # API on http://localhost:4000
npm run dev:client    # Vite client on http://localhost:5173

# Validate changes
npm run typecheck
OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test

# Build production artifacts
npm run build:api:vercel
npm run build:web
```

### Medicine catalogue workflow

1. Add only reviewed records to `scripts/data/indian-common-medicines.json`.
2. Include the exact printed brand, ingredient strength, formulation, manufacturer, aliases and source revision.
3. Run `npm run catalog:import` to regenerate `packages/domain/src/brands.ts` and `packages/domain/src/monographs.ts`.
4. Add recognition coverage in `packages/domain/src/pack.test.ts` for each new label pattern.
5. Run type checks, the full test suite and both production builds before release.

The scanner requires matching printed evidence for the brand, formulation, ingredients and amounts. Do not add a brand-only shortcut, personal dosing advice or an unverified prescription mapping. Unclear scans should remain unresolved and route to a pharmacist or ASHA worker.

### Sarvam integrations

- **Saaras** handles mixed-language speech-to-text for voice questions.
- **Prism** constrains medicine follow-up questions to safe supported topics.
- **Document AI** extracts prescription and document text while preserving page/block order.
- **Bulbul v4 Flash** produces localized speech; the client can stream supported MP3 responses and fall back to buffered playback.
- `node --import tsx scripts/build-prompts.ts` regenerates missing localized camera prompts and uses Sarvam credits.

### Important environment and runtime notes

- `SARVAM_API_KEY` is required for real Sarvam requests.
- `OHOMED_TEST_TRANSPORT=memory` runs API tests without a localhost transport.
- `OHOMED_GTIN_MAP` is optional JSON for reviewed GTIN-to-catalogue mappings; barcode conflicts block identification.
- `SCAN_METRICS=1` enables process-local outcome counters without storing photos or medicine names.
- Scan follow-up sessions expire after five minutes, and signed session tokens should be treated as sensitive.

### Safety and scope

OhoMed provides general product information and spoken navigation. It does not diagnose, prescribe, calculate a personal dose or replace a clinician, pharmacist or ASHA worker. Prescription text is shown as unverified and must be checked against the original document. The catalogue is an expanding prototype and does not contain the licensed CDSCO dataset.

## Quick Start

```bash
# Install dependencies
npm install

# Run unit tests & type checks
npm test
npm run typecheck

# Start the API (port 4000) and Vite web client (port 5173)
npm run dev:api
npm run dev:client

# Build Vercel API bundle & production web assets
npm run build:api:vercel
npm run build:web
```
