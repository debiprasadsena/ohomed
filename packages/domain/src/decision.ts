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
  extractStrengthTokens,
  FICTIONAL_CATALOGUE,
  FICTIONAL_PRESCRIPTIONS,
  FICTIONAL_SAMPLES,
  getAllCatalogueItems,
  matchExtractedFieldsToCatalogue,
  matchTextToCatalogue,
  rankCandidatesByFragmentsAndClues,
  strengthsMatch,
  toPersonalPrescriptionPanel,
  type CatalogueItem,
  type ExtractedPackFields,
} from "./catalogue";

export interface ScanSessionInput {
  scanId: string;
  scanMode?: "pack" | "prescription";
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

function normalizeStrengthForCompare(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/(\d+(?:\.\d+)?)\s*g\b/gi, (_, n) => `${Math.round(Number(n) * 1000)}mg`)
    .replace(/(\d+(?:\.\d+)?)\s*mcg\b/gi, (_, n) => `${Number(n) / 1000}mg`)
    .replace(/[^a-z0-9]/g, "");
}

function normalizeFormForCompare(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes("tab")) return "tablet";
  if (lower.includes("cap")) return "capsule";
  if (lower.includes("syrup") || lower.includes("susp") || lower.includes("liquid")) return "liquid";
  if (lower.includes("sachet") || lower.includes("powder")) return "sachet";
  if (lower.includes("gel") || lower.includes("cream") || lower.includes("oint")) return "topical";
  if (lower.includes("drop")) return "drops";
  return lower.replace(/[^a-z]/g, "");
}

function matchesCompositionStrengthAndForm(
  matched: CatalogueItem,
  extracted?: ExtractedPackFields
): boolean {
  if (!extracted) return true;
  const effectiveStrength =
    extracted.strength?.trim() ||
    extractStrengthTokens(
      `${extracted.ingredients?.join(" ") ?? ""} ${extracted.rawText ?? ""}`
    ).join(" ");
  if (!effectiveStrength) return false;

  if (!strengthsMatch(effectiveStrength, matched.expectedStrength)) return false;

  if (extracted.ingredients && extracted.ingredients.length > 0) {
    const ingMatch = extracted.ingredients.some((extIng) => {
      const extNorm = extIng
        .toLowerCase()
        .replace(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)\b/gi, "")
        .replace(/[^a-z0-9]/g, "");
      return (
        extNorm.length > 2 &&
        matched.product.genericIngredients.some((gi) => {
          const giNorm = gi.name.toLowerCase().replace(/[^a-z0-9]/g, "");
          return giNorm.includes(extNorm) || extNorm.includes(giNorm);
        })
      );
    });
    if (!ingMatch) return false;
  }

  if (extracted.formulation?.trim()) {
    const extForm = normalizeFormForCompare(extracted.formulation);
    const expForm = normalizeFormForCompare(matched.expectedFormulation);
    if (extForm && expForm && extForm !== expForm) return false;
  }

  return true;
}

