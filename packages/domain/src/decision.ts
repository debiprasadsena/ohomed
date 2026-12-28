import { prescriptionSections, hasUnreadableText } from "./prescription";
import { hasPrescriptionEvidence, possiblePrescription, splitEvidence } from "./subject";
import { evaluatePack } from "./pack";
import {
  LANGUAGE_CAPABILITIES, missingSubject, prescriptionHeading, speakUncertainty,
  type PrescriptionSection,
  type LocaleCode,
  type PlaybackRequest,
  type PlaybackResponse,
  type ScanQuestion,
  type ScanStateResponse,
  type UncertaintyPanel,
} from "@ohomed/contracts";
import {
  FICTIONAL_CATALOGUE,
  FICTIONAL_PRESCRIPTIONS,
  FICTIONAL_SAMPLES,
  SAMPLE_RX_LINE,
  toPersonalPrescriptionPanel,
  type CatalogueItem,
  type ExtractedPackFields,
} from "./catalogue";

export interface ScanSessionInput {
  packViews?: ExtractedPackFields[];
  finishedPack?: boolean;
  scanId: string;
  scanMode?: "pack" | "prescription";
  sampleId?: string;
  extractedPack?: ExtractedPackFields;
  documentPartial?: boolean;
  documentSections?: PrescriptionSection[];
  revision: number;
  answers: Array<{
    questionId: string;
    answerValue: string;
    cantTell?: boolean;
  }>;
  hasPrescription?: boolean;
  prescriptionSampleId?: string;
}

function buildStrengthQuestion(
  revision: number,
  candidates: CatalogueItem[]
): ScanQuestion {
  const uniqueStrengths = Array.from(
    new Set(candidates.map((item) => item.expectedStrength))
  );

  // Never show a single candidate as a forced "yes", always offer neutral options + "I can't tell"
  const options = uniqueStrengths.map((strength, idx) => ({
    id: `opt-strength-${idx}`,
    label: strength,
    value: strength,
  }));

  if (options.length === 1) {
    options.push({
      id: "opt-strength-other",
      label: "A different strength is printed",
      value: "different_strength",
    });
  }

  return {
    id: "q-visible-strength",
    field: "strength",
    prompt: "Can you confirm the strength printed next to the medicine name on this pack?",
    inputModes: ["touch", "voice", "closeup"],
    options,
    allowCantTell: true,
    revision,
  };
}

function buildUncertainty(
  scanId: string,
  revision: number,
  uncertainty: UncertaintyPanel
): ScanStateResponse {
  return {
    scanId,
    status: "unresolved",
    revision,
    uncertainty,
  };
}

/**
 * Pure, deterministic decision function for OhoMed.
 * Enforces:
 * 1. Printed evidence determines pack identity. Only demos use choice questions.
 * 2. Conflicting evidence ALWAYS blocks confirmation.
 * 3. Retired labels are NEVER served.
 * 4. Personal prescription state is independent of product identity.
 */
