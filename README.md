[![OhoMed — Scan it. Hear it. Understand it. Watch the demo](apps/client/public/og-image.png)](https://drive.google.com/file/d/1M3v6TB318X0D1xeLGtvcFYUzAtco5VOw/view?usp=drive_link)

# OhoMed

**[Open OhoMed](https://ohomed.debiprasadsena.com)** · **[▶ Watch the demo](#demo)** · [Quick start](#quick-start)

OhoMed helps people read a medicine strip or prescription and ask questions in their own language. Scan with a phone, tap a topic or speak, and hear the answer aloud.

**11 languages · 200 medicine products · Voice and touch · No sign-in**

Built by [Debiprasad Sena](https://debiprasadsena.com) for the [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon).

## Demo

https://github.com/user-attachments/assets/171d9f8f-0a53-4e90-993c-13a69133db45

[Watch the full-quality demo on Google Drive (1080p, 1:46)](https://drive.google.com/file/d/1M3v6TB318X0D1xeLGtvcFYUzAtco5VOw/view?usp=drive_link)

## Why OhoMed?

A caregiver in rural India brings home a cut strip of tablets. The name is partly missing, the remaining print is in English, and the person taking the medicine speaks Hindi. Reading the visible words aloud still leaves a question unanswered. Is there enough information to tell which medicine this is?

OhoMed checks what the packaging actually shows. It can ask for another view, explain a confirmed catalogue match in a familiar language, or say what it couldn't verify.

## Try it in 30 seconds

[Open the app](https://ohomed.debiprasadsena.com), choose English and tap **Try a sample**. If you're using an earlier version, look under **Upload photo or PDF**. These examples use fictional data and require no camera or personal documents.

1. **Clear strip (FictiRelief 500)** — Tap **Ingredients** to see what the pack contains. Switch to another language and explore the same result.
2. **Look-alike conflict (500 vs 850)** — See what happens when the pack strength disagrees with the prescription. OhoMed flags the mismatch and recommends a pharmacist or doctor check both.
3. **Handwritten prescription** — Tap **Medicines** to hear that section aloud. Choose **View full result** to read silently.

| Start a scan · English | Ask about a medicine · Hindi | Review a prescription · Hindi |
| :---: | :---: | :---: |
| <img src="docs/assets/screen-home.png" width="220" alt="Home screen with camera, upload and sample options"> | <img src="docs/assets/screen-medicine-question-hi.png" width="220" alt="Hindi topic buttons and voice input for a fictional medicine"> | <img src="docs/assets/screen-prescription-hi.png" width="220" alt="Hindi options for reviewing a fictional prescription"> |

## What happens during a real scan?

**A cut strip.** OhoMed can combine evidence from up to three views of the same pack. Each view contributing ingredient details must show the same complete brand. A match requires the printed brand, dosage form, ingredients and strengths to agree. A loose pill's appearance or a barcode alone cannot establish its identity.

**A voice question.** After a match, ask “यह दवा किस काम आती है?” (“What is this medicine used for?”). You can interrupt playback to ask a follow-up, replay a previous answer, or use the on-screen topics without speaking. A spoken guess cannot change the pack match.

**A prescription.** Take a photo or upload a PDF. OhoMed groups readable lines into medicines, lab tests and instructions. Check the original for exact wording, dates and anything unclear. Tapping a topic reads that section aloud. Choose **View full result** for silent reading.

Supported languages include Bengali, English, Gujarati, Hindi, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil and Telugu.

## How OhoMed uses Sarvam AI

| Sarvam product | Role in the app |
| --- | --- |
| Document AI | Extracts text from prescriptions and PDFs. |
| Saaras | Transcribes spoken questions, including mixed-language speech. |
| Prism | Classifies the question so the app can select a supported topic. |
| Sarvam Chat | Extracts structured information and helps phrase answers using the available evidence. |
| Sarvam Translate | Translates content into the selected language. |
| Bulbul v4 Flash | Reads prompts and answers aloud. |

The [decision rules](packages/domain/src/decision.ts) and [pack matcher](packages/domain/src/pack.ts) determine whether the evidence supports a product match. Browse the [medicine catalogue](docs/MEDICINE_CATALOGUE.md) to check a particular brand, formulation or source.

## Safety and limits

OhoMed is a hackathon prototype for general medicine information. It cannot diagnose, prescribe or determine a personal dose. Confirm dosing with a doctor or pharmacist.

The starter catalogue counts each distinct brand, strength and form as one product. It covers only a subset of medicines sold in India. Prescription summaries may omit unclear text. Automated tests use simulated responses and do not establish real-world recognition accuracy.

## Quick start

Use Node.js 22 or newer and npm. Run `npm install` from the repository root, then start the API and web client in separate terminals.

```bash
npm run dev:api
```

```bash
npm run dev:client
```

Open [localhost:5173](http://localhost:5173). Fictional samples work without a Sarvam key. For live scans, translation and speech, set `SARVAM_API_KEY` in the root `.env` file before starting the API. Keep the key on the server.

## Explore OhoMed

| Guide | What you'll find |
| --- | --- |
| [Medicine catalogue](docs/MEDICINE_CATALOGUE.md) | Searchable product list, evidence requirements, sources and how to add a medicine |
| [System architecture](docs/SYSTEM_ARCHITECTURE.md) | Scan and voice diagrams, Sarvam integrations and data handling |
| [Developer guide](docs/DEVELOPER_GUIDE.md) | Local setup, API routes, testing, troubleshooting and deployment |
| [Changelog](docs/CHANGELOG.md) | Development milestones, test results and limits of the scan comparison |
