![OhoMed — Scan it. Hear it. Understand it.](docs/assets/cover.png)

# OhoMed

![Status: Building](https://img.shields.io/badge/Status-Started-1F6B4C?style=flat-square)

**Scan it. Hear it. Understand it.**

OhoMed is an accessible, voice-and-touch medicine companion built with **Sarvam AI** for a progressive rural India (created for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)). Scan or upload a medicine pack or prescription, answer a quick visual confirmation question, and hear verified product information and directions in your own language.

> **Catalog & Sources:** The live catalog now includes **135 Indian medicine brands across 81 verified ingredient monographs** (including Dolo 650, Calpol, Zerodol / Zerodol-P / Zerodol-SP / Zerodol-MR / Zerodol-TH, Pan 40, Azithral 500, Montair LC, Augmentin 625, Telma 40, Glycomet-GP, and more) powered by a two-layer **Brand Index + Ingredient Monograph** architecture (`packages/domain/src/brands.ts` & `monographs.ts`), expandable offline via `npm run catalog:import` (`scripts/import-medicines.ts` with openFDA / NFI / CDSCO sources). Alongside interactive demo samples, the architecture is designed to scale with **NRCeS Common Drug Codes for India (CDCI)** / **ABDM Drug Registry** and **openFDA / DailyMed / NFI-verified** ingredient guidance, and is not a substitute for professional medical or pharmacist advice.

## The Problem

Across rural India, many patients and caregivers struggle to recognize their medicines and take the right dose safely:

- **Stamped paper slips:** Local pharmacies often hand out medicine strips with a small stamped paper slip on the back, leaving people to interpret dosing from faint or incomplete notes.
- **Unreadable prescriptions:** Printed and handwritten prescriptions are often in English or medical shorthand that patients cannot easily read or understand.
- **Language & literacy barriers:** Most medicine labels and leaflets are not available in spoken local Indian languages.

## What OhoMed Solves

Most households across India already have access to a smartphone. OhoMed turns that phone into a calm, no-login PWA companion that works through **camera, touch, and voice** in **11 languages** (English + Hindi, Odia, Malayalam, Kannada, Telugu, Tamil, Marathi, Bengali, Gujarati, and Punjabi):

1. **Dual Medicine & Prescription Scanners:**
   - **Medicine Strip Scan (`gemma4`):** Guides you with a spoken local-language prompt, crops to the frame, rejects blurry or non-medicine photos, normalizes units (`0.5 g = 500 mg`, `1000 mcg = 1 mg`), and never auto-selects—requiring user confirmation across up to 3 matches, with OTC dosage shown only when composition, strength, and form all match.
   - **Prescription & PDF Scan (Sarvam Document AI `/doc-ai/v1`):** Full-screen camera with Adobe Scan-style auto-crop and ink contrast clean-up, plus native multi-page **PDF** upload support.
2. **Voice-First Clarification (`saaras:v3`):** If a strip is cut or partially readable, OhoMed asks for the back side, prescription, or a quick spoken clue—matching spoken choices and symptoms in your native language.
3. **Natural Local Voice (`bulbul:v4-flash` & Sarvam Translate):** Speaks medicine details, prescription directions, and camera guidance aloud in local Indian voices with Listen, Pause, and Slower replay controls.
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
