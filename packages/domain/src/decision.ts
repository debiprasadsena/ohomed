import {
  LANGUAGE_CAPABILITIES,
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
  toPersonalPrescriptionPanel,
  type CatalogueItem,
} from "./catalogue";

export interface ScanSessionInput {
  scanId: string;
  sampleId: string;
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
 * 1. Clear scans NEVER skip clarification.
 * 2. Conflicting evidence ALWAYS blocks confirmation.
 * 3. Retired labels are NEVER served.
 * 4. Personal prescription state is independent of product identity.
 */
export function evaluateScan(input: ScanSessionInput): ScanStateResponse {
  const scenario = FICTIONAL_SAMPLES[input.sampleId];
  if (!scenario) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "insufficient_evidence",
      missingOrConflictingField: "Pack evidence",
      explanation: "No matching sample or pack evidence was found.",
      nextUsefulAction: "Try another scan or upload a clearer photo of the front of the pack.",
      offerPharmacistHelp: true,
    });
  }

  const candidates = scenario.candidateProductIds
    .map((id) => FICTIONAL_CATALOGUE[id])
    .filter((item): item is CatalogueItem => Boolean(item));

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

  // Rule 1: Even a clear scan must ask at least one visible-detail question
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
      explanation: "The strength on the pack could not be confirmed.",
      nextUsefulAction: "Show a close-up of the front panel or ask a pharmacist.",
      offerPharmacistHelp: true,
    });
  }

  // Filter candidates matching the user's observed answer
  const matchingByAnswer = activeCandidates.filter(
    (c) => c.expectedStrength === latestAnswer.answerValue
  );

  if (matchingByAnswer.length !== 1) {
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "strength_conflict",
      missingOrConflictingField: "Strength (mg)",
      explanation:
        "The strength you reported does not uniquely match a single verified pack.",
      nextUsefulAction:
        "Check the printed number and unit again, or ask a pharmacist before taking this medicine.",
      offerPharmacistHelp: true,
    });
  }

  const matched = matchingByAnswer[0]!;

  // Rule 2: Conflict between pack observation / prescription and matched item
  if (scenario.packVisibility === "conflict") {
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

  const rxId = input.prescriptionSampleId ?? scenario.prescriptionId;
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

  return {
    scanId: input.scanId,
    status: "identified",
    revision: input.revision,
    product: matched.product,
    learn: matched.learn,
    personalPrescription: toPersonalPrescriptionPanel(rx),
    nonPrescription: matched.nonPrescription,
  };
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
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `Personal directions: ${rx.dose ?? ""}, ${rx.frequency ?? ""}, ${rx.timing ?? ""}. Duration: ${rx.duration ?? "Not stated"}.`,
      revision: scan.revision,
    };
  }

  if (request.section === "help" && scan.uncertainty) {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `${scan.uncertainty.explanation} ${scan.uncertainty.nextUsefulAction}`,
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

  if (request.section === "product") {
    const ingredients = scan.product.genericIngredients
      .map((i) => `${i.name} ${i.strength}`)
      .join(", ");
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `${scan.product.brandName}. Contains ${ingredients}. ${scan.product.formulation}, ${scan.product.releaseType}.`,
      revision: scan.revision,
    };
  }

  if (request.section === "learn" && scan.learn) {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `Uses: ${scan.learn.commonUses.join(" ")} Precautions: ${scan.learn.precautions.join(" ")}`,
      revision: scan.revision,
    };
  }

  if (request.section === "non_prescription" && scan.nonPrescription?.applicable) {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `${scan.nonPrescription.generalLabelNote ?? ""} ${scan.nonPrescription.directions ?? ""} ${scan.nonPrescription.durationLimit ?? ""}`,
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
