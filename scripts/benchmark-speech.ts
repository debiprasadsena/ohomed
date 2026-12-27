// Explicit live run only. One public catalogue example, no user audio or images.
import { guidance, type LocaleCode } from "@ohomed/contracts";
import { evaluateScan, evaluatePlayback } from "@ohomed/domain";
import { speechClip } from "../apps/api/src/speech";
import { localizeScanResponse } from "../apps/api/src/i18n/translator";

async function main() {
  if (!process.env.SARVAM_API_KEY) process.loadEnvFile();
  if (!process.env.SARVAM_API_KEY) throw new Error("SARVAM_API_KEY is required");
  const scan = evaluateScan({
    scanId:"benchmark", revision:1, answers:[],
    packViews:[{brandName:"Naxdom 500", formulation:"Tablet", evidenceLineIds:[],
      rawText:"Naxdom 500 Tablets Naproxen IP 500 mg Domperidone IP 10 mg"}],
  });
  for (const locale of Object.keys(guidance) as LocaleCode[]) {
    const request = {locale,scanId:scan.scanId,speed:"normal",section:"product"} as const;
    const playback = evaluatePlayback(scan,request);
    if (!playback.allowed || !playback.textToSpeak) throw new Error("Missing narration");
    const start = performance.now();
    const elapsed = () => Math.round(performance.now()-start);
    const clip = speechClip(playback.textToSpeak,request,true,scan);
    const screen = localizeScanResponse(scan,locale).then(elapsed);
    while (!clip.bytes && !clip.done) await clip.changed;
    const first = elapsed();
    const display = await screen;
    while (!clip.done) await clip.changed;
    console.log(JSON.stringify({ locale, screenMs:display, firstAudioMs:clip.failed ? null : first,
      gapMs:clip.failed ? null : Math.max(0,first-display), bytes:clip.bytes, failed:clip.failed }));
  }
}
void main();
