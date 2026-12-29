import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { evaluatePlayback, evaluateScan } from "@ohomed/domain";
import { guidance, type LocaleCode } from "@ohomed/contracts";
import { documentLines } from "./document.js";
import { sarvamClient } from "./client.js";

const page = { page_num:1, blocks:[
  {text:"Calpol 500",reading_order:2},
  {text:"Naxdom 500",reading_order:1},
]};
const result = (doc:object) => ({status:"completed",documents:[doc]});

describe("document evidence", () => {
  it("reads each page and block in order and separates table rows", () => {
    const second = {page_num:2,blocks:[{text:"<table><tr><td>A</td></tr><tr><td>B</td></tr></table>"}]};
    expect(documentLines(result({pages:[second,page]})))
      .toEqual(["Naxdom 500","Calpol 500","","A |","B |"]);
  });
  it("rejects partial or missing pages", () => {
    expect(documentLines(result({pages:[page],partial:true}))).toEqual([]);
    expect(documentLines(result({pages:[page],page_count:2}))).toEqual([]);
    expect(documentLines(result({pages:[{...page,status:"failed"}]}))).toEqual([]);
  });
  it("never turns a prescription into a single pack, a verified dose, or private autoplay", () => {
    const scan = evaluateScan({scanId:"rx",scanMode:"prescription",answers:[],revision:1,
      extractedPack:{isPrescription:true,evidenceLineIds:[],prescriptionSummary:"Rx\nTab Naxdom 500\nTab Calpol 500"}});
    expect(scan.product?.productId).toBe("scanned-prescription");
    expect(scan.personalPrescription?.verificationState).toBe("held");
    expect(scan.personalPrescription?.dose).toBeUndefined();
    const req = {scanId:"rx",locale:"en",speed:"normal",section:"document"} as const;
    expect(evaluatePlayback(scan,req).allowed).toBe(false);
    expect(evaluatePlayback(scan,{...req,section:"product"}).textToSpeak).not.toContain("Naxdom");
    expect(evaluatePlayback(scan,{...req,confirmedPrivatePlayback:true}).textToSpeak).toContain("Calpol 500");
  });
});

