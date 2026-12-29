import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PassThrough, Readable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { sarvamClient } from "./sarvam/client.js";
import { handleRequest, server } from "./server.js";

// CI sandboxes may prohibit localhost listeners. Exercise the same request
// handler with in-memory streams while retaining socket integration by default.
const inMemory = process.env.OHOMED_TEST_TRANSPORT === "memory";
let baseUrl = "http://ohomed.test";

function request(url: string, init: RequestInit = {}): Promise<Response> {
  if (!inMemory) return fetch(url,init);
  const req = Object.assign(Readable.from(init.body ? [String(init.body)] : []), {
    method: init.method ?? "GET", url: new URL(url).pathname,
    headers: Object.fromEntries(new Headers(init.headers).entries()),
  });
  return new Promise((resolve,reject) => {
    const headers = new Headers();
    const res = Object.assign(new PassThrough(), {
      statusCode:200,
      setHeader(name:string,value:string) { headers.set(name,value); },
      appendHeader(name:string,value:string) { headers.append(name,value); },
    });
    const respond = () => resolve(new Response(Readable.toWeb(res) as ReadableStream<Uint8Array>, {
      status:res.statusCode, headers,
    }));
    res.once("readable",respond);
    void handleRequest(req as unknown as IncomingMessage,res as unknown as ServerResponse).catch(reject);
  });
}

