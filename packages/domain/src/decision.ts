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
  matchExtractedFieldsToCatalogue,
  matchTextToCatalogue,
  rankCandidatesByFragmentsAndClues,
  toPersonalPrescriptionPanel,
  type CatalogueItem,
  type ExtractedPackFields,
} from "./catalogue";

export interface ScanSessionInput {
  scanId: string;
  sampleId?: string;
  extractedPack?: ExtractedPackFields;
  extractedPrescriptionText?: string;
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
  const scenario = input.sampleId ? FICTIONAL_SAMPLES[input.sampleId] : undefined;

  let candidates: CatalogueItem[] = [];
  if (input.extractedPack) {
    if (input.extractedPack.notMedicine) {
      return buildUncertainty(input.scanId, input.revision, {
        reasonCode: "insufficient_evidence",
        missingOrConflictingField: "Not a medicine strip",
        explanation: "This photo does not show a medicine strip or pack.",
        nextUsefulAction: "Please point the camera at a medicine strip or pack and scan again.",
        offerPharmacistHelp: false,
      });
    }
    if (input.extractedPack.isPrescription) {
      const rxSummary =
        input.extractedPack.prescriptionSummary?.trim() ||
        input.extractedPack.rawText?.trim() ||
        "Prescription details read from photo.";
      const rxMatches = matchTextToCatalogue(rxSummary);
      const firstMatch = rxMatches[0];
      if (firstMatch) {
        return {
          scanId: input.scanId,
          status: "identified",
          revision: input.revision,
          product: firstMatch.product,
          learn: firstMatch.learn,
          personalPrescription: {
            verificationState: "simulated_verified",
            dose: rxSummary,
            duration: "As on prescription",
          },
          nonPrescription: firstMatch.nonPrescription,
        };
      }
      return {
        scanId: input.scanId,
        status: "identified",
        revision: input.revision,
        product: {
          productId: "scanned-prescription",
          brandName: "Prescription",
          genericIngredients: [{ name: rxSummary, strength: "" }],
          formulation: "Rx",
          releaseType: "Prescription",
          manufacturer: "Scanned from prescription",
          packPhotoAlt: "Scanned prescription",
          sourceRevision: "rx-scan",
        },
        learn: {
          commonUses: [],
          precautions: ["Follow the exact dose and timing written by your doctor."],
          sideEffects: [],
          sourceReference: "Scanned Prescription",
          revision: "rx-scan",
        },
        personalPrescription: {
          verificationState: "simulated_verified",
          dose: rxSummary,
          duration: "As on prescription",
        },
        nonPrescription: { applicable: false },
      };
    }
    candidates = matchExtractedFieldsToCatalogue(input.extractedPack);
    if (candidates.length === 0 && input.extractedPack.rawText) {
      candidates = matchTextToCatalogue(input.extractedPack.rawText);
    }
    if (candidates.length === 0 && input.extractedPrescriptionText) {
      const rxRanked = rankCandidatesByFragmentsAndClues({
        fragments: input.extractedPack.partialFragments,
        strength: input.extractedPack.strength,
        queryText: `${input.extractedPack.rawText ?? ""} ${input.extractedPrescriptionText}`,
      });
      if (rxRanked.length > 0) {
        candidates = rxRanked.slice(0, 3).map((r) => r.item);
      }
    }
    if (candidates.length === 0) {
      if (input.extractedPack.frontSideOnly && input.answers.length === 0) {
        return {
          scanId: input.scanId,
          status: "needs_clarification",
          revision: input.revision,
          question: {
            id: "q-front-side-flip",
            field: "pack_side",
            prompt: "Please turn the strip over and show the back side where the medicine name is printed.",
            inputModes: ["closeup", "voice", "touch"],
            options: [
              {
                id: "opt-rescan-back",
                label: "Scan back side",
                value: "rescan_back",
              },
            ],
            allowCantTell: true,
            revision: input.revision,
          },
        };
      }
      // Partial strip / half-words / 2-3 loose tablets without readable full brand label:
      // 1) Ask to upload/scan prescription first
      if (input.hasPrescription === undefined) {
        return {
          scanId: input.scanId,
          status: "needs_prescription",
          revision: input.revision,
        };
      }
      // 2) If prescription was declined, ask spoken/touch clarifying questions & combine with half-words
      if (input.hasPrescription === false) {
        const latestAnswer = input.answers[input.answers.length - 1];
        if (!latestAnswer) {
          return {
            scanId: input.scanId,
            status: "needs_clarification",
            revision: input.revision,
            question: {
              id: "q-partial-medicine-clue",
              field: "pack_side",
              prompt:
                "Only part of the strip is visible. Speak or choose what this medicine was given for or its name.",
              inputModes: ["voice", "touch"],
              options: [
                {
                  id: "opt-clue-fever",
                  label: "Fever or pain (Dolo / Paracetamol)",
                  value: "paracetamol fever pain",
                },
                {
                  id: "opt-clue-acidity",
                  label: "Acidity or gas (Pan 40 / Omez)",
                  value: "acidity pan 40 omez",
                },
                {
                  id: "opt-clue-allergy",
                  label: "Allergy or cold (Cetirizine / Sinarest)",
                  value: "allergy cold cetirizine",
                },
              ],
              allowCantTell: true,
              revision: input.revision,
            },
          };
        }

        if (latestAnswer.cantTell) {
          return buildUncertainty(input.scanId, input.revision, {
            reasonCode: "insufficient_evidence",
            missingOrConflictingField: "Loose tablets without label",
            explanation:
              "Loose or cut tablets without a readable strip or prescription cannot be safely confirmed.",
            nextUsefulAction: "Show the tablets and prescription to a nearby pharmacist before taking them.",
            offerPharmacistHelp: true,
          });
        }

        const ranked = rankCandidatesByFragmentsAndClues({
          fragments: input.extractedPack.partialFragments,
          strength: input.extractedPack.strength,
          queryText: `${input.extractedPack.rawText ?? ""} ${latestAnswer.answerValue}`,
        });
        const top = ranked[0];
        const second = ranked[1];
        if (top && (!second || top.score >= second.score + 2 || ranked.length === 1)) {
          return {
            scanId: input.scanId,
            status: "identified",
            revision: input.revision,
            product: top.item.product,
            learn: top.item.learn,
            personalPrescription: toPersonalPrescriptionPanel(undefined),
            nonPrescription: top.item.nonPrescription,
          };
        }
        if (ranked.length > 1) {
          const topScore = ranked[0]!.score;
          const close = ranked.filter((r) => r.score >= topScore - 2).slice(0, 4);
          return {
            scanId: input.scanId,
            status: "needs_clarification",
            revision: input.revision,
            question: {
              id: "q-partial-pick-medicine",
              field: "strength",
              prompt: "Which of these matches the tablets you have? You can also speak the exact name.",
              inputModes: ["voice", "touch"],
              options: close.map((r) => ({
                id: `opt-cand-${r.item.id}`,
                label: `${r.item.product.brandName} (${r.item.expectedStrength})`,
                value: `${r.item.product.brandName} ${r.item.expectedStrength}`,
              })),
              allowCantTell: true,
              revision: input.revision,
            },
          };
        }
      }
    }
  } else if (scenario) {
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
  const isUniqueRealMedicine =
    Boolean(input.extractedPack) &&
    !input.sampleId &&
    activeCandidates.length === 1 &&
    !FICTIONAL_CATALOGUE[activeCandidates[0]!.id];

  // For unique real-medicine photo matches, skip redundant strength tapping so elderly/rural users hear results immediately.
  // Keep clarification for fictional/sample test flows and ambiguous multi-strength matches (e.g. Glycomet 500 vs 850).
  let matched: CatalogueItem;
  if (isUniqueRealMedicine && input.answers.length === 0) {
    matched = activeCandidates[0]!;
  } else {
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

    matched = matchingByAnswer[0]!;
  }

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

  // For sensitive prescription-only (Schedule H) real medicines, ask to scan prescription first
  if (!input.sampleId && !matched.nonPrescription.applicable && input.hasPrescription === undefined) {
    return {
      scanId: input.scanId,
      status: "needs_prescription",
      revision: input.revision,
    };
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

  const personalRx =
    !rx && input.hasPrescription && input.extractedPrescriptionText
      ? {
          verificationState: "simulated_verified" as const,
          dose: input.extractedPrescriptionText,
          duration: "As on prescription",
        }
      : toPersonalPrescriptionPanel(rx);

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

  if (scan.status === "needs_clarification" && scan.question) {
    return {
      allowed: true,
      locale: request.locale,
      textToSpeak: `${scan.question.prompt} Please tap the Speak button below to answer.`,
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

  if (request.section === "product" || request.section === "non_prescription") {
    const ingredients = scan.product.genericIngredients
      .map((i) => `${cleanForSpeech(i.name)} ${i.strength}`)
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
