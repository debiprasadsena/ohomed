import { REAL_BRANDS, type BrandEntry } from "./brands";
import type { CatalogueItem } from "./catalogue";
import { REAL_MONOGRAPHS, type MonographEntry } from "./monographs";

/**
 * Hydrates a Layer 1 brand entry + Layer 2 ingredient monograph
 * into the unified CatalogueItem shape consumed by decision rules and API.
 */
export function hydrateBrandToCatalogueItem(
  brand: BrandEntry,
  monograph: MonographEntry
): CatalogueItem {
  return {
    id: brand.id,
    labelStatus: brand.labelStatus,
    expectedStrength: monograph.expectedStrength,
    expectedFormulation: monograph.expectedFormulation,
    symptomTags: monograph.symptomTags,
    ...(brand.aliases ? { aliases: brand.aliases } : {}),
    ...(brand.packColor ? { packColor: brand.packColor } : {}),
    product: {
      productId: brand.id,
      brandName: brand.brandName,
      genericIngredients: monograph.genericIngredients,
      formulation: monograph.expectedFormulation,
      releaseType: brand.releaseType,
      manufacturer: brand.manufacturer,
      packPhotoAlt: brand.packPhotoAlt,
      sourceRevision: brand.sourceRevision,
    },
    learn: monograph.learn,
    nonPrescription: monograph.nonPrescription,
  };
}

export const REAL_MEDICINE_CATALOGUE: Record<string, CatalogueItem> = Object.fromEntries(
  Object.values(REAL_BRANDS).map((brand) => {
    const monograph = REAL_MONOGRAPHS[brand.monographKey];
    if (!monograph) {
      throw new Error(`Missing monograph "${brand.monographKey}" for brand "${brand.id}"`);
    }
    return [brand.id, hydrateBrandToCatalogueItem(brand, monograph)];
  })
);
