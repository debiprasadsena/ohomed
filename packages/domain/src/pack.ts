import { splitEvidence, unrelatedPack } from "./subject";
import { missingSubject, guidance, type ScanStateResponse, type UncertaintyPanel } from "@ohomed/contracts";
import { extractStrengthTokens, type ExtractedPackFields } from "./catalogue";
import { REAL_MEDICINE_CATALOGUE } from "./real-catalogue";

const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const form = (s: string) => compact(s).replace(/^tabs?$/, "tablet").replace(/^caps?$/, "capsule").replace(/s$/, "");
const tokens = (s: string) => extractStrengthTokens(s.replace(/([a-z])(\d)/gi, "$1 $2")).sort();
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

function ingredientName(value: string) {
  return compact(value.replace(/\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu(?:\s*\/\s*ml)?|%)/gi, "")
    .replace(/\b(?:ip|bp|usp)\b/gi, ""));
}

// Only recover a missing field from a literal ingredient + unit-bearing amount.
// Labels often list the ingredients first, then repeat them with individual amounts.
function printedPair(raw: string, name: string, strength: string) {
  const words = name.toLowerCase().match(/[a-z0-9]+/g);
  if (!words?.length) return false;
  const pair = new RegExp(String.raw`\b` + words.join(String.raw`[\s-]+`) +
    String.raw`\b[\s.:,-]*(?:(?:i\.?p|u\.?s\.?p|b\.?p)[\s.:,-]*)?(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu)\b)`, "gi");
  const found = [...raw.matchAll(pair)];
  return found.length > 0 && found.every(hit => same(tokens(hit[1]!), tokens(strength)));
}

// Match full token boundaries even when OCR inserts spaces inside a name.
function labelContains(text: string, label: string) {
  const key = compact(label);
  if (!key || key.length > 64) return false;
  const pattern = Array.from(key).join("[\\s®™./-]*");
  return new RegExp("\\b" + pattern + "\\b", "i").test(text);
}

const currentProducts = Object.values(REAL_MEDICINE_CATALOGUE).filter(item => item.labelStatus === "current");

export function recoverBrand(view: ExtractedPackFields) {
  if (view.brandName || !view.rawText || view.partialOrLoose) return view;
  const text = view.rawText;
  const normalized = compact(text);
  const names = currentProducts.filter(({product}) =>
    compact(product.brandName).length >= 5 && normalized.includes(compact(product.brandName)) &&
    labelContains(text, product.brandName));
  return names.length === 1 ? { ...view, brandName:names[0]!.product.brandName } : view;
}

