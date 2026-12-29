import { expect, it } from "vitest";
import { guidance, missingSubject, type LocaleCode } from "@ohomed/contracts";
import { scanSwitch, switchPhoto } from "./scanSwitch";

it.each(["camera","upload"] as const)("keeps only the %s photo and preview for a fresh scan",source=>{
  const imageDataUrl="data:image/jpeg;base64,QUJD";
  const input={source,imageDataUrl,imageUri:"blob:preview",automaticFrame:new Uint8Array(5),scanMode:"pack"};
  expect(switchPhoto(input)).toEqual({source,imageDataUrl,imageUri:"blob:preview"});
  expect(switchPhoto({source,imageDataUrl})?.imageUri).toBe(imageDataUrl);
});

it("does not reuse samples, missing photos or PDFs as medicine photos",()=>{
  expect(switchPhoto({source:"sample",imageDataUrl:"data:image/png;base64,AA=="})).toBeUndefined();
  expect(switchPhoto({source:"upload"})).toBeUndefined();
  expect(switchPhoto({source:"upload",imageDataUrl:"data:application/pdf;base64,AA=="})).toBeUndefined();
});

it.each(Object.keys(guidance) as LocaleCode[])("provides distinct camera and spoken switch prompts in %s",locale=>{
  const copy=scanSwitch[locale];
  expect(copy.steady).not.toEqual(guidance[locale].steady);
  expect(copy.pack.button).not.toEqual(copy.prescription.button);
  expect(copy.pack.advice).not.toEqual(copy.prescription.advice);
  for (const target of ["pack","prescription"] as const) {
    const detected=target==="pack"?"prescription":"pack";
    const issue=missingSubject(target,locale,"test",1,false,detected).uncertainty!;
    expect(issue.detectedSubject).toEqual(detected);
    expect((issue.explanation+" "+copy[detected].advice).length).toBeLessThanOrEqual(300);
  }
});
