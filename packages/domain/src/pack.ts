import { splitEvidence, unrelatedPack } from "./subject";
import { stripHelp, stripText, unlistedLabel, missingSubject, guidance, type ScanStateResponse, type UncertaintyPanel } from "@ohomed/contracts";
import { extractStrengthTokens, type ExtractedPackFields } from "./catalogue";
import { REAL_MEDICINE_CATALOGUE } from "./real-catalogue";

const compact = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const form = (s: string) => compact(s).replace(/^tabs?$/, "tablet").replace(/^caps?$/, "capsule").replace(/s$/, "");
const normalizePrint = (s: string) => s
  .replace(/\b(\d{1,3}),(\d{3})(?=\s*I\.?U\.?\b)/gi, "$1$2")
  .replace(/(\d)\s*I\.U\.?\b/gi, "$1 IU");
const tokens = (s: string) => extractStrengthTokens(normalizePrint(s).replace(/([a-z])(\d)/gi, "$1 $2")).sort();
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

function ingredientName(value: string) {
  const key = compact(normalizePrint(value).replace(/\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu(?:\s*\/\s*ml)?|%)/gi, "")
    .replace(/\b(?:ip|bp|usp)\b/gi, ""));
  return ["cholecalciferol", "vitamind3", "cholecalciferolvitamind3"].includes(key)
    ? "cholecalciferolvitamind3" : key;
}

