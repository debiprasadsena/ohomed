import type {
  LearnPanel,
  NonPrescriptionPanel,
  PersonalPrescriptionPanel,
  ProductFactPanel,
} from "@ohomed/contracts";
import {
  buildMonographKey,
  REAL_MONOGRAPHS,
  type MonographEntry,
  type MonographIngredient,
} from "./monographs";
import { REAL_MEDICINE_CATALOGUE } from "./real-catalogue";

export interface CatalogueItem {
  id: string;
  labelStatus: "current" | "retired";
  product: ProductFactPanel;
  learn: LearnPanel;
  nonPrescription: NonPrescriptionPanel;
  expectedStrength: string;
  expectedFormulation: string;
  symptomTags?: string[];
  aliases?: string[];
  packColor?: string;
}

export interface FictionalPrescription {
  id: string;
  linkedProductId: string;
  readable: boolean;
  simulatedVerified: boolean;
  holdReason?: string;
  cropNote: string;
  dose?: string;
  route?: string;
  frequency?: string;
  timing?: string;
  conditions?: string;
  duration?: string; // undefined => "Not stated"
  sourceRevision: string;
}

export interface FictionalSampleScenario {
  id: string;
  title: string;
  description: string;
  packVisibility: "clear" | "torn" | "conflict";
  candidateProductIds: string[];
  observedStrength?: string;
  prescriptionId?: string;
}

export const FICTIONAL_CATALOGUE: Record<string, CatalogueItem> = {
  "fictirelief-500": {
    id: "fictirelief-500",
    labelStatus: "current",
    expectedStrength: "500 mg",
    expectedFormulation: "Tablet",
    product: {
      productId: "fictirelief-500",
      brandName: "FictiRelief 500 (Sample)",
      genericIngredients: [{ name: "Paracetamol (Fictional)", strength: "500 mg" }],
      formulation: "Tablet",
      releaseType: "Immediate release",
      manufacturer: "OhoMed Fictional Labs",
      packPhotoAlt: "Sample blister strip labeled FictiRelief 500 mg tablet",
      sourceRevision: "rev-2026-01",
    },
    learn: {
      commonUses: ["Temporary relief of mild fever or headache (fictional sample)."],
      precautions: [
        "Do not combine with other paracetamol-containing products.",
        "Ask a doctor or pharmacist before use if you have liver disease.",
      ],
      sideEffects: ["Rare allergic skin rash or nausea."],
      sourceReference: "Fictional Reviewed Label #FR-500 (rev-2026-01)",
      revision: "rev-2026-01",
    },
    nonPrescription: {
      applicable: true,
      generalLabelNote: "General label information (not a personal prescription):",
      directions: "1 tablet every 6 hours as needed. Do not exceed 4 tablets in 24 hours.",
      durationLimit: "Do not use for more than 3 days without medical advice.",
      sourceReference: "Fictional OTC Label #FR-500-OTC",
    },
  },
  "fictirelief-retired": {
    id: "fictirelief-retired",
    labelStatus: "retired",
    expectedStrength: "500 mg",
    expectedFormulation: "Tablet",
    product: {
      productId: "fictirelief-retired",
      brandName: "FictiRelief Legacy 500 (Retired)",
      genericIngredients: [{ name: "Paracetamol (Fictional)", strength: "500 mg" }],
      formulation: "Tablet",
      releaseType: "Immediate release",
      manufacturer: "OhoMed Fictional Labs",
      packPhotoAlt: "Retired sample pack labeled FictiRelief Legacy 500",
      sourceRevision: "rev-2023-retired",
    },
    learn: {
      commonUses: ["Retired sample record."],
      precautions: ["Retired label — must not be served."],
      sideEffects: [],
      sourceReference: "Retired Label #FR-OLD",
      revision: "rev-2023-retired",
    },
    nonPrescription: { applicable: false },
  },
  "glucofict-500": {
    id: "glucofict-500",
    labelStatus: "current",
    expectedStrength: "500 mg",
    expectedFormulation: "Tablet",
    product: {
      productId: "glucofict-500",
      brandName: "GlucoFict 500 (Sample)",
      genericIngredients: [{ name: "Metformin (Fictional)", strength: "500 mg" }],
      formulation: "Tablet",
      releaseType: "Immediate release",
      manufacturer: "OhoMed Fictional Labs",
      packPhotoAlt: "Blue-and-white sample carton labeled GlucoFict 500 mg",
      sourceRevision: "rev-2026-02",
    },
    learn: {
      commonUses: ["Blood sugar management when prescribed (fictional sample)."],
      precautions: ["Prescription-only sample. Take with meals as directed."],
      sideEffects: ["Mild stomach upset when starting."],
      sourceReference: "Fictional Reviewed Label #GF-500 (rev-2026-02)",
      revision: "rev-2026-02",
    },
    nonPrescription: { applicable: false },
  },
  "glucofict-850": {
    id: "glucofict-850",
    labelStatus: "current",
    expectedStrength: "850 mg",
    expectedFormulation: "Tablet",
    product: {
      productId: "glucofict-850",
      brandName: "GlucoFict 850 (Sample)",
      genericIngredients: [{ name: "Metformin (Fictional)", strength: "850 mg" }],
      formulation: "Tablet",
      releaseType: "Immediate release",
      manufacturer: "OhoMed Fictional Labs",
      packPhotoAlt: "Blue-and-white look-alike sample carton labeled GlucoFict 850 mg",
      sourceRevision: "rev-2026-02",
    },
    learn: {
      commonUses: ["Blood sugar management when prescribed (fictional sample)."],
      precautions: ["Prescription-only sample. Higher 850 mg strength."],
      sideEffects: ["Mild stomach upset when starting."],
      sourceReference: "Fictional Reviewed Label #GF-850 (rev-2026-02)",
      revision: "rev-2026-02",
    },
    nonPrescription: { applicable: false },
  },
};

