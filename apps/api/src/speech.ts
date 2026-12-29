import type { ServerResponse } from "node:http";
import { once } from "node:events";
import { packNarration } from "./i18n/translator.js";
import type { PlaybackRequest, ScanStateResponse } from "@ohomed/contracts";
import { sarvamClient, voiceIdentity } from "./sarvam/client.js";

// Keep the prefix while synthesis runs, so a player joining after the screen
// loads still receives the beginning. Cache only reusable catalogue narration.
class Clip {
  constructor(readonly voice: string) {}
  chunks: Buffer[] = [];
  bytes = 0;
  done = false;
  failed = false;
  narration?: string;
  private ready!: () => void;
  translated = new Promise<void>(resolve => { this.ready = resolve; });
  private notify!: () => void;
  changed = this.wait();
  private wait() {
    return new Promise<void>(resolve => { this.notify = resolve; });
  }
  private wake() {
    this.notify();
    this.changed = this.wait();
  }
  async produce(text: string, request: PlaybackRequest, pack?: ScanStateResponse, localized = false) {
    try {
      const {locale,speed} = request;
      if (localized) {
        // A turn already contains the exact localized words shown on screen.
      } else if (pack && locale !== "en") {
        text = await packNarration(pack,locale,request.section);
      } else if (locale !== "en" && request.section === "document") {
        // Never translate or cache private OCR text as medical directions.
        const boundary = text.indexOf("\n");
        if (boundary < 1) throw new Error("Missing warning");
        const warning = await sarvamClient.translateText({
          text:text.slice(0,boundary),sourceLocale:"en",targetLocale:locale,
        });
        if (warning.provider !== "sarvam_translate") throw new Error("Missing translation");
        text = warning.translatedText + " " + text.slice(boundary);
      } else if (locale !== "en") {
        const translated = await sarvamClient.translateText({text,sourceLocale:"en",targetLocale:locale});
        if (translated.provider !== "sarvam_translate" || !translated.translatedText.trim()) {
          throw new Error("Translation unavailable");
        }
        text = translated.translatedText;
      }
      this.narration = text;
      this.ready();
      // Avoid replaying a partial answer if the connection drops mid-stream.
      try {
        const stream = await sarvamClient.streamSpeech({text,locale,speed});
        for await (const chunk of stream) {
          if (!chunk.length) continue;
          this.bytes += chunk.length;
          if (this.bytes > 4_000_000) throw new Error("Clip too long");
          this.chunks.push(Buffer.from(chunk));
          this.wake();
        }
      } catch (error) {
        if (this.bytes) throw error;
      }
      if (!this.bytes) {
        const fallback = await sarvamClient.synthesizeSpeech({text,locale,speed,private:true});
        if (!fallback.audioBase64) throw new Error("No speech returned");
        const audio = Buffer.from(fallback.audioBase64,"base64");
        if (!audio.length || audio.length>4_000_000) throw new Error("Invalid clip");
        this.bytes=audio.length;
        this.chunks.push(audio);
      }
    } catch {
      this.failed = true;
    } finally {
      this.ready();
      this.done = true;
      this.wake();
    }
  }
  async send(res: ServerResponse) {
    let index = 0;
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("X-Accel-Buffering", "no");
    const disconnect = new AbortController();
    res.once("close", () => disconnect.abort());
    while (!res.destroyed) {
      if (this.failed) {
        if (res.headersSent) res.destroy();
        else { res.statusCode = 503; res.end(); }
        return;
      }
      if (index < this.chunks.length) {
        if (!res.write(this.chunks[index++])) {
          await once(res, "drain", {signal:disconnect.signal}).catch(() => {});
        }
      } else if (this.done) {
        res.end();
        return;
      } else await this.changed;
    }
  }
}

export function turnSpeech(text:string, request:PlaybackRequest, reusable = false) {
  const voice = voiceIdentity(request.locale,request.speed);
  if (reusable) {
    for (const cached of clips.values()) {
      if (cached.voice === voice && cached.narration === text && !cached.failed) return cached;
    }
  }
  const clip = new Clip(voice);
  void clip.produce(text, request, undefined, true);
  return clip;
}

const clips = new Map<string, Clip>();
export function speechClip(text: string, request: PlaybackRequest, reusable: boolean, pack?: ScanStateResponse) {
  const key = JSON.stringify([pack?.product?.productId,request.section,text,voiceIdentity(request.locale,request.speed)]);
  const prior = reusable && clips.get(key);
  if (prior) return prior;
  const clip = new Clip(voiceIdentity(request.locale,request.speed));
  if (reusable) {
    if (clips.size >= 32) clips.delete(clips.keys().next().value!);
    clips.set(key,clip);
  }
  void clip.produce(text,request,pack).then(() => {
    if ((clip.failed || clip.bytes > 750_000) && clips.get(key) === clip) clips.delete(key);
  });
  return clip;
}
