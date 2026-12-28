![OhoMed — Scan it. Hear it. Understand it.](apps/client/public/og-image.png)

# OhoMed

**Scan it. Hear it. Understand it.**

OhoMed is an accessible, voice-and-touch medicine companion built with **Sarvam AI** for a progressive rural India (created for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)). Scan a medicine pack or prescription, then ask a question in your language or tap a topic. The camera asks for another view when the label is incomplete.

The current catalogue contains **200 branded medicine products**. This is the number of distinct brand-strength-form records that OhoMed can try to recognise; it is not a count of every medicine sold in India or a market-share ranking. Several brands can share one ingredient monograph. The catalogue is an expanding starter set, not a complete list of India's essential medicines.

## Services and APIs used

- **[Sarvam AI](https://www.sarvam.ai/)** — the main AI service. OhoMed uses Sarvam Document AI for prescription/PDF OCR, Saaras speech-to-text for mixed-language voice questions, Sarvam chat models for bounded extraction and answer generation, Prism for topic safety classification, Bulbul v4 Flash for localized speech, and Sarvam Translate for language translation. These requests use the server-side `SARVAM_API_KEY`.
- **[openFDA Drug Label API](https://open.fda.gov/apis/drug/label/)** — optional catalogue-enrichment verification when running `npm run catalog:import -- --fetch-fda`; it is not required at runtime and does not identify a medicine from a photo.
- **Browser platform APIs** — camera and microphone capture, audio playback, file/PDF upload, and optional `BarcodeDetector` support. These run on the user’s device; no separate camera or barcode vendor is used.
- **[PDF.js](https://mozilla.github.io/pdf.js/)** — local PDF rendering and page extraction in the prescription/PDF scanner.
- **[Google Fonts](https://fonts.google.com/)** — Plus Jakarta Sans typography loaded by the web client.
- **[Google Maps](https://maps.google.com/)** — the “find a nearby pharmacy” link opens a Maps search; OhoMed does not call the Maps API or store location data.
- **[Vercel](https://vercel.com/)** — supported deployment target for the bundled API; local development and tests do not depend on Vercel.

Medicine data is reviewed from official manufacturer lists, CDSCO/NLEM and Jan Aushadhi references, and pharmacy listings for exact strengths. Those are catalogue sources, not runtime services.

## Cut strips and incomplete labels

For a cut blister, OhoMed checks the complete printed brand, dosage form and every ingredient with its strength. Separate views can contribute composition lines only when each carries the same complete brand. Conflicting evidence blocks a match. A fragment, tablet appearance, manufacturer or barcode cannot confirm a product by itself. The scanner can quote a single legible ingredient and amount without identifying the medicine. “That’s all I have” ends a cut-strip scan early. Loose pills require their original packaging.

When an unlisted label is readable, the user can choose to save its name in the current browser tab. The review list contains names only. Download the JSON before closing the tab. Clear saved names on shared phones and treat downloads as sensitive. No report is uploaded automatically.

Run `npm run --silent catalog:review -- report1.json report2.json` on consented exports. This lists names by number of reporting files and flags similar names for review. It never changes the catalogue. Verify exact brand, formulation, strength, release type and source with a pharmacist before importing. Never use lookalike results as substitutions.

## Current catalogue release

- The generated catalogue contains **200 brand records, 93 ingredient monographs and 182 OCR aliases**.
- It covers tablets, capsules, syrups and other liquids, drops, inhalers, injections, creams, ointments and sachets.
- The latest batch adds common cough liquids such as Grilinctus, Grilinctus-DX, Grilinctus-BM, Grilinctus-LS, Corex DX, Asthakind, Ascoril-D and Ambrodil variants.
- Brand aliases normalize common OCR variations such as missing hyphens, spacing, casing and strength formatting.
- New entries preserve the printed strength and formulation required for a match; unclear labels remain unresolved and route to a pharmacist or ASHA worker.
- Run `npm run catalog:import` after editing `scripts/data/indian-common-medicines.json` to regenerate the typed catalogue.

### Data sources and provenance

Every seed record keeps a `sourceRevision` link. The catalogue uses official manufacturer product lists and labels where available, including [Sun Pharma](https://sunpharma.com/wp-content/uploads/2021/04/INDIA-BUSINESS-product-List-1.pdf), [Cipla](https://www.cipla.com/generic-product-list), [Mankind](https://www.mankindpharma.com/wp-content/uploads/2024/12/Product-List-1.pdf), [IPCA](https://ipca.com/wp-content/pdf/Product-List-for-Medical-Professionals.pdf), [Franco-Indian](https://www.francoindian.com/products/grilinctus.htm), [Pfizer/Corex](https://labeling.pfizer.com/ShowLabeling.aspx?id=14886), and [Glenmark](https://rb.indianrailways.gov.in/public/ourOrganization/public/pdf/Glenmark%20Pharmaceuticals%20Ltd_c4bd1e13_1761619971409.pdf). Exact strengths may also be cross-checked against pharmacy listings. [CDSCO's NLEM 2022](https://cdsco.gov.in/opencms/opencms/en/consumer/Essential-Medicines/) and [Jan Aushadhi's product list](https://janaushadhi.gov.in/) are reference sources for generic medicines, not brand-popularity rankings.

Sources support catalogue review and provenance; they do not make OhoMed a licensed CDSCO database or guarantee that every product is currently stocked in every location.

Automated checks use simulated recognition and speech responses. They do not measure accuracy on real packaging.

See the [change log](CHANGELOG.md) for updates since the last push and the results of the label comparison.

## Pack scanner configuration

- Real photos require a server-side `SARVAM_API_KEY`. The demo samples remain available offline from the provider.
- Run `npm run catalog:import` after adding checked records to `scripts/data/indian-common-medicines.json`. Preserve the source revision for each strength and formulation.
- `node --import tsx scripts/build-prompts.ts` generates missing camera clips with Sarvam credits. The 66 bundled files cover six prompts per language. Replace the corresponding clips when changing prompt text or speaker.
- On browsers with BarcodeDetector, optional `OHOMED_GTIN_MAP` accepts a JSON object mapping reviewed GTINs to current catalogue IDs. The default is empty. A conflict blocks identification. The camera discards other QR fields and never visits scanned URLs.
- `SCAN_METRICS=1` logs process-local outcome counts without labels or photos. Scan follow-ups expire after five minutes. Session tokens contain signed scan data and should be treated as sensitive.

## Voice questions and documents

After a successful scan, OhoMed asks what you want to know. Tap a topic, choose **Ask by voice**, or open **View full result**. The microphone records one question at a time. Pause to submit or tap **Send**. The message icon opens the conversation history, where you can replay a specific answer.

**Adult fever information (English).** After a pack or prescription scan, ask “What medicines are commonly used for fever in adults?” Tap **Explore medicines** to open the ingredient list, then select an ingredient for uses and precautions. Prescription playback remains opt-in. This feature uses a limited set of general phrases and two fixed summaries tied to catalogue revisions in `packages/domain/src/feverGuide.ts`. It does not assess personal suitability, check combinations with a scan, or provide doses. The summaries need clinical review before release.

**Medicine packs.** Ask about uses, side effects, ingredients or precautions. Saaras v4 transcribes mixed-language questions with catalogue keyterms. Prism selects a supported topic, and the API uses the matched record to answer. You can interrupt playback to ask a follow-up. Unclear speech prompts clarification, and personal dosing questions route to professional advice. Voice questions cannot change the pack match.

**Prescriptions.** The summary groups selected lines under medicines, lab tests and instructions. It can omit unclear text and dates from test lines. Check the original document for the complete wording and timing. Answers stay silent until you choose **Read aloud** or a playback icon. Use headphones or listen in private.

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

<table>
  <tr>
    <td align="center" width="33%">
      <strong>English Home</strong><br>
      <img src="docs/assets/screen-home.png" alt="English home screen with medicine, prescription, and photo or PDF upload options" width="200"><br>
      <em>Choose a medicine scan, prescription scan, or upload a photo or PDF.</em>
    </td>
    <td align="center" width="33%">
      <strong>Hindi Home</strong><br>
      <img src="docs/assets/screen-home-hindi.png" alt="Hindi home screen with medicine, prescription, and photo or PDF upload options" width="200"><br>
      <em>The same scan choices localized in Hindi.</em>
    </td>
    <td align="center" width="33%">
      <strong>Medicine Questions (English)</strong><br>
      <img src="docs/assets/screen-medicine-question.png" alt="English medicine question screen with topic choices and voice input" width="200"><br>
      <em>Choose a topic, ask by voice, or open the full result.</em>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <strong>Medicine Questions (Hindi)</strong><br>
      <img src="docs/assets/screen-medicine-question-hi.png" alt="Hindi medicine question screen with localized topic choices and voice input" width="200"><br>
      <em>Medicine topics and voice input are available in Hindi.</em>
    </td>
    <td align="center" width="33%">
      <strong>Spoken Answer (English)</strong><br>
      <img src="docs/assets/screen-medicine-answer.png" alt="Spoken medicine answer in English with controls to interrupt, ask another question, or open the conversation" width="200"><br>
      <em>OhoMed reads the answer aloud and lets the user continue with another question.</em>
    </td>
    <td align="center" width="33%">
      <strong>Spoken Answer (Hindi)</strong><br>
      <img src="docs/assets/screen-medicine-answer-hi.png" alt="Hindi spoken medicine answer with controls to ask again or open the conversation" width="200"><br>
      <em>The answer and follow-up controls are shown in Hindi.</em>
    </td>
  </tr>
</table>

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

For a newcomer-focused walkthrough of environment setup, API routes, deployment, troubleshooting and contribution checks, see the [OhoMed developer guide](docs/DEVELOPER_GUIDE.md).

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