beforeAll(async () => {
  process.env.SARVAM_API_KEY = "";
  if (inMemory) return;
  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

afterAll(async () => {
  if (inMemory) return;
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

describe("OhoMed API contracts", () => {
  it.each(["pack","prescription"] as const)("discards unrelated %s photos before signing a session",async scanMode => {
    vi.stubEnv("SARVAM_API_KEY","offline-test");
    const caption = "A person wearing a blue shirt";
    const parse = vi.spyOn(sarvamClient,"parseDocument").mockResolvedValue({
      provider:"sarvam_doc_ai", lines:[{lineId:"L1",text:caption}],
      extracted:scanMode === "pack" ? {rawText:caption, evidenceLineIds:["L1"]} :
        {isPrescription:true, prescriptionSummary:caption,evidenceLineIds:["L1"]},
    });
    try {
      const res = await request(baseUrl+"/api/scans", {method:"POST",body:JSON.stringify({
        source:"camera",scanMode,locale:"or",imageDataUrl:"data:image/jpeg;base64,/9j/4AAQSkZJRg==",consentAccepted:true,
      })});
      const scan = await res.json();
      expect(scan).toMatchObject({status:"unresolved",uncertainty:{reasonCode:"wrong_subject",offerPharmacistHelp:false}});
      expect(scan.uncertainty.explanation).toContain("ଏଠାରେ");
      expect(JSON.stringify(scan)).not.toContain(caption);
      expect(scan.sessionToken).toBeUndefined();
      expect(scan.product).toBeUndefined();
      expect(scan.documentText).toBeUndefined();
    } finally {parse.mockRestore(); vi.unstubAllEnvs();}
  });
  it("identifies a prescription submitted to the medicine scanner", async () => {
    vi.stubEnv("SARVAM_API_KEY", "offline-test");
    const parse = vi.spyOn(sarvamClient, "parseDocument").mockResolvedValue({
      provider: "sarvam_doc_ai", lines: [],
      extracted: {isPrescription: true, rawText: "Rx\nTab Naxdom 500\n1-0-1", prescriptionSummary: "Rx\nTab Naxdom 500\n1-0-1", evidenceLineIds: []},
    });
    try {
      const res = await request(baseUrl + "/api/scans", {method: "POST", body: JSON.stringify({
        source: "camera", scanMode: "pack", locale: "en", consentAccepted: true,
        imageDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })});
      expect(await res.json()).toMatchObject({status: "unresolved", uncertainty: {
        reasonCode: "wrong_subject", detectedSubject: "prescription",
      }});
    } finally { parse.mockRestore(); vi.unstubAllEnvs(); }
  });
  it("identifies a medicine submitted to the prescription scanner", async () => {
    vi.stubEnv("SARVAM_API_KEY", "offline-test");
    const parse = vi.spyOn(sarvamClient, "parseDocument").mockResolvedValue({
      provider: "sarvam_doc_ai", lines: [],
      extracted: {isPrescription: false, brandName: "Naxdom 500", formulation: "Tablet",
        ingredients: ["Naproxen 500 mg", "Domperidone 10 mg"], rawText: "Naxdom 500 Tablet Naproxen 500 mg Domperidone 10 mg", evidenceLineIds: []},
    });
    try {
      const res = await request(baseUrl + "/api/scans", {method: "POST", body: JSON.stringify({
        source: "camera", scanMode: "prescription", locale: "en", consentAccepted: true,
        imageDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })});
      expect(await res.json()).toMatchObject({status: "unresolved", uncertainty: {
        reasonCode: "wrong_subject", detectedSubject: "pack",
      }});
    } finally { parse.mockRestore(); vi.unstubAllEnvs(); }
  });
  it.each([false,true])("exposes only opt-in prescription counts and timings (trial %s)",async trial => {
    vi.stubEnv("SARVAM_API_KEY","offline-test");
    vi.stubEnv("OHOMED_RX_TRIAL",trial ? "1" : "");
    const parse = vi.spyOn(sarvamClient,"parseDocument").mockImplementation(async ({trace})=>{
      trace?.("ocr-lines",3);
      return {provider:"sarvam_doc_ai",lines:[],extracted:{
        isPrescription:true, prescriptionSummary:"Patient: Demo Person\nRx\nTests: CBC", evidenceLineIds:[],
      }};
    });
    try {
      const response = await request(baseUrl+"/api/scans",{method:"POST",body:JSON.stringify({
        source:"camera",scanMode:"prescription",locale:"en",consentAccepted:true,
        imageDataUrl:"data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })});
      const metrics = response.headers.get("Server-Timing");
      if (!trial) expect(metrics).toBeNull();
      else {
        expect(metrics).toContain("rx-ocr-lines");
        expect(metrics).toContain("rx-retained-lines");
        expect(metrics).not.toMatch(/Demo|CBC|Patient|jpeg|base64/);
      }
    } finally { parse.mockRestore(); vi.unstubAllEnvs(); }
  });
  it("separates handwriting failure from partial results and omits the damaged order",async()=>{
    vi.stubEnv("SARVAM_API_KEY","offline-test");
    const parse=vi.spyOn(sarvamClient,"parseDocument")
      .mockResolvedValueOnce({provider:"sarvam_doc_ai",lines:[],readingIssue:"handwriting",
        extracted:{unclearSubject:true,evidenceLineIds:[]}})
      .mockResolvedValueOnce({provider:"sarvam_doc_ai",lines:[],extracted:{isPrescription:true,
        prescriptionSummary:"Rx\nTab Example [unclear]\n1-0-1\nTests: CBC",evidenceLineIds:[]}});
    const scan=async()=> (await request(baseUrl+"/api/scans",{method:"POST",body:JSON.stringify({
      source:"camera",scanMode:"prescription",locale:"en",consentAccepted:true,
      imageDataUrl:"data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    })})).json();
    try {
      expect(await scan()).toMatchObject({status:"unresolved",uncertainty:{readingIssue:"handwriting"}});
      const partial=await scan();
      expect(partial).toMatchObject({status:"identified",documentPartial:true,documentText:"CBC"});
      expect(JSON.stringify(partial)).not.toMatch(/Tab Example|1-0-1/);
    } finally {parse.mockRestore(); vi.unstubAllEnvs();}
  });

  it("answers scan questions without authorizing private document playback",async () => {
    vi.stubEnv("SARVAM_API_KEY","offline-test");
    const prescriptionSummary = "City Hospital\nPatient: Demo Person\nRx\nTab Naxdom 500\nTests: CBC\nAdvice: Rest\nPhone: 9999999999";
    const parse = vi.spyOn(sarvamClient,"parseDocument").mockResolvedValue({
      provider:"sarvam_doc_ai",lines:[],extracted:{isPrescription:true,prescriptionSummary,evidenceLineIds:[]},
    });
    const transcribe = vi.spyOn(sarvamClient,"transcribeSpeech").mockResolvedValue({
      provider:"sarvam_saaras",transcript:"Read this",needsConfirmation:false,
    });
    const classify = vi.spyOn(sarvamClient,"classifyQuestion").mockResolvedValueOnce("read").mockResolvedValue("refer");
    const synth = vi.spyOn(sarvamClient,"streamSpeech").mockImplementation(async () =>
      new ReadableStream({start(c){c.enqueue(new Uint8Array([1]));c.close();}}));
    try {
      const scan = await (await request(baseUrl+"/api/scans",{method:"POST",body:JSON.stringify({
        source:"camera",scanMode:"prescription",locale:"en",consentAccepted:true,
        imageDataUrl:"data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })})).json();
      expect(scan.documentText).toBe("Tab Naxdom 500\n\nCBC\n\nRest");
      expect(scan.documentSections.map((s:{kind:string}) => s.kind)).toEqual(["medicine","test","care"]);
      const token = Buffer.from(scan.sessionToken.split(".")[0],"base64url").toString();
      expect(JSON.stringify(scan) + token).not.toMatch(/Demo Person|City Hospital|9999999999/);
      const post = (path:string, body:object) => request(baseUrl+path,{method:"POST",
        headers:{"X-OhoMed-Session":scan.sessionToken},body:JSON.stringify({locale:"en",revision:1,...body})});
      const ask = () => post("/api/scans/"+scan.scanId+"/voice-answer",
        {questionId:"ask-document",audioBase64:"UklGRg=="});
      const listen = (confirmedPrivatePlayback:boolean) => post("/api/results/"+scan.scanId+"/playback",
        {section:"document",speed:"normal",scanId:scan.scanId,confirmedPrivatePlayback});
      expect(await (await ask()).json()).toMatchObject({showDocument:true});
      expect(classify).toHaveBeenCalledWith("Read this",true,undefined);
      expect((await listen(false)).status).toBe(403);
      expect(synth).not.toHaveBeenCalled();
      const privateTurn = await (await ask()).json() as {topic?:string; answer?:string; turnId?:string};
      expect(privateTurn).toMatchObject({topic:"refer",answer:expect.stringContaining("pharmacist")});
      expect(privateTurn.turnId).toMatch(/^turn_/);
      transcribe.mockRejectedValueOnce(new Error("offline"));
      expect((await ask()).status).toBe(503);
      classify.mockResolvedValueOnce("clarify");
      const retry = await (await ask()).json();
      expect(retry).toMatchObject({showTopics:true,answer:"I didn’t catch that. Tap a topic below or ask again."});
      const selected = await (await post("/api/scans/"+scan.scanId+"/voice-answer",
        {questionId:"ask-document",choice:"test",previousTurnId:retry.turnId})).json();
      expect(selected).toMatchObject({showTopics:false,answer:"Lab tests\nCBC"});
      const topicPlayback = (confirmedPrivatePlayback:boolean) => post("/api/results/"+scan.scanId+"/playback",{
        scanId:scan.scanId,section:"clarify",documentTopic:"care",speed:"normal",confirmedPrivatePlayback,
      });
      expect((await topicPlayback(false)).status).toBe(403);
      expect(await (await topicPlayback(true)).json()).toMatchObject({allowed:true,textToSpeak:"Care & follow-up\nRest"});
      transcribe.mockResolvedValueOnce({provider:"sarvam_saaras",transcript:"Tell me about fever medicines",needsConfirmation:false});
      const fever = await (await ask()).json();
      expect(fever.guide.kind).toBe("adult-fever");
      expect((await post("/api/results/"+scan.scanId+"/playback", {
        scanId:scan.scanId,section:"clarify",speed:"normal",turnId:fever.turnId,
        confirmedPrivatePlayback:false,
      })).status).toBe(403);
      expect((await listen(false)).status).toBe(403);
      expect(synth.mock.calls[0]?.[0].text).not.toContain("Naxdom");
      expect(await (await listen(true)).json()).toMatchObject({allowed:true,textToSpeak:expect.stringContaining("Medicines\nTab Naxdom 500\n\nLab tests\nCBC\n\nCare & follow-up\nRest")});
    } finally {
      parse.mockRestore();transcribe.mockRestore();classify.mockRestore();synth.mockRestore();vi.unstubAllEnvs();
    }
  });
  it("keeps prescription follow-ups in the current voice context", async () => {
    vi.stubEnv("SARVAM_API_KEY", "offline-test");
    const parse = vi.spyOn(sarvamClient, "parseDocument").mockResolvedValue({
      provider: "sarvam_doc_ai", lines: [], extracted: {
        isPrescription: true,
        prescriptionSummary: "Rx\nTests\nCBC\nLFT\nAfter 3 months",
        evidenceLineIds: [],
      },
    });
    const transcribe = vi.spyOn(sarvamClient, "transcribeSpeech")
      .mockResolvedValueOnce({provider: "sarvam_saaras", transcript: "Which tests are listed after three months?", needsConfirmation: false})
      .mockResolvedValueOnce({provider: "sarvam_saaras", transcript: "What about the second one?", needsConfirmation: false})
      .mockResolvedValue({provider: "sarvam_saaras", transcript: "What about the second one?", needsConfirmation: false});
    const classify = vi.spyOn(sarvamClient, "classifyQuestion");
    try {
      const scan = await (await request(baseUrl + "/api/scans", {method: "POST", body: JSON.stringify({
        source: "camera", scanMode: "prescription", locale: "en", consentAccepted: true,
        imageDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })})).json();
      const ask = (audioBase64?: string,previousTurnId?:string,choice?:string) => request(baseUrl + "/api/scans/" + scan.scanId + "/voice-answer", {
        method: "POST", headers: {"X-OhoMed-Session": scan.sessionToken},
        body: JSON.stringify({locale: "en", revision: 1, questionId: "ask-document", audioBase64,previousTurnId,choice}),
      });
      const first = await (await ask("first")).json();
      expect(first.answer).toContain("CBC");
      expect(first.answer).toContain("LFT");
      expect(first.turnId).toMatch(/^turn_/);
      const tapped = await (await ask(undefined,undefined,"test")).json();
      expect(tapped.answer).toContain("LFT");
      expect(transcribe).toHaveBeenCalledTimes(1);
      expect((await ask(undefined,undefined,"uses")).status).toBe(400);
      const privateReplay = await request(baseUrl+"/api/results/"+scan.scanId+"/playback",{
        method:"POST",headers:{"X-OhoMed-Session":scan.sessionToken},
        body:JSON.stringify({scanId:scan.scanId,locale:"en",revision:1,speed:"normal",section:"clarify",turnId:tapped.turnId}),
      });
      expect(privateReplay.status).toBe(403);
      const second = await (await ask("second",tapped.turnId)).json();
      expect(second.answer).toContain("LFT");
      expect(second.answer).toContain("second");
      expect(classify).not.toHaveBeenCalled();
      const fresh = await (await request(baseUrl + "/api/scans", {method: "POST", body: JSON.stringify({
        source: "camera", scanMode: "prescription", locale: "en", consentAccepted: true,
        imageDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })})).json();
      const missingContext = await (await request(baseUrl + "/api/scans/" + fresh.scanId + "/voice-answer", {
        method: "POST", headers: {"X-OhoMed-Session": fresh.sessionToken},
        body: JSON.stringify({locale: "en", revision: 1, questionId: "ask-document", audioBase64: "fresh",previousTurnId:first.turnId}),
      })).json();
      expect(missingContext.answer).toContain("do not have that item");
    } finally {
      parse.mockRestore(); transcribe.mockRestore(); classify.mockRestore(); vi.unstubAllEnvs();
    }
  });
  it("lets a Malayalam speaker finish a cut strip early without supplying a product", async () => {
    vi.stubEnv("SARVAM_API_KEY","offline-test");
    const parse = vi.spyOn(sarvamClient,"parseDocument").mockResolvedValueOnce({
      provider:"sarvam_doc_ai", lines:[], extracted:{cutStrip:true, evidenceLineIds:["L1"],
        partialFragments:["olo 650"], rawText:"olo 650 Tablets Paracetamol IP 650 mg"},
    });
    try {
      const first = await (await request(baseUrl+"/api/scans", {method:"POST", body:JSON.stringify({
        source:"camera", scanMode:"pack", locale:"ml", consentAccepted:true,
        imageDataUrl:"data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      })})).json();
      expect(first.question).toMatchObject({id:"pack-name",allowCantTell:true,printed:"Paracetamol IP 650 mg"});
      expect(first.question.prompt).toContain("പേരും");
      const answer = (answerValue:string) => request(baseUrl+"/api/scans/"+first.scanId+"/answers",{
        method:"POST", headers:{"X-OhoMed-Session":first.sessionToken},body:JSON.stringify({
          revision:1,questionId:first.question.id,cantTell:true,answerValue,
        }),
      });
      expect((await answer("Dolo 650")).status).toBe(400);
      const done = await (await answer("finish-strip")).json();
      expect(done).toMatchObject({revision:2,status:"unresolved",
        uncertainty:{stripIssue:"partial",printed:"Paracetamol IP 650 mg"}});
      expect(done.uncertainty.explanation).toContain("തിരിച്ചറിയാനായില്ല");
      expect(done.product).toBeUndefined();
      expect((await answer("finish-strip")).status).toBe(409);
    } finally { parse.mockRestore(); vi.unstubAllEnvs(); }
  });
  it("guides a flip, retains the scan, rejects stale views and streams before completion", async () => {
    vi.stubEnv("SARVAM_API_KEY", "offline-test");
    const parse = vi.spyOn(sarvamClient, "parseDocument")
      .mockResolvedValueOnce({ provider: "sarvam_doc_ai", lines: [],
        extracted: { frontSideOnly: true, evidenceLineIds: [] } })
      .mockResolvedValueOnce({ provider: "sarvam_doc_ai", lines: [],
        extracted: { brandName: "Naxdom 500", formulation: "Tablets", evidenceLineIds: ["L1"],
          rawText: "NAXDOM 500 Tablets Naproxen IP 500 mg Domperidone IP 10 mg" } });
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const synth = vi.spyOn(sarvamClient, "streamSpeech").mockResolvedValue(new ReadableStream({
      start(c) { controller = c; c.enqueue(new Uint8Array([1,2,3])); },
    }));
    const scan = (previous?: {scanId:string; revision:number}, token = "") =>
      request(baseUrl + "/api/scans", {
        method:"POST", headers: {"X-OhoMed-Session":token},
        body:JSON.stringify({ source:"camera", scanMode:"pack", previous, locale:"en",
          imageDataUrl:"data:image/jpeg;base64,/9j/4AAQSkZJRg==", consentAccepted:true }),
      });
    try {
      const first = await (await scan()).json();
      expect(first.question.id).toBe("pack-flip");
      expect(synth).not.toHaveBeenCalled();
      const previous = {scanId:first.scanId, revision:first.revision};
      expect((await scan(previous,"invalid")).status).toBe(409);
      const second = await (await scan(previous,first.sessionToken)).json();
      expect(second).toMatchObject({scanId:first.scanId,revision:2,status:"identified",
        product:{productId:"naxdom-500"},nonPrescription:{applicable:false}});
      expect((await scan(previous,first.sessionToken)).status).toBe(409);
      expect(parse).toHaveBeenCalledTimes(2);
      expect(synth).toHaveBeenCalledTimes(1);
      const response = await request(baseUrl + "/api/results/" + first.scanId + "/playback", {
        method:"POST",body:JSON.stringify({scanId:first.scanId, revision:2, locale:"en",
          section:"identity",speed:"normal",stream:true}),
      });
      expect(response.headers.get("content-type")).toBe("audio/mpeg");
      const reader = response.body!.getReader();
      expect((await reader.read()).value).toEqual(new Uint8Array([1,2,3]));
      controller.enqueue(new Uint8Array([4]));
      controller.close();
      expect((await reader.read()).value).toEqual(new Uint8Array([4]));
      expect((await reader.read()).done).toBe(true);
      expect(synth).toHaveBeenCalledTimes(1);
      const transcribe = vi.spyOn(sarvamClient,"transcribeSpeech").mockResolvedValue({
        provider:"sarvam_saaras",transcript:"How many should I take?",needsConfirmation:false,
      });
      const classify = vi.spyOn(sarvamClient,"classifyQuestion").mockResolvedValue("refer");
      try {
        const chip = await request(baseUrl + "/api/scans/" + first.scanId + "/voice-answer", {
          method:"POST",body:JSON.stringify({questionId:"ask-product",revision:2,locale:"en",choice:"ingredients"}),
        });
        expect(await chip.json()).toMatchObject({topic:"ingredients",turnId:expect.stringMatching(/^turn_/),
          answer:expect.stringContaining("Naproxen")});
        expect(transcribe).not.toHaveBeenCalled();
        expect(classify).not.toHaveBeenCalled();
        const ask = await request(baseUrl + "/api/scans/" + first.scanId + "/voice-answer", {
          method:"POST", body:JSON.stringify({questionId:"ask-product",revision:2,
            locale:"en",audioBase64:"UklGRg=="}),
        });
        expect(await ask.json()).toMatchObject({topic:"refer",answer:expect.stringContaining("doctor or pharmacist")});
        const spoken = async (transcript:string, needsConfirmation=false, previousTurnId?:string) => {
          transcribe.mockResolvedValueOnce({provider:"sarvam_saaras",transcript,needsConfirmation});
          const response = await request(baseUrl + "/api/scans/" + first.scanId + "/voice-answer", {
            method:"POST", body:JSON.stringify({questionId:"ask-product",revision:2,
              locale:"en",audioBase64:"UklGRg==",previousTurnId}),
          });
          expect(response.status).toBe(200);
          return response.json();
        };
        const question = "What medicines are commonly used for fever in adults?";
        const fever = await spoken(question);
        expect(fever).toMatchObject({answer:expect.stringContaining("pharmacist"),
          guide:{kind:"adult-fever", medicines:[{name:"Paracetamol"},{name:"Ibuprofen"}]}});
        expect((await spoken("Repeat that",false,fever.turnId)).guide).toEqual(fever.guide);
        const calls = classify.mock.calls.length;
        expect(await spoken("Which one should I take?",false,fever.turnId)).toMatchObject({topic:"refer"});
        expect(classify.mock.calls.length).toBe(calls);
        expect((await spoken(question,true)).guide).toBeUndefined();
        expect((await spoken("Can I take this for my fever?",false,fever.turnId)).guide).toBeUndefined();
        expect(transcribe.mock.calls[0]?.[0].keyterms).toEqual(["Naxdom 500","Naproxen","Domperidone"]);
      } finally {
        transcribe.mockRestore();
        classify.mockRestore();
      }
    } finally {
      parse.mockRestore();
      synth.mockRestore();
      vi.unstubAllEnvs();
    }
  });

  it("sets Cache-Control: no-store and enforces consent on POST /api/scans", async () => {
    const badRes = await request(`${baseUrl}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "sample", locale: "en" }),
    });
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get("cache-control")).toBe("no-store");
  });

  it("opens the handwritten demo as a private document with working topic chips",async()=>{
    const post=async(path:string,body:unknown)=>request(baseUrl+path,{method:"POST",body:JSON.stringify(body)});
    const scan=await (await post("/api/scans",{source:"sample",sampleId:"sample_handwritten_rx",
      scanMode:"prescription",locale:"en",consentAccepted:true})).json();
    expect(scan).toMatchObject({status:"identified",personalPrescription:{verificationState:"held"}});
    expect(scan.documentText).toContain("GlucoFict");
    const answer=await (await post("/api/scans/"+scan.scanId+"/voice-answer",{
      locale:"en",revision:scan.revision,questionId:"ask-document",choice:"medicine",
    })).json();
    expect(answer.answer).toContain(scan.documentText);
    const odia=await (await post("/api/scans/"+scan.scanId+"/voice-answer",{
      locale:"or",revision:scan.revision,questionId:"ask-document",choice:"medicine",
    })).json();
    expect(odia.answer).toContain("GlucoFict 500 mg — 1 tab OD ରାତି ଖାଇବା ପରେ");
    expect(odia.answer).toContain("ଔଷଧ");
    expect(answer.turnId).toMatch(/^turn_/);
    const playback=await post("/api/results/"+scan.scanId+"/playback",{scanId:scan.scanId,
      revision:scan.revision,locale:"en",speed:"normal",section:"clarify",turnId:answer.turnId});
    expect(playback.status).toBe(403);
  });

  it("runs full scan -> clarify -> identified -> playback -> revoke flow", async () => {
    const createRes = await request(`${baseUrl}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "sample",
        sampleId: "sample_clear_otc",
        consentAccepted: true,
        locale: "en",
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      scanId: string;
      status: string;
      revision: number;
      question: { id: string; revision: number };
    };
    expect(created.status).toBe("needs_clarification");

    // Stale revision should return 409
    const staleRes = await request(`${baseUrl}/api/scans/${created.scanId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: created.question.id,
        revision: 99,
        answerValue: "500 mg",
      }),
    });
    expect(staleRes.status).toBe(409);

    // Valid answer unlocks product
    const ansRes = await request(`${baseUrl}/api/scans/${created.scanId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: created.question.id,
        revision: created.question.revision,
        answerValue: "500 mg",
      }),
    });
    expect(ansRes.status).toBe(200);
    const identified = (await ansRes.json()) as { status: string; product?: { productId: string } };
    expect(identified.status).toBe("identified");
    expect(identified.product?.productId).toBe("fictirelief-500");

    // Revoke session
    const delRes = await request(`${baseUrl}/api/sessions/${created.scanId}`, {
      method: "DELETE",
    });
    expect(delRes.status).toBe(200);

    const afterDel = await request(`${baseUrl}/api/scans/${created.scanId}`);
    expect(afterDel.status).toBe(404);
  });

  it("rejects invalid images and never simulates a real photo without credentials", async () => {
    const invalidImgRes = await request(`${baseUrl}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "upload",
        imageDataUrl: "data:text/plain;base64,SGVsbG8=",
        consentAccepted: true,
        locale: "en",
      }),
    });
    expect(invalidImgRes.status).toBe(400);

    const validImgRes = await request(`${baseUrl}/api/scans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source: "upload",
        imageDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        consentAccepted: true,
        locale: "en",
      }),
    });
    expect(validImgRes.status).toBe(503);
  });

  it("transcribes demo voice answers offline", async () => {
    const sample = await request(baseUrl + "/api/scans", {
      method: "POST", body: JSON.stringify({ source:"sample", locale:"en", consentAccepted:true }),
    });
    const imgScan = (await sample.json()) as {
      scanId: string;
      status: string;
      question: { id: string; revision: number };
    };
    expect(imgScan.status).toBe("needs_clarification");

    const voiceRes = await request(`${baseUrl}/api/scans/${imgScan.scanId}/voice-answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId: imgScan.question.id,
        revision: imgScan.question.revision,
        locale: "en",
        audioBase64: "UklGRg==",
      }),
    });
    expect(voiceRes.status).toBe(200);
    const voiceData = (await voiceRes.json()) as { transcript: string; provider: string };
    expect(voiceData.transcript).toBe("500 mg");
    expect(voiceData.provider).toBe("mock");
  });
});
