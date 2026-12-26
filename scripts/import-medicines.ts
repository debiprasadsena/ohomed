/**
 * Offline Medicine Catalog Importer for OhoMed
 *
 * Merges:
 *   1. Existing curated monographs & brands in packages/domain/src
 *   2. Curated Indian medicine & FDC dataset in scripts/data/indian-common-medicines.json
 *   3. Optional live openFDA Drug Label verification (--fetch-fda)
 *
 * Usage:
 *   npx tsx scripts/import-medicines.ts
 *   npx tsx scripts/import-medicines.ts --fetch-fda
 */

import fs from "node:fs";
import path from "node:path";
import { REAL_BRANDS, type BrandEntry } from "../packages/domain/src/brands";
import {
  buildMonographKey,
  REAL_MONOGRAPHS,
  type MonographEntry,
  type MonographIngredient,
} from "../packages/domain/src/monographs";

interface SeedMonograph {
  genericIngredients: MonographIngredient[];
  expectedStrength: string;
  expectedFormulation: string;
  symptomTags: string[];
  fdaQueryName?: string;
  learn: MonographEntry["learn"];
  nonPrescription: MonographEntry["nonPrescription"];
}

interface SeedBrand {
  id: string;
  brandName: string;
  monographKey?: string;
  ingredients?: MonographIngredient[];
  formulation?: string;
  manufacturer: string;
  releaseType: string;
  packPhotoAlt: string;
  aliases?: string[];
  packColor?: string;
  labelStatus?: "current" | "retired";
  sourceRevision?: string;
}

interface SeedDataset {
  monographs: SeedMonograph[];
  brands: SeedBrand[];
}

const ROOT = path.resolve(import.meta.dirname, "..");
const SEED_PATH = path.join(ROOT, "scripts/data/indian-common-medicines.json");
const FDA_CACHE_PATH = path.join(ROOT, "scripts/data/openfda-cache.json");
const MONOGRAPHS_OUT = path.join(ROOT, "packages/domain/src/monographs.ts");
const BRANDS_OUT = path.join(ROOT, "packages/domain/src/brands.ts");

const US_TO_IN_NAME_MAP: Record<string, string> = {
  paracetamol: "acetaminophen",
  salbutamol: "albuterol",
  furosemide: "furosemide",
  amoxicillin: "amoxicillin",
  azithromycin: "azithromycin",
};

interface FdaCacheEntry {
  fetchedAt: string;
  setId?: string;
  productType?: string;
  indicationSnippet?: string;
}

async function fetchOpenFdaMetadata(
  ingredientName: string,
  cache: Record<string, FdaCacheEntry>
): Promise<FdaCacheEntry | undefined> {
  const norm = ingredientName.toLowerCase().trim();
  if (cache[norm]) return cache[norm];

  const queryName = US_TO_IN_NAME_MAP[norm] ?? norm;
  const url = `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${encodeURIComponent(queryName)}"&limit=1`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return undefined;
    const data = (await res.json()) as {
      results?: Array<{
        set_id?: string;
        openfda?: { product_type?: string[] };
        indications_and_usage?: string[];
      }>;
    };
    const first = data.results?.[0];
    if (!first) return undefined;

    const entry: FdaCacheEntry = {
      fetchedAt: new Date().toISOString().slice(0, 10),
      setId: first.set_id,
      productType: first.openfda?.product_type?.[0],
      indicationSnippet: first.indications_and_usage?.[0]?.slice(0, 220),
    };
    cache[norm] = entry;
    return entry;
  } catch {
    return undefined;
  }
}

function validateCatalog(
  monographs: Record<string, MonographEntry>,
  brands: Record<string, BrandEntry>
) {
  for (const brand of Object.values(brands)) {
    if (!monographs[brand.monographKey]) {
      throw new Error(
        `Integrity error: brand "${brand.id}" references missing monograph "${brand.monographKey}"`
      );
    }
  }

  for (const mono of Object.values(monographs)) {
    if (mono.learn.commonUses.length === 0 || mono.learn.precautions.length === 0) {
      throw new Error(`Validation error: monograph "${mono.key}" has empty learn fields`);
    }
    if (mono.nonPrescription.applicable) {
      if (!mono.nonPrescription.directions || !mono.nonPrescription.durationLimit) {
        throw new Error(
          `Safety error: OTC monograph "${mono.key}" must specify directions and durationLimit`
        );
      }
    }
  }
}

