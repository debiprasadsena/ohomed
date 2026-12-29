import { afterEach, expect, it, vi } from "vitest";
import { evaluateScan } from "@ohomed/domain";
import { localizeScanResponse } from "./i18n/translator.js";
import { sarvamClient } from "./sarvam/client.js";
import { speechClip, turnSpeech } from "./speech.js";
import { createSession, getSession, signSessionToken, type StoredScanSession } from "./store.js";

const request = {scanId:"speech", locale:"or", speed:"normal", section:"product"} as const;
const pack = {brandName:"Naxdom 500", formulation:"Tablet", evidenceLineIds:["L1"],
  rawText:"Naxdom 500 Tablets Naproxen 500 mg Domperidone 10 mg"};
const scan = evaluateScan({scanId:"speech", revision:1, answers:[], packViews:[pack]});

afterEach(() => { vi.restoreAllMocks(); });

it("uses uncached synthesis for the same language when streaming fails before playback",async()=>{
  vi.spyOn(sarvamClient,"streamSpeech").mockRejectedValue(new Error("offline"));
  const fallback=vi.spyOn(sarvamClient,"synthesizeSpeech").mockResolvedValue({
    provider:"sarvam_bulbul",audioBase64:"AQID",
  });
  const clip=turnSpeech("ପରୀକ୍ଷା CBC",request);
  while (!clip.done) await clip.changed;
  expect(clip.failed).toBe(false);
  expect(clip.bytes).toBe(3);
  expect(fallback).toHaveBeenCalledWith({text:"ପରୀକ୍ଷା CBC",locale:"or",speed:"normal",private:true});
});

it("shares screen translations and audio while retaining exact catalogue amounts", async () => {
  const translate = vi.spyOn(sarvamClient,"translateText").mockResolvedValue({
    provider:"sarvam_translate", translatedText:"ଔଷଧ",
  });
  const synth = vi.spyOn(sarvamClient,"streamSpeech").mockResolvedValue(
    new ReadableStream({ start(c) { c.enqueue(new Uint8Array([1])); c.close(); } })
  );
  const clip = speechClip("test", request, true, scan);
  expect(speechClip("test", request, true, scan)).toBe(clip);
  await localizeScanResponse(scan,"or");
  while (!clip.done) await clip.changed;
  expect(clip.failed).toBe(false);
  expect(turnSpeech(clip.narration!,request,true)).toBe(clip);
  expect(synth).toHaveBeenCalledTimes(1);
  expect(synth.mock.calls[0]?.[0].text).toContain("Naproxen 500 mg, Domperidone 10 mg");
  const lines = translate.mock.calls.map(([arg]) => arg.text);
  expect(lines.length).toBe(new Set(lines).size);
  expect(lines).not.toContain("test");
});

it("does not speak English through a native voice when translation is unavailable", async () => {
  vi.spyOn(sarvamClient,"translateText").mockRejectedValue(new Error("offline"));
  const synth = vi.spyOn(sarvamClient,"streamSpeech").mockRejectedValue(new Error("unused"));
  const clip = speechClip("offline", {...request,locale:"bn"}, true, scan);
  while (!clip.done) await clip.changed;
  expect(clip.failed).toBe(true);
  expect(synth).not.toHaveBeenCalled();
});

it("accepts a newer signed scan processed on another instance without rolling back", () => {
  const first: StoredScanSession = {scanId:"cross-process", revision:1, answers:[], locale:"or",
    createdAt: Date.now(), revoked:false, packViews:[{evidenceLineIds:[], frontSideOnly:true}]};
  createSession(first);
  const next = signSessionToken({...first, revision:2, packViews:[...first.packViews!,pack]});
  expect(getSession(first.scanId, next)?.revision).toBe(2);
  expect(getSession(first.scanId, signSessionToken(first))?.revision).toBe(2);
});

it("keeps guided Odia sections separate and preserves the label strengths", async () => {
  const { packNarration } = await import("./i18n/translator.js");
  const translate = vi.spyOn(sarvamClient, "translateText");
  const identity = await packNarration(scan, "or", "identity");
  expect(identity).toContain("Naxdom 500");
  expect(identity).not.toContain("Domperidone");
  const ingredients = await packNarration(scan, "or", "ingredients");
  expect(ingredients).toContain("Naproxen 500 mg, Domperidone 10 mg");
  expect(ingredients).not.toContain("Naxdom");
  expect(translate).not.toHaveBeenCalled();
});

it("keeps an unlisted label literal in Malayalam on screen and in speech", async () => {
  const result = evaluateScan({scanId:"speech", revision:1, answers:[], packViews:[{
    brandName:"Example 60K", formulation:"Capsule", evidenceLineIds:["L1"],
    ingredients:["Example"], rawText:"Example 60K Capsule Example 10 mg",
  }]});
  const localized = await localizeScanResponse(result, "ml");
  const panel = localized.uncertainty!;
  expect(panel.heading).toContain("“Example 60K”");
  expect(panel.explanation).toContain("സ്ഥിരീകരിച്ച");
  expect(localized.product).toBeUndefined();
  const synth = vi.spyOn(sarvamClient,"streamSpeech").mockResolvedValue(
    new ReadableStream({ start(c) { c.enqueue(new Uint8Array([1])); c.close(); } })
  );
  const clip = speechClip("test", {...request, locale:"ml", section:"help"}, false, result);
  while (!clip.done) await clip.changed;
  expect(synth.mock.calls[0]?.[0].text).toBe(
    [panel.heading, panel.explanation, panel.nextUsefulAction].join(" ")
  );
});

it("replays private turns verbatim without translating or sharing them", async () => {
  const translate = vi.spyOn(sarvamClient,"translateText");
  const synth = vi.spyOn(sarvamClient,"streamSpeech").mockImplementation(async () =>
    new ReadableStream({start(c) { c.enqueue(new Uint8Array([1])); c.close(); }}));
  const text = "ପରୀକ୍ଷା\nCBC";
  const first = turnSpeech(text,request);
  expect(turnSpeech(text,request)).not.toBe(first);
  expect(translate).not.toHaveBeenCalled();
  expect(synth).toHaveBeenCalledWith(expect.objectContaining({text,locale:"or"}));
});