export const SAMPLE_RX_LINE = "GlucoFict 500 mg — 1 tab OD after dinner";

export const FICTIONAL_PRESCRIPTIONS: Record<string, FictionalPrescription> = {
  "rx-glucofict-verified": {
    id: "rx-glucofict-verified",
    linkedProductId: "glucofict-500",
    readable: true,
    simulatedVerified: true,
    cropNote: `Line 1 crop: '${SAMPLE_RX_LINE}'`,
    dose: "1 tablet",
    route: "By mouth",
    frequency: "Once daily",
    timing: "After dinner",
    conditions: "Take with a full glass of water",
    duration: undefined, // intentionally omitted => "Not stated"
    sourceRevision: "rx-sim-2026-01",
  },
  "rx-unreadable": {
    id: "rx-unreadable",
    linkedProductId: "glucofict-500",
    readable: false,
    simulatedVerified: false,
    holdReason: "Handwritten dose and frequency could not be verified from the crop.",
    cropNote: "Line 1 crop is smudged and ambiguous.",
    sourceRevision: "rx-sim-unreadable",
  },
};

export const FICTIONAL_SAMPLES: Record<string, FictionalSampleScenario> = {
  sample_clear_otc: {
    id: "sample_clear_otc",
    title: "Clear strip (FictiRelief 500)",
    description: "Clear pack scan without a prescription. Still asks a visible-detail confirmation question.",
    packVisibility: "clear",
    candidateProductIds: ["fictirelief-500"],
    observedStrength: "500 mg",
  },
  sample_lookalike_conflict: {
    id: "sample_lookalike_conflict",
    title: "Look-alike conflict (GlucoFict 500 vs 850)",
    description: "Two look-alike packs differing only in strength. Conflicting evidence triggers uncertainty.",
    packVisibility: "conflict",
    candidateProductIds: ["glucofict-500", "glucofict-850"],
    observedStrength: "850 mg",
    prescriptionId: "rx-glucofict-verified",
  },
  sample_handwritten_rx: {
    id: "sample_handwritten_rx",
    title: "Handwritten prescription (GlucoFict 500)",
    description: "Pack matched with a simulated verified handwritten prescription where duration is omitted.",
    packVisibility: "clear",
    candidateProductIds: ["glucofict-500"],
    observedStrength: "500 mg",
    prescriptionId: "rx-glucofict-verified",
  },
  sample_retired_label: {
    id: "sample_retired_label",
    title: "Retired label (Blocked)",
    description: "Outdated label revision is blocked from confirmation.",
    packVisibility: "clear",
    candidateProductIds: ["fictirelief-retired"],
    observedStrength: "500 mg",
  },
};