async function main() {
  const fetchFda = process.argv.includes("--fetch-fda");
  const seed = JSON.parse(fs.readFileSync(SEED_PATH, "utf8")) as SeedDataset;

  const fdaCache: Record<string, FdaCacheEntry> = fs.existsSync(FDA_CACHE_PATH)
    ? (JSON.parse(fs.readFileSync(FDA_CACHE_PATH, "utf8")) as Record<string, FdaCacheEntry>)
    : {};

  const monographs: Record<string, MonographEntry> = { ...REAL_MONOGRAPHS };
  const brands: Record<string, BrandEntry> = { ...REAL_BRANDS };

  let addedMonographs = 0;
  let addedBrands = 0;

  for (const m of seed.monographs) {
    const key = buildMonographKey(m.genericIngredients, m.expectedFormulation);
    const isNew = !monographs[key];

    let sourceReference = m.learn.sourceReference;
    if (fetchFda && m.genericIngredients.length === 1) {
      const fdaName = m.fdaQueryName ?? m.genericIngredients[0]!.name;
      const fdaMeta = await fetchOpenFdaMetadata(fdaName, fdaCache);
      if (fdaMeta?.setId && !sourceReference.includes("openFDA")) {
        sourceReference = `${sourceReference} + openFDA SPL (${fdaMeta.setId.slice(0, 8)})`;
      }
    }

    monographs[key] = {
      key,
      genericIngredients: m.genericIngredients,
      expectedStrength: m.expectedStrength,
      expectedFormulation: m.expectedFormulation,
      symptomTags: m.symptomTags,
      learn: {
        ...m.learn,
        sourceReference,
      },
      nonPrescription: m.nonPrescription,
    };

    if (isNew) addedMonographs++;
  }

  for (const b of seed.brands) {
    const monographKey =
      b.monographKey ??
      (b.ingredients && b.formulation
        ? buildMonographKey(b.ingredients, b.formulation)
        : undefined);

    if (!monographKey) {
      throw new Error(`Seed brand "${b.id}" must provide monographKey or ingredients+formulation`);
    }

    const isNew = !brands[b.id];
    brands[b.id] = {
      id: b.id,
      brandName: b.brandName,
      monographKey,
      manufacturer: b.manufacturer,
      releaseType: b.releaseType,
      packPhotoAlt: b.packPhotoAlt,
      ...(b.aliases ? { aliases: b.aliases } : {}),
      ...(b.packColor ? { packColor: b.packColor } : {}),
      labelStatus: b.labelStatus ?? "current",
      sourceRevision: b.sourceRevision ?? "in-cat-2026-02",
    };

    if (isNew) addedBrands++;
  }

  validateCatalog(monographs, brands);

  if (fetchFda) {
    fs.writeFileSync(FDA_CACHE_PATH, JSON.stringify(fdaCache, null, 2) + "\n");
  }

  const monoSrc = `import type { LearnPanel, NonPrescriptionPanel } from "@ohomed/contracts";

export interface MonographIngredient {
  name: string;
  strength: string;
}

export interface MonographEntry {
  key: string;
  genericIngredients: MonographIngredient[];
  expectedStrength: string;
  expectedFormulation: string;
  symptomTags: string[];
  learn: LearnPanel;
  nonPrescription: NonPrescriptionPanel;
}

/**
 * Builds a canonical monograph key from ingredients and dosage form,
 * e.g. "paracetamol:650mg|tablet" or "amoxicillin:500mg+clavulanic-acid:125mg|tablet".
 */
export function buildMonographKey(
  ingredients: MonographIngredient[],
  formulation: string
): string {
  const ingPart = ingredients
    .map((g) => {
      const nameNorm = g.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const strNorm = g.strength.toLowerCase().replace(/\\s+/g, "");
      return \`\${nameNorm}:\${strNorm}\`;
    })
    .sort()
    .join("+");
  const formNorm = formulation.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return \`\${ingPart}|\${formNorm}\`;
}

export const REAL_MONOGRAPHS: Record<string, MonographEntry> = ${JSON.stringify(monographs, null, 2)};
`;

  const brandSrc = `export interface BrandEntry {
  id: string;
  brandName: string;
  monographKey: string;
  manufacturer: string;
  releaseType: string;
  packPhotoAlt: string;
  aliases?: string[];
  packColor?: string;
  labelStatus: "current" | "retired";
  sourceRevision: string;
}

export const REAL_BRANDS: Record<string, BrandEntry> = ${JSON.stringify(brands, null, 2)};
`;

  fs.writeFileSync(MONOGRAPHS_OUT, monoSrc);
  fs.writeFileSync(BRANDS_OUT, brandSrc);

  console.log(
    `Catalog updated: ${Object.keys(monographs).length} monographs (+${addedMonographs} new), ` +
      `${Object.keys(brands).length} brands (+${addedBrands} new).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
