import { describe, expect, it } from "vitest";
import { evaluatePack } from "./pack";
import { evaluatePlayback } from "./decision";
import type { ExtractedPackFields } from "./catalogue";
import { REAL_BRANDS } from "./brands";
import { REAL_MONOGRAPHS } from "./monographs";

const read = (...views: ExtractedPackFields[]) => evaluatePack("strip", views.length, views);
const partial = {cutStrip:true, evidenceLineIds:["L1"], partialFragments:["olo 650"],
  rawText:"olo 650 Tablets Paracetamol IP 650 mg"};
const dolo = {cutStrip:true, evidenceLineIds:["L1"], brandName:"Dolo 650",
  rawText:"Dolo 650 Tablets Paracetamol IP 650 mg"};
const lumia = {cutStrip:true, evidenceLineIds:["L1"], brandName:"Lumia 60K",
  ingredients:["Vitamin D3 60,000 IU"], rawText:"Lumia 60K Capsules Cholecalciferol IP 60,000 IU"};

describe("cut blister evidence", () => {
  it("asks for a complete name and only quotes literal text while waiting", () => {
    const result = read(partial);
    expect(result.question).toMatchObject({id:"pack-name", printed:"Paracetamol IP 650 mg"});
    expect(JSON.stringify(result)).not.toMatch(/Dolo/i);
    const last = read(partial,partial,partial);
    expect(last.uncertainty).toMatchObject({stripIssue:"partial", printed:"Paracetamol IP 650 mg"});
    expect(last.learn).toBeUndefined();
    const help = evaluatePlayback(last, {scanId:"strip",locale:"en",speed:"normal",section:"help"});
    expect(help.textToSpeak?.startsWith(last.uncertainty!.explanation)).toBe(true);
    expect(evaluatePlayback(last, {scanId:"strip", locale:"en", speed:"normal", section:"product"}).allowed).toBe(false);
  });
  it("confirms a full label on a cut blister and allows a better second view", () => {
    expect(read(dolo).product?.productId).toBe("dolo-650");
    expect(read(partial,dolo).product?.productId).toBe("dolo-650");
    expect(read({...dolo,cutStrip:false,partialOrLoose:true}).product).toBeUndefined();
  });
  it("does not join a detached composition to a name-only view", () => {
    const name = {...dolo, rawText:"Dolo 650 Tablets"};
    expect(read(name).question?.id).toBe("pack-composition");
    expect(read(partial,name).product).toBeUndefined();
    expect(read(name,partial).product).toBeUndefined();
  });
  it("uses matching names to link two parts of a combination label", () => {
    const first = {cutStrip:true,brandName:"Naxdom 500",rawText:"Naxdom 500 Tablets Naproxen 500 mg",evidenceLineIds:[]};
    expect(read(first,{...first,rawText:"Naxdom 500 Domperidone 10 mg"}).product?.productId).toBe("naxdom-500");
  });
  it("never reports a product from a loose tablet or a fragment", () => {
    expect(read({...dolo,looseTablet:true}).uncertainty?.stripIssue).toBe("loose");
    expect(read({...partial,partialFragments:["60K"],rawText:"60K Capsules Vitamin D3 60000 IU"}).product).toBeUndefined();
    expect(read({...dolo,rawText:partial.rawText}).product).toBeUndefined();
    expect(read({...dolo,brandName:"Dolo"}).product).toBeUndefined();
  });
  it("uses near matches only to request the full printed name", () => {
    for (const brandName of ["olo 650","Do1o 650"]) {
      const result = read({...dolo,brandName,rawText:brandName+" Tablets Paracetamol 650 mg",
        ingredients:["Paracetamol 650 mg"]});
      expect(result.question?.id).toBe("pack-name");
      expect(JSON.stringify(result)).not.toContain("Dolo");
    }
  });
  it("blocks contradictory evidence or missing literal form", () => {
    for (const change of [
      {printedManufacturer:"Another company"}, {barcodeProductId:"calpol-650"},
      {rawText:dolo.rawText+" SR"}, {rawText:dolo.rawText+" Calpol 650"},
      {rawText:"Dolo 650 Paracetamol 650 mg",formulation:"Tablet"},
      {rawText:"Dolo 650 Tablets Paracetamol 500 mg"},
      {rawText:dolo.rawText+" modified release"},
    ]) expect(read({...dolo,...change}).product).toBeUndefined();
    expect(read({...partial,partialFragments:["calpol"]},dolo).product).toBeUndefined();
  });
  it("requires literal IU evidence for a 60K capsule, including comma and D3 variants", () => {
    expect(read(lumia).product?.productId).toBe("lumia-60k");
    expect(read({...lumia,rawText:"Lumia 60K Vitamin D3 60000 IU Capsule"}).product?.productId).toBe("lumia-60k");
    for (const rawText of ["Lumia 60K Capsules", "Lumia 60K Tablets Vitamin D3 60000 IU",
      "Lumia 2K Capsules Vitamin D3 2000 IU", "Lumia 60K Capsules Vitamin D3 6000 IU"]) {
      expect(read({...lumia,rawText}).product).toBeUndefined();
    }
  });
  it.each([
    ["Uprise-D3 60K","Vitamin D3 60000 IU","Capsule"],
    ["D Well AQ","Cholecalciferol 60000 IU","Capsule"],
    ["Dolima D3","Cholecalciferol 60000 IU","Capsule"],
    ["Aztor 10","Atorvastatin 10 mg","Tablet"],["Storvas 10","Atorvastatin 10 mg","Tablet"],
    ["Tigatel 40","Telmisartan 40 mg","Tablet"],["Teleact 40","Telmisartan 40 mg","Tablet"],
    ["Teczine 5","Levocetirizine 5 mg","Tablet"],["Covance 50","Losartan 50 mg","Tablet"],
    ["Rozavel 10","Rosuvastatin 10 mg","Tablet"],
    ["Amlip 5","Amlodipine 5 mg","Tablet"],
    ["Cosart 50","Losartan 50 mg","Tablet"],
    ["Zaart 50","Losartan 50 mg","Tablet"],
    ["Telgard 40","Telmisartan 40 mg","Tablet"],
    ["Amlokind 5","Amlodipine 5 mg","Tablet"],
    ["Pantakind 40","Pantoprazole 40 mg","Tablet"],
    ["Dolokind 100","Aceclofenac 100 mg","Tablet"],
    ["Metatime 500","Metformin 500 mg","Tablet"],
    ["Glimestar 1","Glimepiride 1 mg","Tablet"],
    ["Calchek 5","Amlodipine 5 mg","Tablet"],
    ["Azifast 500","Azithromycin 500 mg","Tablet"],
    ["Brutacef 200","Cefixime 200 mg","Tablet"],
    ["Zady 500","Azithromycin 500 mg","Tablet"],
    ["Thyronorm 100","Levothyroxine 100 mcg","Tablet"],
  ])("matches the new %s label", (brandName, ingredient, form) => {
    const result = read({brandName,cutStrip:true,evidenceLineIds:[],ingredients:[ingredient],
      rawText:brandName+" "+form+" "+ingredient});
    expect(result.product?.brandName).toBe(brandName);
  });
  it.each([
    ["Telgard H", ["Telmisartan 40 mg", "Hydrochlorothiazide 12.5 mg"], "Tablet"],
    ["Clopicard AP 75", ["Aspirin 75 mg", "Clopidogrel 75 mg"], "Capsule"],
    ["Mefkind-Spas", ["Dicyclomine 10 mg", "Mefenamic Acid 250 mg"], "Tablet"],
    ["Mahacef-OZ New", ["Ofloxacin 200 mg", "Ornidazole 500 mg"], "Tablet"],
    ["Pantakind-DSR", ["Pantoprazole 40 mg", "Domperidone 30 mg"], "Capsule"],
    ["Dolokind Plus", ["Aceclofenac 100 mg", "Paracetamol 325 mg"], "Tablet"],
    ["Dolokind-MR", ["Aceclofenac 100 mg", "Paracetamol 325 mg", "Chlorzoxazone 250 mg"], "Tablet"],
  ] as const)("matches the new combination %s label", (brandName, ingredients, form) => {
    const result = read({brandName, cutStrip:true, evidenceLineIds:[], ingredients:[...ingredients],
      formulation:form, rawText:brandName + " " + form + " " + ingredients.join(" ")});
    expect(result.product?.brandName).toBe(brandName);
  });
  it("includes the expanded cough-liquid catalogue with linked monographs", () => {
    for (const brandName of ["Grilinctus", "Grilinctus-DX", "Grilinctus-BM", "Grilinctus-LS",
      "Corex DX", "Asthakind", "Asthakind-LS", "Ascoril-D", "Ambrodil-S", "Ambrodil"]) {
      const brand = Object.values(REAL_BRANDS).find((entry) => entry.brandName === brandName);
      expect(brand, brandName).toBeDefined();
      const monograph = brand ? REAL_MONOGRAPHS[brand.monographKey] : undefined;
      expect(monograph, brandName).toBeDefined();
      expect(monograph!.expectedFormulation).toBe("Syrup");
    }
  });
});
