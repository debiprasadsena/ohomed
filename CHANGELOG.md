# OhoMed change log

## 28 December 2026 · Voice conversations and prescription scanning

Local changes, unreleased.

### What changed

- Added an English adult fever guide to medicine and prescription conversations. The microphone pauses while the user explores ingredients, and private answers still require explicit playback.

- Added a short spoken prompt after a successful scan. Users can tap a topic, ask by voice or open the full result.
- Added a centered waveform, microphone controls, playback interruption and a conversation sheet with replay for individual answers.
- Added ingredient questions and follow-ups tied to the current scan. Prescription answers require an explicit playback action before they are spoken.
- Updated prescription capture to score detail in the writing area. The summary groups medicines, lab tests and instructions, removes duplicate lines and filters dates from test lines.
- Blended the captured image into the header and added a temporary scan confirmation. Home and both voice screens now share the same language selector.

### Verification

All 200 tests passed with `npm test`. Workspace type checks passed. Live voice latency, speaker echo and recognition of handwritten prescriptions still need testing on physical devices.

## 27 December 2026 · Catalogue and onboarding release

This release is included in commit `12d10b3` on `main`.

### What changed

**Medicine catalogue**

- Expanded the catalogue to **200 branded medicine products**, **93 ingredient monographs** and **182 OCR aliases**.
- Added verified brand mappings from Sun Pharma, Cipla, Mankind, IPCA, Franco-Indian, Pfizer/Corex, Glenmark and Aristo product information.
- Added liquid-medicine coverage for common cough products, including Grilinctus, Grilinctus-DX, Grilinctus-BM, Grilinctus-LS, Corex DX, Asthakind, Ascoril-D and Ambrodil variants.
- Preserved exact ingredient strength and dosage form matching; brand-only or lookalike matches remain blocked.

**Documentation and provenance**

- Updated the README to explain the 200-product count, service/API usage, catalogue terminology, source provenance and safety scope.
- Added a developer guide covering environment setup, API routes, deployment, troubleshooting and contribution workflow.
- Recorded manufacturer product lists, CDSCO/NLEM, Jan Aushadhi and pharmacy references through per-record `sourceRevision` links.

**Verification**

- `npm run catalog:import` reports 200 brands and 93 monographs.
- Type checking passes.
- All **160 automated tests** pass with `OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test`.
- `git diff --check` passes.

The catalogue count refers to distinct brand-strength-form records, not unique ingredients, total medicines sold in India, or market share. Real-world OCR accuracy and current stock availability still require field validation.

## 26 December 2026 · Scan guidance snapshot

This snapshot compares the local working tree, including new files, with the last push to `main` at `0ec21fd` on 26 December 2026.

### What improved

**87.4% fewer labels needed another step** in a controlled comparison of 135 synthetic pack labels. The previous version asked the user to confirm every medicine. The current version immediately returned the expected catalogue ID for 118 labels, requested a closer view for 10 and left 7 unresolved.

| Measure | Last push | Current | Change |
| --- | ---: | ---: | ---: |
| Labels requiring another step or outside help | 135 of 135 | 17 of 135 | 87.4% fewer |
| Immediate matches to the expected ID | 0% | 87.4% | +87.4 percentage points |
| Brand records | 135 | 137 | +1.5% |
| Ingredient monographs | 81 | 83 | +2.5% |
| Automated test cases | 19 | 60 | +215.8% |

The label comparison measures how often the decision rules can finish in one step with complete input. It bypasses photos, OCR, network calls and audio. The old version required confirmation by design. The test count measures suite size. Overall app improvement, real-world recognition accuracy and time to audible speech still need separate measurements.

### Changes since the push

**Medicine scanning**

- The camera selects a sharp, stable frame, checks for glare and gives spoken guidance to flip the strip or move closer. Six prompts in each of 11 languages are bundled locally.
- A scan can combine up to three compatible views. A unique match requires printed evidence for the brand, formulation, ingredients and amounts. Conflicts or insufficient evidence block identification. The app can direct the user to a pharmacist without asking them to choose between similar names.
- Added separate Naxdom 250 and Naxdom 500 records and tests for incomplete or conflicting labels. Pack results withhold personal dosing instructions.
- Added optional barcode checks against a configured GTIN map. A barcode alone cannot confirm a medicine.

**Medicine results and playback**

- Guided mode advances through the name, uses, ingredients and precautions as each clip ends. Tap a progress segment or swipe to revisit a section. Read all offers independent playback for each section.
- The compact header limits long names to two lines. The information sheet shows the full name, source and safety reminders.
- Tap the waveform or playback button to pause and resume. The speed control switches between 1× and 0.8× on the device and remembers the choice.
- Speech preparation starts with the medicine identity. The player streams audio where supported and prepares the next section during playback. Other browsers buffer the same native-language clip.

**Questions, documents and sessions**

- Voice questions use Saaras transcription with medicine terms and Prism topic selection. Answers draw from the current record. Unclear questions prompt clarification and personal dosing questions refer users to a professional.
- The listening waveform responds to microphone volume. The main action stops and sends a recording. Closing the question window cancels it.
- Document results preserve page and block order. The app flags unverified text, rejects incomplete results and requires a tap before reading private text aloud.
- Follow-up scans can use a newer signed session revision across server instances. Optional outcome counters exclude photos and medicine names.

### How the comparison was made

1. Use the 135 brand records in `REAL_MEDICINE_CATALOGUE` from `0ec21fd`. This excludes both newly added products from the comparison.
2. For each record, supply its brand name, formulation, ingredient names and expected strength. Construct the raw label by joining the brand, formulation and each ingredient name and strength with spaces.
3. Run each version of `evaluateScan` once at revision 1 with no answers. Pass the same fields through `extractedPack` in the pushed version and a single entry in `packViews` in the working tree.
4. Count an immediate match only when the status is `identified` and the product ID equals the input record ID. The reduction in cases needing another step is `(135 − 17) / 135 × 100`.

All 60 current tests passed with `OHOMED_TEST_TRANSPORT=memory SARVAM_API_KEY= npm test`. The baseline count comes from the two test files at the pushed commit. English and Odia mobile browser checks used simulated scans and audio. A useful next comparison would use the same real strip photos, including glare and small print, and measure time from capture to first audible speech on the same device and network.
