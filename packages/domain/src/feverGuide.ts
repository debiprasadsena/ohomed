import { FeverGuideSchema, type FeverGuide } from "@ohomed/contracts";
import { REAL_MONOGRAPHS } from "./monographs";

// Only complete, general questions. A symptom tag, a model classification or
// an ingredient in the scanned product is never enough to offer this sheet.
const questions = [
  /^(?:what|which) (?:medicines?|medications?|drugs?) (?:is|are) (?:commonly |generally |usually )?(?:used (?:to (?:treat|reduce|lower)|for)|given for|available for) (?:a )?fever(?: in adults| for adults)?$/,
  /^(?:what|which) (?:medicines?|medications?) (?:can )?(?:help with|reduce|lower|treat) (?:a )?fever(?: in adults| for adults)?$/,
  /^(?:what are |tell me about |show me |explain )?(?:common |some common )?(?:fever medicines|fever medications|medicines for (?:a )?fever)(?: in adults| for adults)?$/,
];

export function isFeverQuestion(transcript: string) {
  const words = transcript.toLowerCase().trim().replace(/[?.!]+$/, "").replace(/\s+/g, " ");
  return questions.some(pattern => pattern.test(words));
}

// Pin the patient-facing summaries to specific catalogue revisions. Never
// return the whole monograph (strengths, directions or duration limits).
const summaries = [
  {
    key: "paracetamol:500mg|tablet",
    name: "Paracetamol",
    use: "Can reduce fever and relieve pain.",
    precaution: "Check cold and flu medicines too. Taking two products with paracetamol can cause an overdose.",
  },
  {
    key: "ibuprofen:400mg|tablet",
    name: "Ibuprofen",
    use: "Can reduce fever, pain and swelling.",
    precaution: "Avoid ibuprofen if dengue is possible. Ask a clinician first if you have had stomach ulcers or kidney disease.",
  },
] as const;

export function adultFeverGuide(): FeverGuide | undefined {
  const medicines = [];
  for (const {key, ...summary} of summaries) {
    const entry = REAL_MONOGRAPHS[key];
    if (!entry || entry.key !== key || entry.genericIngredients.length !== 1 ||
        entry.genericIngredients[0]?.name !== summary.name || !entry.symptomTags.includes("fever") ||
        entry.learn.revision !== "in-otc-2026-01" || !entry.learn.sourceReference ||
        !entry.learn.precautions.length) return;
    medicines.push(summary);
  }
  return FeverGuideSchema.parse({kind:"adult-fever", medicines});
}