// Only recover a missing field from a literal ingredient + unit-bearing amount.
// Labels often list the ingredients first, then repeat them with individual amounts.
function printedPair(raw: string, name: string, strength: string) {
  raw = normalizePrint(raw);
  if (name === "Cholecalciferol (Vitamin D3)") {
    raw = raw.replace(/\b(?:cholecalciferol|vitamin\s*d3)\b(?:\s*\((?:cholecalciferol|vitamin\s*d3)\))?/gi, "Cholecalciferol");
    name = "Cholecalciferol";
  }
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

// Only quote a single, literal ingredient/amount from one view. Never use
// a fragment search result as the name or as evidence of what was printed.
function readableComposition(view: ExtractedPackFields) {
  const text = view.rawText ?? "";
  const pairs = new Set<string>();
  for (const { product } of currentProducts) {
    for (const {name, strength} of product.genericIngredients) {
      if (!/^[a-z ]+$/i.test(name) || !printedPair(text, name, strength)) continue;
      const match = text.match(new RegExp(String.raw`\b` + name +
        String.raw`\s+(?:(?:ip|bp|usp)\s+)?\d+(?:\.\d+)?\s*(?:mg|mcg|g|iu)\b(?!\s*\/)`, "i"));
      if (match && same(tokens(match[0]), tokens(strength))) pairs.add(match[0]);
    }
  }
  return pairs.size === 1 ? [...pairs][0] : undefined;
}

// A clipped suffix or a single OCR character error can justify another
// view. These candidates are never inputs to the confirmation path.
function resemblesPartialBrand(name: string) {
  const seen = compact(name);
  if (seen.length < 3) return true;
  return currentProducts.some(({product,aliases}) => [product.brandName, ...aliases ?? []].some(label => {
    const full = compact(label);
    if (full.includes(seen)) return true;
    if (seen.length < 5 || seen.length !== full.length) return false;
    let differences = 0;
    for (let i = 0; i < seen.length; i++) if (seen[i] !== full[i]) differences++;
    return differences === 1;
  }));
}

export function recoverBrand(view: ExtractedPackFields) {
  if (view.brandName || !view.rawText || view.partialOrLoose || view.cutStrip || view.looseTablet || view.partialFragments?.length) return view;
  const text = view.rawText;
  const normalized = compact(text);
  const names = currentProducts.filter(({product}) =>
    compact(product.brandName).length >= 5 && normalized.includes(compact(product.brandName)) &&
    labelContains(text, product.brandName));
  return names.length === 1 ? { ...view, brandName:names[0]!.product.brandName } : view;
}

// A label must independently corroborate extracted fields. Never fill a missing
// number from a product name, a symptom, a tablet's appearance or a user guess.
export function evaluatePack(scanId: string, revision: number, views: ExtractedPackFields[], finished = false): ScanStateResponse {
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
  if (views.some(v => v.looseTablet)) {
    return { ...base, status: "unresolved", uncertainty: stripHelp("en", "loose") };
  }
  const cut = views.some(v => v.cutStrip || v.partialFragments?.length);
  const names = views.map(v => v.brandName?.trim() ?? "").filter(Boolean);
  const raw = views.map(v => v.rawText ?? "").join(" ");
  const strengths = tokens(views.flatMap(v => [v.strength, v.rawText, ...(v.ingredients ?? [])]).join(" "));
  const ingredients = views.flatMap(v => v.ingredients ?? []);
  const forms = views.map(v => form(v.formulation ?? "")).filter(Boolean);
  const retry = (action: "flip" | "closer" | "name" | "composition"): ScanStateResponse => {
    const printed = cut && strengths.length === 1 && !views.some(v => v.unclearSubject || v.partialOrLoose)
      ? readableComposition(latest) : undefined;
    if (finished || views.length >= 3) {
      if (cut && !views.some(v => v.unclearSubject || v.partialOrLoose)) {
        return { ...base, status: "unresolved", uncertainty: stripHelp("en", "partial", printed) };
      }
      return stop("insufficient_evidence", "I could not read enough of this label.");
    }
    const prompt = action === "name" || action === "composition" ? stripText.en[action] : guidance.en[action];
    return { ...base, status: "needs_clarification", question: {
      printed, id: "pack-" + action, field: action === "composition" ? "composition" : "pack_side", prompt,
      inputModes: ["closeup"], options: [{ id: action, value: "rescan_back", label: prompt }],
      allowCantTell: cut, revision,
    }};
  };
  if (views.some(v => v.unclearSubject)) return retry("closer");
  if (unrelatedPack(latest)) return missingSubject("pack", "en", scanId, revision);
  const printedForms = raw.match(/\b(?:tablets?|capsules?|syrups?|inhalers?|sachets?|creams?|ointments?)\b/gi) ?? [];
  forms.push(...printedForms.map(form));
  if (new Set(forms).size > 1) return conflict();
  if (latest.frontSideOnly || latest.partialOrLoose) return retry(latest.frontSideOnly ? "flip" : "closer");
  if (cut && latest.partialFragments?.length && latest.brandName &&
    latest.partialFragments.some(fragment => compact(fragment) === compact(latest.brandName!))) return retry("name");
  if (cut && (!latest.brandName || !labelContains(latest.rawText ?? "", latest.brandName))) return retry("name");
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
  if (cut && views.some(v => v.partialOrLoose || v.notMedicine || v.isPrescription)) return retry("closer");
  if (cut && views.some(v => v.partialFragments?.some(fragment =>
    !compact(latest.brandName!).includes(compact(fragment))))) return conflict();
  if (!matches.length) {
    if (new Set(names.map(compact)).size > 1) return conflict();
    const name = names[0]!;
    if (cut && resemblesPartialBrand(name)) return retry("name");
    if (/^[a-z][a-z0-9 .+-]{3,39}$/i.test(name) && labelContains(raw, name) &&
        strengths.length && ingredients.length && forms.length && !latest.partialOrLoose) {
      return { ...base, status: "unresolved", uncertainty: unlistedLabel("en", name) };
    }
    return retry(cut ? "composition" : "closer");
  }
  if (cut && !matches.some(({product}) => compact(latest.brandName!) === compact(product.brandName))) {
    return retry("name");
  }
  if (!strengths.length || !forms.length) return retry(cut ? "composition" : "closer");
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
    if (cut) {
      // No borrowing a strength, release variant or active ingredient
      // from an unanchored fragment. Every confirming view must carry
      // the complete name. Partial observations still veto conflicts.
      const exact = views.filter(v => v.brandName && !v.frontSideOnly &&
        compact(v.brandName) === compact(product.brandName) &&
        labelContains(v.rawText ?? "", product.brandName));
      if (!exact.includes(latest) || !exact.some(v =>
        (v.rawText?.match(/\b(?:tablets?|capsules?)\b/gi) ?? []).some(f => form(f) === form(product.formulation)))) return false;
      if (!product.genericIngredients.every(g => exact.some(v =>
        printedPair(v.rawText ?? "", g.name, g.strength)))) return false;
    }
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
  if (complete.length !== 1) return retry(cut ? "composition" : "closer");
  const item = complete[0]!;
  // A second brand or a mismatched release suffix can change the product
  // even when the two packs share the same ingredients and strengths.
  const fullName = compact(item.product.brandName);
  const normalized = compact(raw);
  if (cut) {
    const modifier = /\b(?:plus|forte|duo|extra|retard|prolonged|enteric|dispersible|chewable|effervescent|odt|dr|la|pr|ds)\b/gi;
    if ((raw.match(modifier) ?? []).some(code => !labelContains(item.product.brandName,code) &&
      !labelContains(item.product.releaseType ?? "",code))) return conflict();
    const company = (name: string) => compact(name).replace(/(?:pvt|private)?(?:ltd|limited)$/, "");
    const maker = company(item.product.manufacturer);
    if (views.some(v => v.printedManufacturer && company(v.printedManufacturer) !== maker)) return conflict();
    if (views.some(v => /\b(?:extended|controlled|sustained|modified|delayed)[ -]release\b/i.test(v.rawText ?? "") &&
      !compact(v.rawText!).includes(compact(item.product.releaseType ?? "")))) return conflict();
  }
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
