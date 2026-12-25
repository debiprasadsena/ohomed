import { describe, expect, it } from "vitest";
import { matchExtractedFieldsToCatalogue } from "./catalogue";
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
    expect(step3.status).toBe("identified");
    expect(step3.product?.brandName).toBe("Dolo 650");
  });

  it("skips redundant strength prompt for unique real-medicine photo scans", () => {
    const scan = evaluateScan({
      scanId: "scan-real-dolo",
      extractedPack: {
        brandName: "Dolo 650",
        strength: "650 mg",
        evidenceLineIds: ["L1"],
      },
      revision: 1,
      answers: [],
    });
    expect(scan.status).toBe("identified");
    expect(scan.product?.brandName).toBe("Dolo 650");
  });

  it("combines half-word strip fragments with spoken symptoms via RAG matcher", () => {
    const scan = evaluateScan({
      scanId: "scan-half-word-1",
      extractedPack: {
        partialFragments: ["MOL", "650"],
        evidenceLineIds: ["L1"],
      },
      hasPrescription: false,
      revision: 2,
      answers: [{ questionId: "q-partial-medicine-clue", answerValue: "for fever" }],
    });
    expect(scan.status).toBe("identified");
    expect(scan.product?.brandName).toBe("Dolo 650");
  });
});
