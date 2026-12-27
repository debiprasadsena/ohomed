import { describe, expect, it } from "vitest";
import { evaluatePack } from "./pack";
import type { ExtractedPackFields } from "./catalogue";

const view: ExtractedPackFields = {
  brandName:"Naxdom 500", formulation:"Tablets", evidenceLineIds:["L1"],
  rawText:"NAXDOM 500 Naproxen and Domperidone Tablets Naproxen IP 500 mg Domperidone IP 10 mg",
};
const read = (...views: ExtractedPackFields[]) => evaluatePack("test", views.length, views);

describe("guided pack scans", () => {
  it.each([
    ["Pacimol-650", "pacimol-650", "Tablet", "Paracetamol 650 mg"],
    ["P650", "p-650", "Tablet", "Paracetamol 650 mg"],
    ["Pantop-40", "pantop-40", "Tablet", "Pantoprazole 40 mg"],
    ["Azee-500", "azee-500", "Tablet", "Azithromycin 500 mg"],
    ["Thyronorm-50", "thyronorm-50", "Tablet", "Levothyroxine 50 mcg"],
    ["Zerodol CR", "zerodol-cr", "Tablet", "Aceclofenac 200 mg"],
  ])("recognizes the OCR alias %s", (brandName, productId, formulation, ingredient) => {
    const result = read({
      brandName,
      formulation,
      evidenceLineIds: ["L1"],
      ingredients: [ingredient],
      rawText: `${brandName} ${formulation} ${ingredient}`,
    });
    expect(result.product?.productId).toBe(productId);
  });

  it.each([
    ["Losar 50", "losar-50", "Tablet", "Losartan 50 mg"],
    ["Repace-50", "repace-50", "Tablet", "Losartan 50 mg"],
    ["Actrapid 100IU/ml", "actrapid-100", "Injection", "Human insulin 100 IU/ml"],
    ["Huminsulin R 100 IU/mL", "huminsulin-r-100", "Injection", "Human insulin 100 IU/ml"],
  ])("recognizes the new verified record %s", (brandName, productId, formulation, ingredient) => {
    const result = read({
      brandName,
      formulation,
      ingredients: [ingredient],
      evidenceLineIds: ["L1"],
      rawText: `${brandName} ${formulation} ${ingredient}`,
    });
    expect(result.product?.productId).toBe(productId);
  });

  it("uses the printed label independently of a scene caption", () => {
    const mixed = {evidenceLineIds:[],rawText:"A hand holding a strip\n" + view.rawText};
    expect(read(mixed).product?.productId).toBe("naxdom-500");
    expect(read({...mixed,rawText:"A hand holding a strip\nNaxdom 500"}).status).toBe("needs_clarification");
    expect(read({...mixed,rawText:"A man holding Calpol 500\n" + view.rawText}).product).toBeUndefined();
  });
  it.each([250,500])("reads Naxdom %i from literal composition lines", n => {
    const result = read({...view,brandName:"Naxdom",rawText:view.rawText!.replaceAll("500",String(n))});
    expect(result.product?.productId).toBe("naxdom-" + n);
    expect(result.question).toBeUndefined();
    expect(result.nonPrescription?.applicable).toBe(false);
  });
  it("does not guess from a brand, partial ingredients, reversed amounts or conflicting views", () => {
    for (const rawText of ["Naxdom 500", "Naxdom 500 Naproxen 500 mg",
        "Naxdom 500 Naproxen 10 mg Domperidone 500 mg",
        "Naxdom 250 Naproxen 500 mg Domperidone 10 mg"]) {
      expect(read({...view,rawText}).product).toBeUndefined();
    }
    expect(read({...view,brandName:"Naxdom 250"}, view).status).toBe("unresolved");
  });
  it("combines complementary views of the same label", () => {
    const front = {...view,rawText:"Naxdom 500 Naproxen 500 mg"};
    const back = {...view,rawText:"Naxdom 500 Domperidone 10 mg",formulation:undefined};
    expect(read(front).question?.options.map(o => o.value)).toEqual(["rescan_back"]);
    expect(read(front,back).product?.productId).toBe("naxdom-500");
    expect(read(front,{...back,brandName:undefined}).product?.productId).toBe("naxdom-500");
    expect(read(front,{...back,brandName:undefined,rawText:"Domperidone 10 mg"}).product).toBeUndefined();
  });
  it("requires independent label evidence even when a barcode matches", () => {
    expect(read({...view,barcodeProductId:"naxdom-250"}).status).toBe("unresolved");
    expect(read({evidenceLineIds:[],barcodeProductId:"naxdom-500"}).product).toBeUndefined();
    expect(read({...view,partialOrLoose:true}).product).toBeUndefined();
    expect(read({...view,rawText:"Other" + view.rawText}).product).toBeUndefined();
  });
  it("blocks contradictory printed forms, unexpected release suffixes and mixed labels", () => {
    for (const suffix of ["Capsules","XR","Naxdom 250","Calpol 500"]) {
      expect(read({...view,rawText:view.rawText + " " + suffix}).product).toBeUndefined();
    }
  });
  it("stops after three poor views without offering guesses", () => {
    const blank = {frontSideOnly:true,evidenceLineIds:[]};
    expect(read(blank).question?.id).toBe("pack-flip");
    expect(read(blank,blank,blank).uncertainty?.offerPharmacistHelp).toBe(true);
  });
  it("distinguishes a readable unlisted label from a verified product", () => {
    const result = read({...view,brandName:"ExampleBrand",ingredients:["Naproxen","Domperidone"],
      rawText:"ExampleBrand Naproxen 500 mg Domperidone 10 mg"});
    expect(result.product).toBeUndefined();
    expect(result.uncertainty).toMatchObject({
      reasonCode:"missing_source", labelName:"ExampleBrand", offerPharmacistHelp:true,
      heading:"I read “ExampleBrand” on the label.",
      explanation:"I don’t have verified information about this medicine yet.",
    });
  });
  it("does not announce an unlisted name missing from the printed text", () => {
    const result = read({...view,brandName:"ExampleBrand", ingredients:["Naproxen","Domperidone"]});
    expect(result.question?.id).toBe("pack-closer");
    expect(result.uncertainty?.labelName).toBeUndefined();
  });
});