export interface ExtractedPackFields {
  barcodeProductId?: string;
  brandName?: string;
  strength?: string;
  formulation?: string;
  ingredients?: string[];
  evidenceLineIds: string[];
  partialFragments?: string[];
  rawText?: string;
  partialOrLoose?: boolean;
  cutStrip?: boolean;
  looseTablet?: boolean;
  printedManufacturer?: string;
  frontSideOnly?: boolean;
  notMedicine?: boolean;
  unclearSubject?: boolean;
  isPrescription?: boolean;
  prescriptionSummary?: string;
  visualClues?: string;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function normalizeStrengthText(value: string): string {
  return value
    .toLowerCase()
    .replace(/(\d+(?:\.\d+)?)\s*(?:gm|gms|grams|gram|g)\b/gi, (_, num) => {
      const mg = Math.round(Number(num) * 1000);
      return `${mg}mg`;
    })
    .replace(/(\d+(?:\.\d+)?)\s*(?:mcg|ug|micrograms|microgram)\b/gi, (_, num) => {
      const mg = Number(num) / 1000;
      const clean = Number.isInteger(mg) ? String(mg) : String(Number(mg.toFixed(3)));
      return `${clean}mg`;
    })
    .replace(/(\d+(?:\.\d+)?)\s*(?:milligrams|milligram|mg)\b/gi, "$1mg")
    .replace(/(\d+(?:\.\d+)?)\s*(?:milliliters|millilitre|ml)\b/gi, "$1ml")
    .replace(/[^a-z0-9.]/g, "");
}

/**
 * Extracts normalized strength tokens (e.g. ["100mg", "15mg", "325mg"])
 * from a strength string or raw OCR text, handling g->mg and mcg->mg.
 */
export function extractStrengthTokens(raw: string): string[] {
  const normalized = raw
    .toLowerCase()
    .replace(/(\d+(?:\.\d+)?)\s*(?:gm|gms|grams|gram|g)\b/gi, (_, n) => `${Math.round(Number(n) * 1000)}mg`)
    .replace(/(\d+(?:\.\d+)?)\s*(?:mcg|ug|micrograms|microgram)\b/gi, (_, n) => `${Number(n) / 1000}mg`)
    .replace(/(\d+(?:\.\d+)?)\s*(?:milligrams|milligram|mg)\b/gi, "$1mg")
    .replace(/(\d+(?:\.\d+)?)\s*(?:milliliters|millilitre|ml)\b/gi, "$1ml");
  const matches = normalized.match(/\d+(?:\.\d+)?\s*(?:mg|ml|iu|%)/gi) ?? [];
  return Array.from(new Set(matches.map((m) => m.replace(/\s+/g, "").toLowerCase())));
}

/**
 * Order-independent strength comparison for single and multi-ingredient FDCs.
 * E.g. "100 mg / 15 mg / 325 mg" matches "100 mg / 325 mg / 15 mg".
 */
export function strengthsMatch(extracted: string, expected: string): boolean {
  const extTokens = extractStrengthTokens(extracted);
  const expTokens = extractStrengthTokens(expected);
  if (extTokens.length > 0 && expTokens.length > 0) {
    return extTokens.every((tok) => expTokens.includes(tok));
  }
  const extNorm = normalizeStrengthText(extracted);
  const expNorm = normalizeStrengthText(expected);
  return Boolean(extNorm && expNorm && (expNorm.includes(extNorm) || extNorm.includes(expNorm)));
}

function stripStrengthFromIngredient(raw: string): string {
  return normalizeText(
    raw
      .replace(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)\b/gi, "")
      .replace(/\b(?:ip|bp|usp|w\/w|w\/v)\b/gi, "")
  );
}

export function getAllCatalogueItems(): CatalogueItem[] {
  return [
    ...Object.values(REAL_MEDICINE_CATALOGUE),
    ...Object.values(FICTIONAL_CATALOGUE),
  ];
}

const SYMPTOM_GROUPS: Array<{ pattern: RegExp; ids: string[] }> = [
  { pattern: /(fever|bukhar|temperature|headache|sir\s*dard|body\s*ache|cold|chills)/i, ids: ["dolo-650", "calpol-500", "crocin-advance-500", "combiflam", "sinarest"] },
  { pattern: /(pain|dard|ache|tooth|joint|back|sprain|muscle|swelling|soojan|inflam)/i, ids: ["zerodol-p", "zerodol-sp", "combiflam", "dolo-650"] },
  { pattern: /(acid|gas|heartburn|stomach|acidity|gastric|ulcer|reflux|bloat|nausea|vomit)/i, ids: ["pan-40", "pan-d", "omez-20"] },
  { pattern: /(allergy|sneeze|runny|itch|khujli|rash|hives|zukam|nose|blocked|sinus)/i, ids: ["cetirizine-10", "levocetirizine-5", "allegra-120", "montair-lc", "sinarest"] },
  { pattern: /(antibiotic|infection|throat|tonsil|bacterial|ear|urinary|chest)/i, ids: ["azithral-500", "augmentin-625"] },
  { pattern: /(sugar|diabetes|glucose|diabetic)/i, ids: ["glycomet-500", "glycomet-850"] },
  { pattern: /(bp|blood\s*pressure|hypertension)/i, ids: ["telma-40"] },
  { pattern: /(calcium|bone|vitamin|weakness|joint\s*strength)/i, ids: ["shelcal-500"] },
];

