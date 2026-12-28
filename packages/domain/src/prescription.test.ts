import { expect, it } from "vitest";
import { prescriptionSections } from "./prescription";
import { evaluateScan, evaluatePlayback } from "./decision";

const scan = (text: string) => evaluateScan({
  scanId:"rx", scanMode:"prescription", revision:1, answers:[],
  extractedPack:{isPrescription:true, evidenceLineIds:[], prescriptionSummary:text},
});

it("keeps instructions and restrictions in reading order without administrative blocks", () => {
  const result = scan([
    "Sample Clinic","Patient: Demo","Age: 30","Date: 1 Jan","Rx",
    "Tab Example 10 mg","1-0-1","after food","Do not take","Tab Other 20 mg",
    "Tests: CBC","Fasting","Advice: rest","Follow up at clinic in 7 days",
    "Fees: 700","Signature: Example",
  ].join("\n"));
  expect(result.documentSections).toEqual([
    {kind:"medicine",lines:["Tab Example 10 mg","1-0-1","after food","Do not take","Tab Other 20 mg"]},
    {kind:"test",lines:["CBC","Fasting"]},
    {kind:"care",lines:["rest","Follow up at clinic in 7 days"]},
  ]);
  expect(result.personalPrescription?.verificationState).toBe("held");
});

it.each([
  ["Rx\nInvestigations: CBC, TSH","test"],
  ["Rx\nAdvice: Rest\nFollow up with reports","care"],
  ["ଡାକ୍ତର\nଟାବଲେଟ Naxdom 500","medicine"],
])("shows just the available section for %s",(text,kind) => {
  expect(scan(text).documentSections?.map(s => s.kind)).toEqual([kind]);
});

it("never reads a name, footer or an isolated restriction as a dose", () => {
  expect(scan("Rx\nTab Example 10 mg\nDo not take").uncertainty?.reasonCode).toBe("unclear_subject");
  expect(scan("Patient: Demo\nDr Example\nPhone: 8888888888").documentText).toBeUndefined();
  expect(scan("Shopping list\nAdvice: buy bread").documentText).toBeUndefined();
  const result = scan("Dr Demo\nRx\nTab Example 10 mg\n\nTests: CBC\nPhone: 8888888888");
  const spoken = evaluatePlayback(result,{scanId:"rx",locale:"or",speed:"normal",section:"document",confirmedPrivatePlayback:true});
  expect(spoken.textToSpeak).toContain("ପରୀକ୍ଷା\nCBC");
  expect(spoken.textToSpeak).not.toMatch(/Demo|8888888888/);
});

it("separates scheduled brands from laboratory readings", () => {
  expect(scan("Hospital\nPatient: Demo\nGlucose 100 mg/dL").documentText).toBeUndefined();
  expect(scan("Rx\nExample 500\n1-0-1\nGlucose 100 mg/dL").documentText).toBe("Example 500\n1-0-1");
});

it("does not copy arbitrary OCR text after a clinical section", () => {
  const result = scan([
    "Rx",
    "Medicines:",
    "Tab Example 10 mg",
    "1-0-1",
    "Patient education leaflet text that is not an instruction",
    "Tests: CBC",
    "Advice: rest",
  ].join("\n"));
  expect(result.documentSections).toEqual([
    {kind:"medicine",lines:["Tab Example 10 mg","1-0-1"]},
    {kind:"test",lines:["CBC"]},
    {kind:"care",lines:["rest"]},
  ]);
});

it("removes dates from lab lines and combines repeated lab sections", () => {
  const result = scan([
    "Rx",
    "Tests: CBC - 12/04/2026",
    "TSH",
    "Lab tests:",
    "HbA1c | 2026-04-12",
  ].join("\n"));
  expect(result.documentSections).toEqual([
    {kind:"test",lines:["CBC","TSH","HbA1c"]},
  ]);
});

it("retains independently labelled tests without incomplete medicine instructions",()=>{
  const r=scan("Rx\nTab Example [unclear]\n1-0-1\nTests: CBC, TSH");
  expect(r.documentPartial).toBe(true);
  expect(r.documentText).toBe("CBC, TSH");
  expect(r.documentSections).toEqual([{kind:"test",lines:["CBC, TSH"]}]);
});
it.each(["Rx\nTab Example 10 mg\n[unclear] after food","Rx\nTests: CBC [illegible]",
  "Rx\nDo not take\n[unclear]\nTests: CBC"])("does not detach uncertain text from its context: %s",text=>{
  expect(scan(text).documentText).toBeUndefined();
});