// A label must independently corroborate extracted fields. Never fill a missing
// number from a product name, a symptom, a tablet's appearance or a user guess.
export function evaluatePack(scanId: string, revision: number, views: ExtractedPackFields[]): ScanStateResponse {
  views = views.map(view => {
    const evidence = splitEvidence([view.rawText ?? ""]);
    return recoverBrand({...view,rawText:evidence.lines.join(" "),unclearSubject:view.unclearSubject || evidence.ambiguous});
  });
  const base = { scanId, revision };
  const stop = (reasonCode: UncertaintyPanel["reasonCode"], explanation: string): ScanStateResponse => ({
    ...base, status: "unresolved", uncertainty: {
      reasonCode, explanation, missingOrConflictingField: "Printed medicine label",
      nextUsefulAction: "Ask a pharmacist to check the original pack before taking this medicine.",
      offerPharmacistHelp: true,
    },
  });
  const conflict = () => stop("strength_conflict", "The printed details do not agree. I cannot confirm this medicine.");
  const latest = views[views.length - 1]!;
  const names = views.map(v => v.brandName?.trim() ?? "").filter(Boolean);
  const raw = views.map(v => v.rawText ?? "").join(" ");
  const strengths = tokens(views.flatMap(v => [v.strength, v.rawText, ...(v.ingredients ?? [])]).join(" "));
  const ingredients = views.flatMap(v => v.ingredients ?? []);
  const forms = views.map(v => form(v.formulation ?? "")).filter(Boolean);
  const retry = (action: "flip" | "closer"): ScanStateResponse => {
    if (views.length >= 3) return stop("insufficient_evidence", "I could not read enough of this label.");
    return { ...base, status: "needs_clarification", question: {
      id: "pack-" + action, field: "pack_side", prompt: guidance.en[action],
      inputModes: ["closeup"], options: [{ id: action, value: "rescan_back", label: guidance.en[action] }],
      allowCantTell: false, revision,
    }};
  };
  if (views.some(v => v.unclearSubject)) return retry("closer");
  if (unrelatedPack(latest)) return missingSubject("pack", "en", scanId, revision);
  const printedForms = raw.match(/\b(?:tablets?|capsules?|syrups?|inhalers?|sachets?|creams?|ointments?)\b/gi) ?? [];
  forms.push(...printedForms.map(form));
  if (new Set(forms).size > 1) return conflict();
  if (latest.frontSideOnly || latest.partialOrLoose) return retry(latest.frontSideOnly ? "flip" : "closer");
  if (!names.length) return retry(latest.frontSideOnly || !raw.trim() ? "flip" : "closer");

  const matches = currentProducts.filter((item) => {
    const {product} = item;
    const full = compact(product.brandName);
    const root = compact(product.brandName.replace(/\s+\d+(?:\.\d+)?$/, ""));
    const aliases = (item.aliases ?? []).map(compact);
    return names.every(n => {
      const normalized = compact(n);
      return normalized === full || normalized === root || aliases.includes(normalized);
    });
  });
  if (!matches.length) {
    if (new Set(names.map(compact)).size > 1) return conflict();
    const name = names[0]!;
    if (/^[a-z][a-z0-9 .+-]{3,39}$/i.test(name) && labelContains(raw, name) &&
        strengths.length && ingredients.length && forms.length && !latest.partialOrLoose) {
      return stop("missing_source", "I could not verify this medicine. The label appears to read " + name + ".");
    }
    return retry("closer");
  }
  if (!strengths.length || !forms.length) return retry("closer");
  const eligible = matches.filter(({ product }) => {
    const expected = tokens(product.genericIngredients.map(g => g.strength).join(" "));
    return forms.every(f => f === form(product.formulation)) &&
      strengths.every(s => expected.includes(s)) &&
      ingredients.every(value => product.genericIngredients.some(g =>
        ingredientName(value) === compact(g.name) &&
        tokens(value).every(t => tokens(g.strength).includes(t))));
  });
  if (!eligible.length) return conflict();
  const complete = eligible.filter(({ product }) => {
    const expected = tokens(product.genericIngredients.map(g => g.strength).join(" "));
    if (!expected.length || !same(strengths, expected) || !same(tokens(raw), expected)) return false;
    const root = compact(product.brandName.replace(/\s+\d+(?:\.\d+)?$/, ""));
    const number = product.brandName.match(/\s+(\d+(?:\.\d+)?)$/)?.[1];
    if (number) {
      const label = new RegExp("\\b" + root + "[\\s-]*(\\d+(?:\\.\\d+)?)\\b", "gi");
      if ([...raw.matchAll(label)].some(m => m[1] !== number)) return false;
    }
    if (!views.some(v => v.brandName && labelContains(v.rawText ?? "",v.brandName) &&
        compact(v.brandName).startsWith(root))) return false;
    // Two sides can complement each other only when the composition view
    // also carries a matching name, so unrelated packs cannot be spliced.
    return product.genericIngredients.every(g => views.some(v => {
      if (!v.brandName || !labelContains(v.rawText ?? "",v.brandName)) return false;
      return printedPair(v.rawText ?? "", g.name, g.strength);
    }));
  });
  if (complete.length !== 1) return retry("closer");
  const item = complete[0]!;
  // A second brand or a mismatched release suffix can change the product
  // even when the two packs share the same ingredients and strengths.
  const fullName = compact(item.product.brandName);
  const normalized = compact(raw);
  if (currentProducts.some(other => {
    const name = compact(other.product.brandName);
    return name.length >= 5 && !fullName.includes(name) && normalized.includes(name)
      && labelContains(raw,other.product.brandName);
  })) return conflict();
  const release = raw.match(/\b(?:SR|XR|ER|CR|XL|MR)\b/gi) ?? [];
  if (release.some(code => !labelContains(item.product.brandName,code))) return conflict();
  if (views.some(v => v.barcodeProductId && v.barcodeProductId !== item.id)) return conflict();
  return { ...base, status: "identified", product: item.product, learn: item.learn,
    nonPrescription: { applicable: false } };
}