/**
 * Looks up a Layer 2 ingredient monograph directly by composition + form,
 * enabling fallback guidance for uncatalogued regional brands.
 */
export function findMonographByComposition(
  ingredients: MonographIngredient[],
  formulation: string
): MonographEntry | undefined {
  const key = buildMonographKey(ingredients, formulation);
  return REAL_MONOGRAPHS[key];
}

/**
 * Scored in-memory RAG retriever combining half-word strip fragments,
 * strength numbers, and spoken symptom/prescription text.
 */
export function rankCandidatesByFragmentsAndClues(params: {
  fragments?: string[];
  strength?: string;
  queryText?: string;
}): Array<{ item: CatalogueItem; score: number }> {
  const allItems = getAllCatalogueItems().filter((i) => i.labelStatus === "current");
  const rawQuery = (params.queryText ?? "").trim().toLowerCase();

  // Extract meaningful tokens (>= 3 chars) from half-word fragments & query text
  const fragmentTokens = Array.from(
    new Set(
      [
        ...(params.fragments ?? []),
        ...(params.queryText ? params.queryText.split(/[\s,./+-]+/) : []),
      ]
        .map((t) => normalizeText(t))
        .filter((t) => t.length >= 3)
    )
  );
  const strengthNums = Array.from(
    new Set(
      `${params.strength ?? ""} ${params.queryText ?? ""} ${(params.fragments ?? []).join(" ")}`.match(
        /\b\d{1,4}\b/g
      ) ?? []
    )
  );

  const scored: Array<{ item: CatalogueItem; score: number }> = [];

  for (const item of allItems) {
    let score = 0;
    const brandNorm = normalizeText(item.product.brandName);
    const aliasNorms = (item.aliases ?? []).map((a) => normalizeText(a));
    const ingNorms = item.product.genericIngredients.map((g) => normalizeText(g.name));
    const usesNorm = normalizeText(item.learn.commonUses.join(" "));

    for (const tok of fragmentTokens) {
      if (brandNorm === tok || aliasNorms.includes(tok) || ingNorms.some((g) => g === tok)) {
        score += 6;
      } else if (
        brandNorm.includes(tok) ||
        aliasNorms.some((a) => a.includes(tok)) ||
        ingNorms.some((g) => g.includes(tok))
      ) {
        score += 4;
      } else if (tok.length >= 4 && usesNorm.includes(tok)) {
        score += 2;
      }
    }

    for (const num of strengthNums) {
      if (item.expectedStrength.includes(num)) {
        score += 3;
      }
    }

    if (rawQuery) {
      // Score against dynamic per-monograph symptom tags
      const tagMatched = (item.symptomTags ?? []).some((tag) => rawQuery.includes(tag.toLowerCase()));
      if (tagMatched) {
        score += 3;
      } else {
        for (const grp of SYMPTOM_GROUPS) {
          if (grp.pattern.test(rawQuery) && grp.ids.includes(item.id)) {
            score += 3;
          }
        }
      }
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

export function matchTextToCatalogue(queryText: string): CatalogueItem[] {
  const raw = queryText.trim().toLowerCase();
  const norm = normalizeText(raw);
  if (!norm) return [];

  const allItems = getAllCatalogueItems().filter((i) => i.labelStatus === "current");

  // 1. Direct brand or ingredient match inside spoken/prescription text
  const direct = allItems.filter((item) => {
    const brandTokens = item.product.brandName.toLowerCase().split(/[\s/]+/).filter((t) => t.length > 2);
    const brandHit = brandTokens.some((tok) => raw.includes(tok) || norm.includes(normalizeText(tok)));
    const ingHit = item.product.genericIngredients.some((gi) =>
      raw.includes(gi.name.toLowerCase()) || norm.includes(normalizeText(gi.name))
    );
    return brandHit || ingHit;
  });

  if (direct.length > 0) {
    // If strength is also mentioned (e.g. "650" or "500"), narrow further
    const strengthMatches = direct.filter((item) => {
      const num = item.expectedStrength.match(/\d+/)?.[0];
      return num ? raw.includes(num) : false;
    });
    return strengthMatches.length > 0 ? strengthMatches : direct;
  }

  // 2. Symptom / purpose keywords from spoken reply
  if (/(fever|pain|headache|body|bukhar|dard)/i.test(raw)) {
    return allItems.filter((i) => ["dolo-650", "calpol-500", "combiflam"].includes(i.id));
  }
  if (/(acid|gas|heartburn|stomach|acidity|gastric)/i.test(raw)) {
    return allItems.filter((i) => ["pan-40", "pan-d", "omez-20"].includes(i.id));
  }
  if (/(allergy|cold|sneeze|runny|itch|khujli|zukam)/i.test(raw)) {
    return allItems.filter((i) => ["cetirizine-10", "levocetirizine-5", "sinarest"].includes(i.id));
  }
  return [];
}

export function matchExtractedFieldsToCatalogue(
  extracted: ExtractedPackFields
): CatalogueItem[] {
  const brandNorm = normalizeText(extracted.brandName ?? "");
  const rawStrength =
    extracted.strength?.trim() ||
    extractStrengthTokens(
      `${extracted.ingredients?.join(" ") ?? ""} ${extracted.rawText ?? ""}`
    ).join(" ");

  // OCR often separates a brand, suffix and strength across lines. Match whole
  // runs of tokens so "Pan" cannot match a substring of an unrelated word.
  const words = extracted.rawText?.toLowerCase().match(/[a-z]+|[0-9]+/g) ?? [];
  const printed = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    let run = "";
    for (let j = i; j < Math.min(i + 5, words.length); j++) {
      run += words[j];
      if (run.length >= 4) printed.add(run);
    }
  }

  const cleanedIngredients = (extracted.ingredients ?? [])
    .map((ing) => stripStrengthFromIngredient(ing))
    .filter((ing) => ing.length > 2);

  const allItems = getAllCatalogueItems();

  const scored: Array<{ item: CatalogueItem; score: number }> = [];

  for (const item of allItems) {
    const itemBrandNorm = normalizeText(item.product.brandName);
    const aliases = (item.aliases ?? []).map(normalizeText).filter(Boolean);
    const exactBrandMatch = brandNorm === itemBrandNorm || aliases.includes(brandNorm);
    const printedBrand = printed.has(itemBrandNorm);
    const printedAlias = aliases.some((alias) => printed.has(alias));
    const partialBrandMatch = brandNorm.length >= 3 &&
      [itemBrandNorm, ...aliases].some((name) =>
        name.length >= 3 && (name.includes(brandNorm) || brandNorm.includes(name))
      );

    let matchedIngCount = 0;
    for (const ingNorm of cleanedIngredients) {
      const hit = item.product.genericIngredients.some((gi) => {
        const giNorm = normalizeText(gi.name);
        return giNorm.includes(ingNorm) || ingNorm.includes(giNorm);
      });
      if (hit) matchedIngCount++;
    }

    if (!exactBrandMatch && !printedBrand && !printedAlias && !partialBrandMatch && matchedIngCount === 0) continue;
    if (rawStrength && !strengthsMatch(rawStrength, item.expectedStrength)) {
      continue;
    }

    let score = 0;
    if (brandNorm === itemBrandNorm) score += 16;
    else if (printedBrand) score += 14;
    else if (exactBrandMatch) score += 10;
    else if (partialBrandMatch) score += 6;
    else if (printedAlias) score += 5;
    score += matchedIngCount * 3;
    if (rawStrength) score += 2;
    if (
      cleanedIngredients.length > 0 &&
      matchedIngCount === item.product.genericIngredients.length
    ) {
      score += 2;
    }

    scored.push({ item, score });
  }

  return scored.sort((a, b) => b.score - a.score).map((s) => s.item);
}

export function toPersonalPrescriptionPanel(
  rx?: FictionalPrescription
): PersonalPrescriptionPanel {
  if (!rx) {
    return { verificationState: "not_supplied" };
  }
  if (!rx.readable || !rx.simulatedVerified) {
    return {
      verificationState: "held",
      simulatedNotice: "Simulated review state (prototype demo only)",
      holdReason: rx.holdReason ?? "Prescription requires professional review.",
      cropNote: rx.cropNote,
      sourceRevision: rx.sourceRevision,
    };
  }
  return {
    verificationState: "simulated_verified",
    simulatedNotice: "Simulated review state (prototype demo only — not clinical validation)",
    dose: rx.dose,
    route: rx.route,
    frequency: rx.frequency,
    timing: rx.timing,
    conditions: rx.conditions,
    duration: rx.duration ?? "Not stated",
    cropNote: rx.cropNote,
    sourceRevision: rx.sourceRevision,
  };
}
