import { describe, expect, it } from "vitest";
import {
  findMonographByComposition,
  matchExtractedFieldsToCatalogue,
  rankCandidatesByFragmentsAndClues,
} from "./catalogue";
import { evaluatePlayback, evaluateScan } from "./decision";

describe("evaluateScan safety rules", () => {
  it("never skips clarification even on a clear pack scan", () => {
    const res = evaluateScan({
      scanId: "scan-1",
      sampleId: "sample_clear_otc",
      revision: 1,
      answers: [],
    });

    expect(res.status).toBe("needs_clarification");
    expect(res.question?.field).toBe("strength");
  });

  it("identifies a clear pack only after visible-detail confirmation", () => {
    const res = evaluateScan({
      scanId: "scan-1",
      sampleId: "sample_clear_otc",
      revision: 2,
      answers: [{ questionId: "q-visible-strength", answerValue: "500 mg" }],
    });

    expect(res.status).toBe("identified");
    expect(res.product?.productId).toBe("fictirelief-500");
    expect(res.nonPrescription?.applicable).toBe(true);
    expect(res.personalPrescription?.verificationState).toBe("not_supplied");
  });

  it("blocks confirmation when look-alike pack strength conflicts with prescription", () => {
    const res = evaluateScan({
      scanId: "scan-2",
      sampleId: "sample_lookalike_conflict",
      revision: 2,
      answers: [{ questionId: "q-visible-strength", answerValue: "850 mg" }],
    });

    expect(res.status).toBe("unresolved");
    expect(res.uncertainty?.reasonCode).toBe("strength_conflict");
    expect(res.uncertainty?.offerPharmacistHelp).toBe(true);
    expect(res.product).toBeUndefined();
  });

  it("rejects retired label revisions", () => {
    const res = evaluateScan({
      scanId: "scan-3",
      sampleId: "sample_retired_label",
      revision: 1,
      answers: [],
    });

    expect(res.status).toBe("unresolved");
    expect(res.uncertainty?.reasonCode).toBe("retired_label");
  });

  it("marks omitted prescription duration as 'Not stated' and labels simulated review", () => {
    const res = evaluateScan({
      scanId: "scan-4",
      sampleId: "sample_handwritten_rx",
      revision: 2,
      answers: [{ questionId: "q-visible-strength", answerValue: "500 mg" }],
    });

    expect(res.status).toBe("identified");
    expect(res.personalPrescription?.verificationState).toBe("simulated_verified");
    expect(res.personalPrescription?.duration).toBe("Not stated");
    expect(res.personalPrescription?.simulatedNotice).toContain("Simulated review");
  });

  it("blocks private prescription playback until language is confirmed", () => {
    const identified = evaluateScan({
      scanId: "scan-4",
      sampleId: "sample_handwritten_rx",
      revision: 2,
      answers: [{ questionId: "q-visible-strength", answerValue: "500 mg" }],
    });

    const blocked = evaluatePlayback(identified, {
      scanId: "scan-4",
      locale: "en",
      speed: "normal",
      section: "personal_prescription",
      confirmedPrivatePlayback: false,
    });
    expect(blocked.allowed).toBe(false);

    const allowed = evaluatePlayback(identified, {
      scanId: "scan-4",
      locale: "en",
      speed: "slower",
      section: "personal_prescription",
      confirmedPrivatePlayback: true,
    });
    expect(allowed.allowed).toBe(true);
    expect(allowed.textToSpeak).toContain("Not stated");
  });

  it("matches extracted OCR fields to catalogue and still requires clarification", () => {
    const matches = matchExtractedFieldsToCatalogue({
      brandName: "GlucoFict",
      evidenceLineIds: ["L1"],
    });
    expect(matches.map((m) => m.id)).toEqual(["glucofict-500", "glucofict-850"]);

    const scan = evaluateScan({
      scanId: "scan-ocr-1",
      extractedPack: {
        brandName: "FictiRelief 500",
        strength: "500 mg",
        evidenceLineIds: ["L1", "L2"],
      },
      revision: 1,
      answers: [],
    });
    expect(scan.status).toBe("needs_clarification");
  });

  it("handles loose/partial tablets by asking for prescription, then voice clues", () => {
    const step1 = evaluateScan({
      scanId: "scan-loose-1",
      extractedPack: { evidenceLineIds: [] },
      revision: 1,
      answers: [],
    });
    expect(step1.status).toBe("needs_prescription");

    const step2 = evaluateScan({
      scanId: "scan-loose-1",
      extractedPack: { evidenceLineIds: [] },
      hasPrescription: false,
      revision: 2,
      answers: [],
    });
    expect(step2.status).toBe("needs_clarification");
    expect(step2.question?.inputModes).toContain("voice");

    const step3 = evaluateScan({
      scanId: "scan-loose-1",
      extractedPack: { evidenceLineIds: [] },
      hasPrescription: false,
      revision: 3,
      answers: [{ questionId: "q-partial-medicine-clue", answerValue: "Dolo 650" }],
    });
    expect(step3.status).toBe("needs_clarification");
    expect(step3.question?.options.some((o) => o.value === "dolo-650")).toBe(true);

    const step4 = evaluateScan({
      scanId: "scan-loose-1",
      extractedPack: { evidenceLineIds: [] },
      hasPrescription: false,
      revision: 4,
      answers: [
        { questionId: "q-partial-medicine-clue", answerValue: "Dolo 650" },
        { questionId: "q-partial-pick-medicine", answerValue: "dolo-650" },
      ],
    });
    expect(step4.status).toBe("identified");
    expect(step4.product?.brandName).toBe("Dolo 650");
  });

  it("never auto-selects real medicines and requires user confirmation even for 1 match", () => {
    const step1 = evaluateScan({
      scanId: "scan-real-dolo",
      extractedPack: {
        brandName: "Dolo 650",
        strength: "650 mg",
        formulation: "Tablet",
        ingredients: ["Paracetamol"],
        evidenceLineIds: ["L1"],
      },
      revision: 1,
      answers: [],
    });
    expect(step1.status).toBe("needs_clarification");
    expect(step1.question?.options.length).toBeGreaterThanOrEqual(1);
    expect(step1.question?.options[0]?.value).toBe("dolo-650");

    const step2 = evaluateScan({
      scanId: "scan-real-dolo",
      extractedPack: {
        brandName: "Dolo 650",
        strength: "650 mg",
        formulation: "Tablet",
        ingredients: ["Paracetamol"],
        evidenceLineIds: ["L1"],
      },
      revision: 2,
      answers: [{ questionId: "q-confirm-medicine", answerValue: "dolo-650" }],
    });
    expect(step2.status).toBe("identified");
    expect(step2.product?.brandName).toBe("Dolo 650");
  });

  it("combines half-word strip fragments with spoken symptoms and requires confirmation", () => {
    const step1 = evaluateScan({
      scanId: "scan-half-word-1",
      extractedPack: {
        partialFragments: ["MOL", "650"],
        evidenceLineIds: ["L1"],
      },
      hasPrescription: false,
      revision: 2,
      answers: [{ questionId: "q-partial-medicine-clue", answerValue: "for fever" }],
    });
    expect(step1.status).toBe("needs_clarification");
    expect(step1.question?.options.some((o) => o.value === "dolo-650")).toBe(true);

    const step2 = evaluateScan({
      scanId: "scan-half-word-1",
      extractedPack: {
        partialFragments: ["MOL", "650"],
        evidenceLineIds: ["L1"],
      },
      hasPrescription: false,
      revision: 3,
      answers: [
        { questionId: "q-partial-medicine-clue", answerValue: "for fever" },
        { questionId: "q-partial-pick-medicine", answerValue: "dolo-650" },
      ],
    });
    expect(step2.status).toBe("identified");
    expect(step2.product?.brandName).toBe("Dolo 650");
  });

  it("asks to scan other side when strength is unreadable, then advises pharmacist or ASHA worker", () => {
    const step1 = evaluateScan({
      scanId: "scan-no-strength",
      extractedPack: {
        brandName: "Dolo",
        formulation: "Tablet",
        evidenceLineIds: ["L1"],
      },
      revision: 1,
      answers: [],
    });
    expect(step1.status).toBe("needs_clarification");
    expect(step1.question?.id).toBe("q-scan-other-side");

    const step2 = evaluateScan({
      scanId: "scan-no-strength",
      extractedPack: {
        brandName: "Dolo",
        formulation: "Tablet",
        evidenceLineIds: ["L1"],
      },
      revision: 2,
      answers: [{ questionId: "q-scan-other-side", answerValue: "cant_tell", cantTell: true }],
    });
    expect(step2.status).toBe("unresolved");
    expect(step2.uncertainty?.nextUsefulAction).toContain("ASHA worker");
  });

  it("withholds dosage when formulation does not match", () => {
    const scan = evaluateScan({
      scanId: "scan-form-mismatch",
      extractedPack: {
        brandName: "Dolo 650",
        strength: "650 mg",
        formulation: "Syrup",
        ingredients: ["Paracetamol"],
        evidenceLineIds: ["L1"],
      },
      revision: 2,
      answers: [{ questionId: "q-confirm-medicine", answerValue: "dolo-650" }],
    });
    expect(scan.status).toBe("identified");
    expect(scan.nonPrescription?.applicable).toBe(false);
  });

  it("normalises units (0.5 g = 500 mg and 1000 mcg = 1 mg) and matches aliases", () => {
    const halfGram = evaluateScan({
      scanId: "scan-unit-g",
      extractedPack: {
        brandName: "Calpol 500",
        strength: "0.5 g",
        formulation: "Tablet",
        ingredients: ["Paracetamol"],
        evidenceLineIds: ["L1"],
      },
      revision: 2,
      answers: [{ questionId: "q-confirm-medicine", answerValue: "calpol-500" }],
    });
    expect(halfGram.status).toBe("identified");
    expect(halfGram.nonPrescription?.applicable).toBe(true);

    const mcgMatch = evaluateScan({
      scanId: "scan-unit-mcg",
      extractedPack: {
        brandName: "Glimy 1",
        strength: "1000 mcg",
        formulation: "Tablet",
        ingredients: ["Glimepiride"],
        evidenceLineIds: ["L1"],
      },
      revision: 1,
      answers: [],
    });
    expect(mcgMatch.status).toBe("needs_clarification");
    expect(mcgMatch.question?.options[0]?.value).toBe("amaryl-1");
  });

  it("resolves Layer 2 monographs by composition and scores symptom tags dynamically", () => {
    const mono = findMonographByComposition(
      [
        { name: "Clavulanic Acid", strength: "125 mg" },
        { name: "Amoxicillin", strength: "500 mg" },
      ],
      "Tablet"
    );
    expect(mono).toBeDefined();
    expect(mono?.nonPrescription.applicable).toBe(false);

    const ranked = rankCandidatesByFragmentsAndClues({
      queryText: "loose motion dehydration",
    });
    expect(ranked[0]?.item.id).toBe("electral-ors");
  });

  it("matches multi-ingredient FDC backside scans (Zerodol-SP) even with reordered strengths or rawText strength fallback", () => {
    const reordered = evaluateScan({
      scanId: "scan-zerodol-sp-1",
      extractedPack: {
        brandName: "Zerodol-SP",
        strength: "100 mg / 15 mg / 325 mg",
        formulation: "Tablet",
        ingredients: ["Aceclofenac 100 mg", "Serratiopeptidase 15 mg", "Paracetamol 325 mg"],
        evidenceLineIds: ["L1"],
      },
      revision: 1,
      answers: [],
    });
    expect(reordered.status).toBe("needs_clarification");
    expect(reordered.question?.id).toBe("q-confirm-medicine");
    expect(reordered.question?.options[0]?.value).toBe("zerodol-sp");

    const rawTextFallback = evaluateScan({
      scanId: "scan-zerodol-sp-2",
      extractedPack: {
        brandName: "Zerodol-SP",
        formulation: "Tablet",
        ingredients: ["Aceclofenac", "Serratiopeptidase", "Paracetamol"],
        rawText: "Aceclofenac 100 mg, Serratiopeptidase 15 mg & Paracetamol 325 mg Tablets Zerodol-SP",
        evidenceLineIds: ["L1"],
      },
      revision: 1,
      answers: [],
    });
    expect(rawTextFallback.status).toBe("needs_clarification");
    expect(rawTextFallback.question?.id).toBe("q-confirm-medicine");
    expect(rawTextFallback.question?.options[0]?.value).toBe("zerodol-sp");

    const confirmed = evaluateScan({
      scanId: "scan-zerodol-sp-2",
      extractedPack: {
        brandName: "Zerodol-SP",
        formulation: "Tablet",
        ingredients: ["Aceclofenac", "Serratiopeptidase", "Paracetamol"],
        rawText: "Aceclofenac 100 mg, Serratiopeptidase 15 mg & Paracetamol 325 mg Tablets Zerodol-SP",
        evidenceLineIds: ["L1"],
      },
      revision: 2,
      answers: [{ questionId: "q-confirm-medicine", answerValue: "zerodol-sp" }],
    });
    expect(confirmed.status).toBe("identified");
    expect(confirmed.product?.productId).toBe("zerodol-sp");
    expect(confirmed.nonPrescription?.applicable).toBe(false);
  });

  it("identifies a medicine directly when user taps an option from q-partial-pick-medicine", () => {
    const picked = evaluateScan({
      scanId: "scan-partial-pick",
      hasPrescription: false,
      extractedPack: {
        partialFragments: ["PAN"],
        evidenceLineIds: ["L1"],
      },
      revision: 3,
      answers: [
        { questionId: "q-partial-medicine-clue", answerValue: "acidity pan 40 omez" },
        { questionId: "q-partial-pick-medicine", answerValue: "pan-40" },
      ],
    });
    expect(picked.status).toBe("identified");
    expect(picked.product?.productId).toBe("pan-40");
  });
});
