import { describe, expect, it } from "vitest";
import {
  findMonographByComposition,
  matchExtractedFieldsToCatalogue,
  rankCandidatesByFragmentsAndClues,
  strengthsMatch,
} from "./catalogue";
import { evaluatePlayback, evaluateScan } from "./decision";

describe("evaluateScan safety rules", () => {
  it("requires complete composition before resolving a split printed brand", () => {
    const scan = evaluateScan({
      scanId: "split-brand", revision: 1, answers: [],
      extractedPack: {
        rawText: "CAL POL 650mg tablets Paracetamol",
        ingredients: ["Paracetamol"], evidenceLineIds: ["L1"],
      },
    });
    expect(scan.status).toBe("needs_clarification");
    expect(scan.question?.options[0]?.value).toBe("rescan_back");
  });

  it("recovers a printed alias from OCR lines without structured fields", () => {
    const matches = matchExtractedFieldsToCatalogue({
      rawText: "GLI MY-1 Tablets 1 mg", evidenceLineIds: ["L1"],
    });
    expect(matches[0]?.id).toBe("amaryl-1");
  });

  it("does not reintroduce a conflicting strength through raw text", () => {
    const scan = evaluateScan({
      scanId: "conflict", revision: 1, answers: [],
      extractedPack: {
        brandName: "Dolo 650", strength: "850 mg",
        rawText: "Dolo 650 tablet 850 mg", evidenceLineIds: ["L1"],
      },
    });
    expect(scan.question?.options.map((o) => o.value) ?? []).not.toContain("dolo-650");
    expect(scan.status).not.toBe("identified");
  });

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

  it.each(["fever", "dolo-650", "option 1"])("never accepts a symptom or selection as pack evidence: %s", answerValue => {
    const result = evaluateScan({ scanId:"loose", revision:2, hasPrescription:false,
      extractedPack:{evidenceLineIds:[], partialFragments:["DOL"]},
      answers:[{questionId:"q-partial-pick-medicine", answerValue}] });
    expect(result.product).toBeUndefined();
    expect(result.question?.options.map(o => o.value)).toEqual(["rescan_back"]);
  });

  it("uses the same printed evidence checks for single images and follow-ups", () => {
    const pack = {brandName:"Dolo 650", strength:"650 mg", ingredients:["Paracetamol"],
      formulation:"Tablet",rawText:"Dolo 650 Tablets Paracetamol IP 650 mg",evidenceLineIds:["L1"]};
    const scan = {scanId:"dolo", revision:1, answers:[],extractedPack:pack};
    expect(evaluateScan(scan).product?.productId).toBe("dolo-650");
    expect(evaluateScan({...scan,extractedPack:{...pack,formulation:"Syrup"}}).product).toBeUndefined();
    expect(evaluateScan({...scan,extractedPack:{...pack,rawText:"Dolo"}}).product).toBeUndefined();
  });

  it("normalises units and finds aliases without treating a suggestion as identification", () => {
    expect(strengthsMatch("0.5 g","500 mg")).toBe(true);
    expect(strengthsMatch("1000 mcg","1 mg")).toBe(true);
    const matches = matchExtractedFieldsToCatalogue({brandName:"Glimy 1",
      strength:"1000 mcg", ingredients:["Glimepiride"],evidenceLineIds:[]});
    expect(matches[0]?.id).toBe("amaryl-1");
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

  it("matches reordered ingredient lines but rejects missing ingredients", () => {
    const rawText = "Zerodol-SP Tablets Aceclofenac 100 mg Serratiopeptidase 15 mg Paracetamol 325 mg";
    const pack = {brandName:"Zerodol-SP",formulation:"Tablet",rawText,evidenceLineIds:["L1"]};
    const scan = {scanId:"fdc", revision:1, answers:[],extractedPack:pack};
    expect(evaluateScan(scan).product?.productId).toBe("zerodol-sp");
    expect(evaluateScan({...scan,extractedPack:{...pack,rawText:rawText.split(" Paracetamol")[0]}}).product).toBeUndefined();
  });
});