describe("Sarvam request contracts with simulated responses", () => {
  const http = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubEnv("SARVAM_API_KEY","mock");
    vi.stubGlobal("fetch",http);
  });
  afterEach(() => {
    http.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const photo = { imageBase64:"AA==",mimeType:"image/jpeg",locale:"en",mode:"mixed",scanMode:"prescription" } as const;
  it.each(["Clinic",""])("re-reads a confirmed photo once after sparse OCR: %s", async text=>{
    http.mockResolvedValueOnce(Response.json({job_id:"id"}))
      .mockResolvedValueOnce(Response.json({status:"completed"}))
      .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text}]}]})))
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:'{"subject":"text"}'}}]}))
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
        isPrescription:true,lines:["Rx","Tab Example 10 mg","Tests: CBC"]
      })}}]}));
    const doc = await sarvamClient.parseDocument(photo);
    expect(doc.extracted?.prescriptionSummary).toBe("Rx\nTab Example 10 mg\nTests: CBC");
    expect(http).toHaveBeenCalledTimes(5);
  });
  it("never replaces a damaged order with a clean-looking second reading", async()=>{
    http.mockResolvedValueOnce(Response.json({job_id:"id"}))
      .mockResolvedValueOnce(Response.json({status:"completed"}))
      .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text:"Rx\nTab Example 10 mg\n[unclear] after food"}]}]})))
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:'{"subject":"text"}'}}]}));
    expect((await sarvamClient.parseDocument(photo)).lines).toEqual([]);
    expect(http).toHaveBeenCalledTimes(4);
  });
  it.each(["handwriting","framing","text"])("keeps the visual reason %s separate from OCR text",async subject=>{
    http.mockResolvedValueOnce(Response.json({job_id:"id"}))
      .mockResolvedValueOnce(Response.json({status:"completed"}))
      .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text:"Clinic"}]}]})))
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({subject})}}]}));
    const doc=await sarvamClient.parseDocument(photo);
    expect(doc).toMatchObject({readingIssue:subject,lines:[],extracted:{unclearSubject:true}});
    expect(doc.extracted?.prescriptionSummary).toBeUndefined();
  });
  it("traces a timeout separately from fallback rejection without retaining text",async()=>{
    http.mockRejectedValueOnce(new DOMException("private details","AbortError"))
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
        lines:["private details"],isPrescription:false,
      })}}]}));
    const trace = vi.fn();
    const doc = await sarvamClient.parseDocument({...photo,locale:"ml",trace});
    expect(doc.lines).toEqual([]);
    expect(trace.mock.calls.map(([stage])=>stage)).toContain("ocr-timeout");
    expect(trace).toHaveBeenCalledWith("fallback-lines",1);
    expect(JSON.stringify(trace.mock.calls)).not.toContain("private details");
  });
  it("distinguishes successful OCR from insufficient evidence",async()=>{
    http.mockResolvedValueOnce(Response.json({job_id:"id"}))
      .mockResolvedValueOnce(Response.json({status:"completed"}))
      .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text:"Foil"}]}]})))
      .mockResolvedValueOnce(Response.json({choices:[{message:{content:'{"subject":"other"}'}}]}));
    const trace = vi.fn();
    await sarvamClient.parseDocument({...photo,trace});
    expect(trace).toHaveBeenCalledWith("ocr-lines",1);
    expect(trace).toHaveBeenCalledWith("insufficient");
    expect(trace).not.toHaveBeenCalledWith("fallback-start");
  });
  it.each(["", "Naxdom 500", "Rx Paracetamol 500 mg", "Foil"])(
    "checks the actual photo before dismissing sparse OCR: %s", async text => {
      http.mockResolvedValueOnce(Response.json({job_id:"id"}))
        .mockResolvedValueOnce(Response.json({status:"completed"}))
        .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text}]}]})))
        .mockResolvedValueOnce(Response.json({choices:[{message:{content:'{"subject":"pack"}'}}]}));
      const doc = await sarvamClient.parseDocument(photo);
      expect(doc).toMatchObject({detectedSubject:"pack",lines:[],extracted:{isPrescription:false}});
      expect(doc.extracted?.prescriptionSummary).toBeUndefined();
      expect(http.mock.calls[3]?.[1]?.body).toContain("data:image/jpeg;base64,AA==");
    });
  it.each(["Rx\nTab Dolo 650 mg 1-0-1", "Dolo 650\nBatch No. 42"])(
    "resolves clear evidence without a second call: %s", async text => {
      http.mockResolvedValueOnce(Response.json({job_id:"id"}))
        .mockResolvedValueOnce(Response.json({status:"completed"}))
        .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text}]}]})));
      const doc = await sarvamClient.parseDocument(photo);
      expect(doc.extracted?.isPrescription).toBe(text.startsWith("Rx"));
      expect(http).toHaveBeenCalledTimes(3);
    });
  it("carries only printed fragments through pack parsing and does not complete a name", async () => {
    http.mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
      cutStrip:true, partialFragments:["olo 650"], printedManufacturer:"Micro Labs",
      lines:["olo 650","Tablets","Paracetamol IP 650 mg","Micro Labs"],
    })}}]}));
    const doc = await sarvamClient.parseDocument({...photo,scanMode:"pack"});
    expect(doc.extracted).toMatchObject({cutStrip:true,partialFragments:["olo 650"],printedManufacturer:"Micro Labs"});
    const scan = evaluateScan({scanId:"s",revision:1,answers:[],packViews:[doc.extracted!]});
    expect(scan.question?.id).toBe("pack-name");
    expect(scan.product).toBeUndefined();
  });
  it("keeps comma-separated IU amounts intact from the image through matching", async () => {
    http.mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
      cutStrip:true, brandName:"Lumia 60K", ingredients:["Cholecalciferol 60,000 IU"],
      lines:["Lumia 60K Capsules", "Cholecalciferol IP 60,000 IU"],
    })}}]}));
    const doc = await sarvamClient.parseDocument({...photo,scanMode:"pack"});
    const scan = evaluateScan({scanId:"s",revision:1,answers:[],packViews:[doc.extracted!]});
    expect(scan.product?.productId).toBe("lumia-60k");
  });
  it("discards any invented fields on a loose pill", async () => {
    http.mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
      looseTablet:true,brandName:"Dolo 650",lines:["Dolo 650 Tablets Paracetamol 650 mg"],
    })}}]}));
    const doc = await sarvamClient.parseDocument({...photo,scanMode:"pack"});
    expect(doc.extracted?.looseTablet).toBe(true);
    expect(JSON.stringify(doc)).not.toContain("Dolo");
  });
  it("keeps only the switch hint for a prescription in pack mode", async () => {
    http.mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
      isPrescription:true, lines:["Patient: Private", "Rx", "Tab Naxdom 500"],
    })}}]}));
    const doc = await sarvamClient.parseDocument({...photo,scanMode:"pack"});
    expect(doc).toMatchObject({detectedSubject:"prescription",lines:[]});
    expect(JSON.stringify(doc)).not.toContain("Private");
  });
  it.each(["Rx Naxdom 500 Tablets Naproxen 500 mg Batch 123", "Dolo 650 Tablets Paracetamol 650 mg"])(
    "recognizes packaging in Document AI output %s", async text => {
      http.mockResolvedValueOnce(Response.json({job_id:"id"}))
        .mockResolvedValueOnce(Response.json({status:"completed"}))
        .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text}]}]})));
      const doc = await sarvamClient.parseDocument(photo);
      expect(doc).toMatchObject({detectedSubject:"pack",lines:[]});
      expect(doc.extracted?.prescriptionSummary).toBeUndefined();
    });
  it("preserves the pack hint from the prescription fallback", async () => {
    http.mockResolvedValueOnce(new Response(null,{status:503})).mockResolvedValueOnce(
      Response.json({choices:[{message:{content:'{"detectedSubject":"pack","lines":[]}'}}]}));
    expect(await sarvamClient.parseDocument(photo)).toMatchObject({detectedSubject:"pack",lines:[]});
  });
  it.each([
    ["A man wearing a blue shirt and glasses",false],
    ["Shopping list: rice, soap",false],
    ["Rx\nTab Naxdom 500\nThe image shows a woman",true],
    ["A hand holding a sheet\nRx\nTab Naxdom 500",true],
    ["Rx\nThe image shows a woman holding Tab Naxdom 500",false],
    ["Rx\nTab Naxdom 500",true],
    ["ଡାକ୍ତର\nଟାବଲେଟ Naxdom 500",true],
  ] as const)("checks OCR evidence for %s", async (text,allowed) => {
    http.mockResolvedValueOnce(Response.json({job_id:"id"}))
      .mockResolvedValueOnce(Response.json({status:"completed"}))
      .mockResolvedValueOnce(Response.json(result({pages:[{page_num:1,blocks:[{text}]}]})));
    const doc = await sarvamClient.parseDocument(photo);
    expect(doc.extracted?.isPrescription).toBe(allowed);
    if (allowed) {
      expect(doc.extracted?.prescriptionSummary).not.toMatch(/woman|hand holding/i);
      expect(JSON.stringify(doc.lines)).not.toMatch(/woman|hand holding/i);
    }
    if (!allowed) {
      expect(doc.lines).toEqual([]);
      expect(doc.extracted?.prescriptionSummary).toBeUndefined();
    }
  });
  it.each([
    {isPrescription:true,lines:["A woman smiling at the camera"]},
    {isPrescription:false,lines:["Rx","Tab Naxdom 500"]},
    {lines:["A red backpack"]},
  ])("rejects a fallback without explicit and supported prescription evidence",async parsed=>{
    http.mockResolvedValueOnce(new Response(null,{status:503})).mockResolvedValueOnce(
      Response.json({choices:[{message:{content:JSON.stringify(parsed)}}]}));
    const doc = await sarvamClient.parseDocument(photo);
    if (parsed.isPrescription === false) expect(doc.extracted?.unclearSubject).toBe(true);
    else expect(doc.extracted?.notMedicine).toBe(true);
    expect(doc.lines).toEqual([]);
  });
  it("keeps separate pack text and ignores background descriptions", async () => {
    const lines = ["A person wearing glasses", "Naxdom 500 Tablets", "Naproxen 500 mg", "Domperidone 10 mg"];
    http.mockResolvedValueOnce(Response.json({choices:[{message:{content:JSON.stringify({
      brandName:"Naxdom 500", formulation:"Tablet", lines,
    })}}]}));
    const doc = await sarvamClient.parseDocument({...photo,scanMode:"pack"});
    expect(JSON.stringify(doc)).not.toContain("glasses");
    const scan = evaluateScan({scanId:"pack",revision:1,answers:[],packViews:[doc.extracted!]});
    expect(scan.product?.productId).toBe("naxdom-500");
  });
  it("requests a clearer view when OCR can't separate the instruction from a caption",async () => {
    http.mockResolvedValueOnce(new Response(null,{status:503})).mockResolvedValueOnce(
      Response.json({choices:[{message:{content:JSON.stringify({isPrescription:true,
        lines:["Rx","Tab A","A hand covering 500 mg"]})}}]}));
    const doc = await sarvamClient.parseDocument(photo);
    expect(doc.extracted?.unclearSubject).toBe(true);
    expect(doc.lines).toEqual([]);
  });
  it.each(Object.keys(guidance) as LocaleCode[])("requests Bulbul streaming for %s", async locale => {
    http.mockResolvedValue(new Response(new Uint8Array([1])));
    await sarvamClient.streamSpeech({locale,speed:"normal",text:"sample"});
    const [url,init] = http.mock.calls[0]!;
    expect(url).toContain("/text-to-speech/stream");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      language_code:(locale === "or" ? "od" : locale) + "-IN", model:"bulbul:v4-flash",speaker:expect.any(String),
    });
  });
  it("distinguishes a speech service failure from unclear speech",async()=>{
    http.mockResolvedValueOnce(new Response(null,{status:503}));
    await expect(sarvamClient.transcribeSpeech({locale:"en",audioBase64:"UklGRg=="})).rejects.toThrow("Speech recognition unavailable");
  });
  it("biases recognition toward scanned terms and keeps language confidence separate", async () => {
    http.mockResolvedValue(Response.json({transcript:"Naxdom",language_probability:0.99}));
    const heard = await sarvamClient.transcribeSpeech({locale:"or",audioBase64:"UklGRg==",keyterms:["Naxdom"]});
    const form = http.mock.calls[0]![1]!.body as FormData;
    expect(form.get("model")).toBe("saaras:v4");
    expect(form.get("mode")).toBe("codemix");
    expect(form.get("keyterms")).toBe('["Naxdom"]');
    expect(heard.confidence).toBeUndefined();
  });
  it("sends only the prior topic with a follow-up and respects a new topic", async () => {
    http.mockResolvedValue(Response.json({answers:{topic:{choice:"side_effects",confidence:0.97}}}));
    expect(await sarvamClient.classifyQuestion("And side effects?",false,"uses")).toBe("side_effects");
    expect(JSON.parse(String(http.mock.calls[0]![1]!.body)).state).toEqual({
      utterance:"And side effects?",previousTopic:"uses",
    });
  });
  it.each([["test",0.94,"test"],["care",0.6,"clarify"],["uses",1,"clarify"]] as const)(
    "restricts prescription topics (%s)", async (choice,confidence,expected) => {
      http.mockResolvedValue(Response.json({answers:{topic:{choice,confidence}}}));
      expect(await sarvamClient.classifyQuestion("ഏതൊക്കെ പരിശോധനകൾ?",true)).toBe(expected);
    },
  );
  it.each([["uses",0.95,"uses"],["side_effects",0.4,"clarify"],["refer",0.6,"refer"],["dose",1,"clarify"]] as const)(
    "limits Prism output to an allowed topic (%s)", async (choice,confidence,expected) => {
      http.mockResolvedValue(Response.json({answers:{topic:{choice,confidence}}}));
      expect(await sarvamClient.classifyQuestion("spoken request")).toBe(expected);
    });
});