export function evaluateScan(input: ScanSessionInput): ScanStateResponse {
  if (input.documentSections) return prescriptionResult(input, input.documentSections);
  if (input.packViews?.length) return evaluatePack(input.scanId, input.revision, input.packViews, input.finishedPack);
  const scenario = input.sampleId ? FICTIONAL_SAMPLES[input.sampleId] : undefined;

  let candidates: CatalogueItem[] = [];
  if (input.extractedPack) {
    const fields = input.extractedPack;
    const evidence = splitEvidence([fields.prescriptionSummary ?? ""]);
    const rxSummary = evidence.lines.join("\n").trim();
    if (input.scanMode === "prescription") {
      if (fields.unclearSubject || evidence.ambiguous || !fields.isPrescription || !hasPrescriptionEvidence(rxSummary)) {
        return missingSubject("prescription","en",input.scanId,input.revision,
          !!fields.unclearSubject || evidence.ambiguous || possiblePrescription(rxSummary));
      }
    } else if (fields.notMedicine) {
      return missingSubject("pack","en",input.scanId,input.revision);
    }
    if (input.extractedPack.isPrescription) {
      if (input.scanMode !== "prescription") return missingSubject("pack", "en", input.scanId, input.revision);
      return prescriptionResult({...input,documentPartial:hasUnreadableText(rxSummary)}, prescriptionSections(rxSummary));
    }
    return evaluatePack(input.scanId, input.revision, [input.extractedPack]);
  } else if (scenario) {
    // The document demo uses the same privacy and topic handling as a scan.
    // The original pack-confirmation demo remains available without scanMode.
    if (scenario.id==="sample_handwritten_rx" && input.scanMode==="prescription") {
      return prescriptionResult(input, [{kind:"medicine",lines:[SAMPLE_RX_LINE]}]);
    }
    candidates = scenario.candidateProductIds
      .map((id) => FICTIONAL_CATALOGUE[id])
      .filter((item): item is CatalogueItem => Boolean(item));
  } else {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "insufficient_evidence",
      missingOrConflictingField: "Pack evidence",
      explanation: "No matching sample or pack evidence was found.",
      nextUsefulAction: "Try another scan or upload a clearer photo of the front of the pack.",
      offerPharmacistHelp: true,
    });
  }

  if (candidates.length === 0) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "missing_source",
      missingOrConflictingField: "Catalogue source",
      explanation: "No verified catalogue record is available for this item.",
      nextUsefulAction: "Ask a pharmacist or doctor to check the physical pack.",
      offerPharmacistHelp: true,
    });
  }

  // Reject retired labels immediately
  if (candidates.every((c) => c.labelStatus === "retired")) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "retired_label",
      missingOrConflictingField: "Label revision",
      explanation: "This label revision is retired and cannot be shown.",
      nextUsefulAction: "Scan a current pack or consult a pharmacist.",
      offerPharmacistHelp: true,
    });
  }

  const activeCandidates = candidates.filter((c) => c.labelStatus === "current");
  // Fictional scenarios retain their interactive demo questions.
  if (input.answers.length === 0) {
    return {
      scanId: input.scanId,
      status: "needs_clarification",
      revision: input.revision,
      question: buildStrengthQuestion(input.revision, activeCandidates),
    };
  }

  const latestAnswer = input.answers[input.answers.length - 1];
  if (!latestAnswer || latestAnswer.cantTell) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "insufficient_evidence",
      missingOrConflictingField: "Printed strength",
      explanation: "The medicine details on the pack could not be confirmed.",
      nextUsefulAction: "Show the other side or ask a pharmacist or ASHA worker.",
      offerPharmacistHelp: true,
    });
  }

function matchSpokenCandidate(
  candidates: CatalogueItem[],
  rawAnswer: string
): CatalogueItem[] {
  const exact = candidates.filter(
    (c) => c.id === rawAnswer || c.expectedStrength === rawAnswer
  );
  if (exact.length > 0) return exact;

  const lower = rawAnswer.toLowerCase().trim();
  if (!lower) return [];

  // 1. Check spoken ordinal ("option 1", "first", "one", "2", "second", "third")
  const ordinalMatchers: Array<[number, RegExp]> = [
    [0, /\b(option\s*1|first|1st|one)\b|^1$/i],
    [1, /\b(option\s*2|second|2nd|two)\b|^2$/i],
    [2, /\b(option\s*3|third|3rd|three)\b|^3$/i],
  ];
  for (const [idx, re] of ordinalMatchers) {
    if (re.test(lower) && candidates[idx]) {
      return [candidates[idx]!];
    }
  }

  // 2. Token-match against brand name, strength, aliases, and ingredients
  const tokens = lower
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return [];

  const scored = candidates
    .map((c) => {
      const hay = [
        c.product.brandName,
        c.expectedStrength,
        ...(c.aliases ?? []),
        ...c.product.genericIngredients.map((g) => `${g.name} ${g.strength}`),
      ]
        .join(" ")
        .toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length >= 4 ? 2 : 1;
      }
      return { item: c, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length === 1) return [scored[0]!.item];
  if (scored.length > 1 && scored[0]!.score > scored[1]!.score) {
    return [scored[0]!.item];
  }
  return [];
}

  const matchingByAnswer = matchSpokenCandidate(activeCandidates, latestAnswer.answerValue);

  if (matchingByAnswer.length !== 1) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "strength_conflict",
      missingOrConflictingField: "Strength (mg)",
      explanation:
        "Your selection does not uniquely match a single verified pack.",
      nextUsefulAction:
        "Check the printed pack again, or ask a pharmacist or ASHA worker before taking this medicine.",
      offerPharmacistHelp: true,
    });
  }

  const matched = matchingByAnswer[0]!;

  // Rule 2: Conflict between pack observation / prescription and matched item
  if (scenario?.packVisibility === "conflict") {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "strength_conflict",
      missingOrConflictingField: "Strength (pack vs prescription)",
      explanation:
        "The pack strength (850 mg) conflicts with the linked prescription (500 mg).",
      nextUsefulAction:
        "Stop and ask a pharmacist or doctor to check both the pack and the prescription.",
      offerPharmacistHelp: true,
    });
  }

  const rxId = input.prescriptionSampleId ?? scenario?.prescriptionId;
  const rx = rxId ? FICTIONAL_PRESCRIPTIONS[rxId] : undefined;

  // Check if prescription links to a different product
  if (rx && rx.linkedProductId !== matched.id) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "prescription_mismatch",
      missingOrConflictingField: "Prescription medicine match",
      explanation: "The prescription line does not match the scanned medicine pack.",
      nextUsefulAction: "Ask a pharmacist to verify the prescription against this pack.",
      offerPharmacistHelp: true,
    });
  }

  const personalRx = toPersonalPrescriptionPanel(rx);

  return {
    scanId: input.scanId,
    status: "identified",
    revision: input.revision,
    product: matched.product,
    learn: matched.learn,
    personalPrescription: personalRx,
    nonPrescription: matched.nonPrescription,
  };
}