function buildTopMatchesQuestion(
  revision: number,
  candidates: CatalogueItem[]
): ScanQuestion {
  const top3 = candidates.slice(0, 3);
  return {
    id: "q-confirm-medicine",
    field: "strength",
    prompt: "Please confirm which medicine matches your pack:",
    inputModes: ["touch", "voice"],
    options: top3.map((c, idx) => ({
      id: `opt-match-${idx}-${c.id}`,
      label: `${c.product.brandName} (${c.expectedStrength} · ${c.product.formulation})`,
      value: c.id,
      packColor: c.packColor ?? "#eaf4ee",
      formulation: c.product.formulation,
    })),
    allowCantTell: true,
    revision,
  };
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
      if (input.scanMode === "prescription") {
        return buildUncertainty(input.scanId, input.revision, {
          reasonCode: "insufficient_evidence",
          missingOrConflictingField: "Not a prescription",
          explanation: "This photo does not show a clear prescription.",
          nextUsefulAction:
            "Please hold the full prescription inside the camera frame in good light and scan again.",
          offerPharmacistHelp: false,
        });
      }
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

        // If the user tapped a specific medicine card (e.g. from q-partial-pick-medicine),
        // resolve it directly by ID instead of re-running text fragment search.
        const directPicked = getAllCatalogueItems().find(
          (i) => i.id === latestAnswer.answerValue && i.labelStatus === "current"
        );
        if (directPicked) {
          const allMatch = matchesCompositionStrengthAndForm(directPicked, input.extractedPack);
          return {
            scanId: input.scanId,
            status: "identified",
            revision: input.revision,
            product: directPicked.product,
            learn: directPicked.learn,
            personalPrescription: toPersonalPrescriptionPanel(undefined),
            nonPrescription: allMatch
              ? directPicked.nonPrescription
              : { applicable: false },
          };
        }

        const ranked = rankCandidatesByFragmentsAndClues({
          fragments: input.extractedPack.partialFragments,
          strength: input.extractedPack.strength,
          queryText: `${input.extractedPack.rawText ?? ""} ${latestAnswer.answerValue}`,
        });
        const exactPick = ranked.find((r) => r.item.id === latestAnswer.answerValue);
        if (exactPick) {
          return {
            scanId: input.scanId,
            status: "identified",
            revision: input.revision,
            product: exactPick.item.product,
            learn: exactPick.item.learn,
            personalPrescription: toPersonalPrescriptionPanel(undefined),
            nonPrescription: exactPick.item.nonPrescription,
          };
        }
        if (ranked.length >= 1) {
          const top3 = ranked.slice(0, 3);
          return {
            scanId: input.scanId,
            status: "needs_clarification",
            revision: input.revision,
            question: {
              id: "q-partial-pick-medicine",
              field: "strength",
              prompt: "Please confirm which medicine matches your pack:",
              inputModes: ["voice", "touch"],
              options: top3.map((r) => ({
                id: `opt-cand-${r.item.id}`,
                label: `${r.item.product.brandName} (${r.item.expectedStrength} · ${r.item.product.formulation})`,
                value: r.item.id,
                packColor: r.item.packColor ?? "#eaf4ee",
                formulation: r.item.product.formulation,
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
  const isRealPhotoScan =
    Boolean(input.extractedPack) &&
    !input.sampleId &&
    activeCandidates.some((c) => !FICTIONAL_CATALOGUE[c.id]);

  const extractedStrengthText =
    input.extractedPack?.strength?.trim() ||
    extractStrengthTokens(
      `${input.extractedPack?.ingredients?.join(" ") ?? ""} ${input.extractedPack?.rawText ?? ""}`
    ).join(" ");

  // Step 3: If strength is genuinely unreadable anywhere on a real photo scan, ask to scan the other side.
  // If it still fails after that, advise seeing a pharmacist or ASHA worker.
  if (isRealPhotoScan && !extractedStrengthText) {
    if (input.answers.length === 0) {
      return {
        scanId: input.scanId,
        status: "needs_clarification",
        revision: input.revision,
        question: {
          id: "q-scan-other-side",
          field: "pack_side",
          prompt: "Strength is not readable on this side. Please scan the other side of the pack.",
          inputModes: ["closeup", "touch"],
          options: [
            {
              id: "opt-rescan-other-side",
              label: "Scan other side",
              value: "rescan_back",
            },
          ],
          allowCantTell: true,
          revision: input.revision,
        },
      };
    }
    return buildUncertainty(input.scanId, input.revision, {
      reasonCode: "insufficient_evidence",
      missingOrConflictingField: "Medicine strength",
      explanation: "The medicine strength could not be read from either side of the pack.",
      nextUsefulAction: "Please show this medicine to a pharmacist or ASHA worker before taking it.",
      offerPharmacistHelp: true,
    });
  }

  // Safety rule: Never auto-select. Always show up to 3 matches and require user confirmation.
  if (input.answers.length === 0) {
    return {
      scanId: input.scanId,
      status: "needs_clarification",
      revision: input.revision,
      question: isRealPhotoScan
        ? buildTopMatchesQuestion(input.revision, activeCandidates)
        : buildStrengthQuestion(input.revision, activeCandidates),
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

  const personalRx =
    !rx && input.hasPrescription && input.extractedPrescriptionText
      ? {
          verificationState: "simulated_verified" as const,
          dose: input.extractedPrescriptionText,
          duration: "As on prescription",
        }
      : toPersonalPrescriptionPanel(rx);

  // Step 2: Show OTC dosage only if composition, strength, and form all match.
  const canShowDosage =
    !isRealPhotoScan || matchesCompositionStrengthAndForm(matched, input.extractedPack);

  return {
    scanId: input.scanId,
    status: "identified",
    revision: input.revision,
    product: matched.product,
    learn: canShowDosage
      ? matched.learn
      : {
          ...matched.learn,
          precautions: [
            "Dosage withheld because composition, strength, or form did not fully match. Ask a pharmacist or ASHA worker.",
            ...matched.learn.precautions,
          ],
        },
    personalPrescription: personalRx,
    nonPrescription: canShowDosage ? matched.nonPrescription : { applicable: false },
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
      textToSpeak: `${scan.uncertainty.explanation} ${scan.uncertainty.nextUsefulAction}`,
      revision: scan.revision,
    };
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
