![OhoMed — Scan it. Hear it. Understand it.](docs/assets/cover.png)

# OhoMed

![Status: Started](https://img.shields.io/badge/Status-Started-1F6B4C?style=flat-square)

**Scan it. Hear it. Understand it.**

OhoMed is an accessible, voice-and-touch medicine companion built with **Sarvam AI** for a progressive rural India (created for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon)). Scan or upload a medicine pack or prescription, answer a quick visual confirmation question, and hear verified product information and directions in your own language.

> **Prototype notice:** The current prototype uses fictional medicine samples and simulated review states only, and is not a substitute for professional medical or pharmacist advice. For real-world Indian medicine coverage, the architecture is designed to pair **NRCeS Common Drug Codes for India (CDCI)** / **ABDM Drug Registry** (brand & generic identity) with **openFDA / DailyMed / NFI-verified** ingredient leaflets.

## The Problem

Across rural India, many patients and caregivers struggle to recognize their medicines and take the right dose safely:

- **Stamped paper slips:** Local pharmacies often hand out medicine strips with a small stamped paper slip on the back, leaving people to interpret dosing from faint or incomplete notes.
- **Unreadable prescriptions:** Printed and handwritten prescriptions are often in English or medical shorthand that patients cannot easily read or understand.
- **Language & literacy barriers:** Most medicine labels and leaflets are not available in spoken local Indian languages.

## What OhoMed Solves

Most households across India already have access to a smartphone. OhoMed turns that phone into a calm, no-login web companion that works through **camera, touch, and voice** using a 4-step safety-first flow:

1. **Scan the medicine first:** Capture or upload a photo of the medicine pack or blister strip.
2. **Add the prescription (or scan both together):** If the pack scan isn't enough, upload the printed or handwritten prescription—or scan both the medicine and prescription together—so **Sarvam Document AI** can extract all available details.
3. **Guided follow-up questions:** If neither scan retrieves complete information, OhoMed asks a few simple visual/context questions and combines your answers with partial clues from the scan to provide a clearly labeled approximate explanation.
4. **Safe doctor or pharmacy handoff:** If a reliable answer still cannot be reached after all three steps, OhoMed stops and advises you to show the medicine and prescription to a nearby doctor or pharmacist—so medicines are never consumed wrongly.

Under the hood, **Sarvam 105B**, **Sarvam Translate**, **Saaras**, and **Bulbul** (server-side) organize verified medicine facts and speak them aloud in Indian languages with Listen, Pause, and Slower replay controls.

## Repository Structure

```text
├── apps/
│   ├── client/          # Expo + React Native Web (Expo Router, static web export)
│   ├── api/             # Node.js + TypeScript + Zod API
│   └── worker/          # Async background job worker scaffold
└── packages/
    ├── contracts/       # Shared Zod schemas and language capability flags
    └── domain/          # Pure safety/decision rules & sample catalogue
```

## Quick Start

```bash
# Install dependencies
npm install

# Run unit tests & type checks
npm test
npm run typecheck

# Start the API (port 4000) and Expo Web client (port 8081)
npm run dev:api
npm run dev:client
```