function prescriptionResult(input: ScanSessionInput, sections: PrescriptionSection[]): ScanStateResponse {
  if (!sections.length) return missingSubject("prescription","en",input.scanId,input.revision,true);
  return {
    scanId: input.scanId,
    status: "identified",
    revision: input.revision,
    documentPartial: input.documentPartial,
    documentSections: sections,
    documentText: sections.map(section => section.lines.join("\n")).join("\n\n"),
    product: {
      productId: "scanned-prescription",
      brandName: "Prescription",
      genericIngredients: [],
      formulation: "Rx",
      releaseType: "Prescription",
      manufacturer: "Scanned from prescription",
      packPhotoAlt: "Scanned prescription",
      sourceRevision: "rx-scan",
    },
    learn: {
      commonUses: [],
      precautions: ["These are selected lines from an automatic transcription. Some details may be missing. Ask a pharmacist to check the original before taking any medicine."],
      sideEffects: [],
      sourceReference: "Scanned Prescription",
      revision: "rx-scan",
    },
    personalPrescription: {
      verificationState: "held",
      holdReason: "Unverified document transcription",
    },
    nonPrescription: { applicable: false },
  };
}

function cleanForSpeech(text: string): string {
  return text
    .replace(/\((?:fictional sample|fictional|sample)\)/gi, "")
    .replace(/\b(\d+(?:\.\d+)?)\s*mg\b/gi, "$1 milligram")
    .replace(/\b(\d+(?:\.\d+)?)\s*mcg\b/gi, "$1 microgram")
    .replace(/\b(\d+(?:\.\d+)?)\s*ml\b/gi, "$1 milliliter")
    .replace(/\b(\d+(?:\.\d+)?)\s*g\b/gi, "$1 gram")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function evaluatePlayback(
  scan: ScanStateResponse,
  request: PlaybackRequest
): PlaybackResponse {
  const capability = LANGUAGE_CAPABILITIES[request.locale];
  if (!capability.services.playback) {
    const fallback: LocaleCode | undefined = capability.fallbackPlaybackLocale;
    return {
      allowed: false,
      locale: request.locale,
      reasonIfUnavailable: fallback
        ? `Voice playback is not yet available in ${capability.englishName}. You can read the reviewed text or switch audio to ${LANGUAGE_CAPABILITIES[fallback].englishName}.`
        : `Voice playback is not yet available in ${capability.englishName}.`,
      revision: scan.revision,
    };
  }

  if (scan.documentText) {
    // Never infer a product or turn the first drug on a page into directions.
    const warning = scan.learn!.precautions[0]!;
    if (request.section === "document" && request.confirmedPrivatePlayback) {
      return { allowed: true, locale: request.locale, revision: scan.revision,
        textToSpeak: warning + "\n" + (scan.documentSections?.map(({kind,lines}) =>
          prescriptionHeading(request.locale, kind) + "\n" + lines.join("\n")).join("\n\n") ?? scan.documentText) };
    }
    if (request.section === "refer" || request.section === "clarify") {
      return { allowed:true, locale:request.locale, revision:scan.revision,
        textToSpeak:request.section === "refer"
          ? "I can read the scan, but I cannot confirm medicine names or doses. Please ask your doctor or pharmacist to check the original prescription."
          : "You can ask me to show the prescription or explain how to check this scan. Tap play to hear the private text." };
    }
    if (request.section === "product" || request.section === "precautions") {
      return { allowed:true, locale:request.locale, revision:scan.revision, textToSpeak:warning };
    }
    return { allowed:false, locale:request.locale, revision:scan.revision,
      reasonIfUnavailable:"Document playback requires a private listening request." };
  }

  if (request.section === "personal_prescription") {
    if (!request.confirmedPrivatePlayback) {
      return {
        allowed: false,
        locale: request.locale,
        reasonIfUnavailable: "Confirm the output language before speaking private directions.",
        revision: scan.revision,
      };
    }
    if (scan.personalPrescription?.verificationState !== "simulated_verified") {
      return {
        allowed: false,
        locale: request.locale,
        reasonIfUnavailable: "Personal directions are withheld until verified.",
        revision: scan.revision,
      };
    }
    const rx = scan.personalPrescription;
    if (scan.product?.productId === "scanned-prescription" || (!rx.frequency && !rx.timing)) {
      return {
        allowed: true,
        locale: request.locale,
        textToSpeak: `From your prescription: ${cleanForSpeech(rx.dose ?? "")}. Please confirm these doses with your doctor or pharmacist.`,
        revision: scan.revision,
      };
    }
    const details = [rx.dose, rx.frequency, rx.timing].filter(Boolean).join(", ");
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `Personal directions: ${details}. Duration: ${rx.duration ?? "Not stated"}.`,
      revision: scan.revision,
    };
  }

  if (request.section === "help" && scan.uncertainty) {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: speakUncertainty(scan.uncertainty),
      revision: scan.revision,
    };
  }

  if (scan.question?.id.startsWith("pack-")) {
    return { allowed: true, locale: request.locale, textToSpeak: scan.question.prompt, revision: scan.revision };
  }

  if (scan.status === "needs_clarification" && scan.question) {
    const choiceList = scan.question.options
      .map((o, i) => `Option ${i + 1}: ${cleanForSpeech(o.label)}.`)
      .join(" ");
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `${scan.question.prompt} ${choiceList} Please tap a choice or tap Speak below.`,
      revision: scan.revision,
    };
  }

  if (scan.status === "needs_prescription") {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak:
        "Only a few tablets are visible. Please upload your prescription, or tap the Speak button below.",
      revision: scan.revision,
    };
  }

  if (scan.status !== "identified" || !scan.product) {
    return {
      allowed: false,
      locale: request.locale,
      reasonIfUnavailable: "Product identity is not confirmed.",
      revision: scan.revision,
    };
  }

  const topics = {
    identity: [`This is ${cleanForSpeech(scan.product.brandName)}, ${cleanForSpeech(scan.product.formulation)}.`],
    ingredients: scan.product.genericIngredients.map(i =>
      `${cleanForSpeech(i.name)} ${cleanForSpeech(i.strength)}.`),
    uses: scan.learn?.commonUses,
    precautions: scan.learn?.precautions,
    side_effects: scan.learn?.sideEffects,
    refer: ["Please ask a doctor or pharmacist about personal doses or whether this medicine is right for you."],
    clarify: ["Please ask about common uses, precautions or side effects of this medicine."],
  };
  if (Object.hasOwn(topics, request.section)) {
    const facts = topics[request.section as keyof typeof topics];
    return {allowed:true, locale:request.locale, revision:scan.revision,
      textToSpeak: facts?.length ? facts.join(" ") : "I do not have that information. Please ask a pharmacist."};
  }

  if (request.section === "product" || request.section === "non_prescription") {
    const ingredients = scan.product.genericIngredients
      .map((i) => `${cleanForSpeech(i.name)} ${cleanForSpeech(i.strength)}`)
      .join(", ");
    const parts = [
      `This is ${cleanForSpeech(scan.product.brandName)}, a ${scan.product.formulation.toLowerCase()} containing ${ingredients}.`,
    ];
    if (scan.learn?.commonUses.length) {
      parts.push(`It is commonly used for ${cleanForSpeech(scan.learn.commonUses.join(", "))}`);
    }
    if (scan.nonPrescription?.applicable) {
      const guidance = [scan.nonPrescription.directions, scan.nonPrescription.durationLimit]
        .filter(Boolean)
        .join(" ");
      if (guidance.trim()) {
        parts.push(cleanForSpeech(guidance));
      }
    }
    if (scan.learn?.precautions.length) {
      parts.push(`Please keep in mind: ${cleanForSpeech(scan.learn.precautions.join(" "))}`);
    }
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: parts.join(" "),
      revision: scan.revision,
    };
  }

  if (request.section === "learn" && scan.learn) {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `Uses: ${scan.learn.commonUses.join(" ")} Please keep in mind: ${scan.learn.precautions.join(" ")}`,
      revision: scan.revision,
    };
  }

  return {
    allowed: false,
    locale: request.locale,
    reasonIfUnavailable: "Requested section is unavailable for this scan.",
    revision: scan.revision,
  };
}
