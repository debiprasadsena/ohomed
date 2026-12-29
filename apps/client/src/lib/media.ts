import { mark, pauseMs } from "./trial";
import { hasWrittenPage, pageEdges, printRegion, writingDetail } from "./quality";
export interface PickedImage {
  fileName: string;
  tooLarge?: boolean;
  previewUrl: string;
  dataUrl: string;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeStream: MediaStream | null = null;
let cameraGeneration = 0;

// 1-frame silent WAV to unlock iOS/Safari audio inside synchronous user tap handlers
const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function getSharedAudio(): HTMLAudioElement {
  if (!activeAudioEl) {
    activeAudioEl = new Audio();
  }
  return activeAudioEl;
}

let objectUrl: string | undefined;
let playing: AbortController | undefined;

// Do not hand prescription text to a remote OS voice or a different language.
export function localVoice(voices: SpeechSynthesisVoice[],locale:string) {
  return voices.find(v=>v.localService && v.lang.toLowerCase().split(/[-_]/)[0]===locale);
}

export async function speakOnDevice(text:string,locale:string,rate:number,signal:AbortSignal,onStart:()=>void) {
  signal.throwIfAborted();
  const synth=window.speechSynthesis;
  const voice=synth && localVoice(synth.getVoices(),locale);
  if (!voice || document.hidden) throw new Error("No local voice");
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.voice=voice;
  utterance.lang=voice.lang;
  utterance.rate=rate;
  await new Promise<void>((resolve,reject)=>{
    const cancel=()=>{ finish(); reject(new Error("Speech interrupted")); synth.cancel(); };
    signal.addEventListener("abort",cancel,{once:true});
    const timer=window.setTimeout(cancel,6000);
    utterance.onstart=()=>{
      window.clearTimeout(timer);
      if (!signal.aborted) onStart();
    };
    const finish=()=>{
      window.clearTimeout(timer);
      signal.removeEventListener("abort",cancel);
    };
    utterance.onend=()=>{finish();resolve();};
    utterance.onerror=()=>{finish();reject(new Error("Local speech unavailable"));};
    try { synth.speak(utterance); } catch (error) { finish(); reject(error); }
  });
}

function waitFor(target: EventTarget, event: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const handlers = new AbortController();
    const finish = (ok: boolean) => {
      handlers.abort();
      if (ok) resolve();
      else reject(new Error("Audio interrupted"));
    };
    target.addEventListener(event, () => finish(true), { signal: handlers.signal });
    target.addEventListener("error", () => finish(false), { signal: handlers.signal });
    signal.addEventListener("abort", () => finish(false), { signal: handlers.signal });
  });
}

export const mediaPlayer = {
  unlock() {
    const audio = getSharedAudio();
    if (!audio.paused) return;
    audio.src = SILENT_WAV;
    audio.volume = 0;
    void audio.play().then(() => {
      if (audio.src === SILENT_WAV) audio.pause();
    }).catch(() => {});
  },
  setPlaybackRate(rate: number) {
    if (playing && activeAudioEl) activeAudioEl.playbackRate = rate;
  },
  position() {
    return playing && activeAudioEl ? activeAudioEl.currentTime || 0 : 0;
  },
  fractionPlayed() {
    const audio = activeAudioEl;
    if (!audio || !playing || !Number.isFinite(audio.duration) || audio.duration <= 0) return null;
    return Math.min(1, audio.currentTime / audio.duration);
  },
  pause() {
    activeAudioEl?.pause();
  },
  async resume() {
    if (!playing || !activeAudioEl) throw new Error("Playback stopped");
    await activeAudioEl.play();
  },
  stop() {
    playing?.abort();
    playing = undefined;
    if (activeAudioEl) {
      activeAudioEl.pause();
      activeAudioEl.removeAttribute("src");
      activeAudioEl.load();
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
  },
  async play(source: string | ((signal: AbortSignal) => Promise<Response>), onStart?: () => void, getRate?: () => number, offset = 0) {
    this.stop();
    playing = new AbortController();
    const { signal } = playing;
    const audio = getSharedAudio();
    audio.volume = 1;
    const start = async (url: string) => {
      signal.throwIfAborted();
      const metadata = offset > 0 ? waitFor(audio, "loadedmetadata", signal) : null;
      audio.src = url;
      if (metadata) {
        await metadata;
        signal.throwIfAborted();
        // Leave a short overlap so a question never cuts off a word.
        if (offset < audio.duration) audio.currentTime = Math.max(0,offset - 0.35);
      }
      audio.playbackRate = getRate?.() ?? 1;
      await audio.play();
      signal.throwIfAborted();
      onStart?.();
      await waitFor(audio, "ended", signal);
    };
    try {
      if (typeof source === "string") return await start(source);
      const response = await source(signal);
      signal.throwIfAborted();
      if (!response.ok || !response.body || !response.headers.get("content-type")?.startsWith("audio/")) {
        throw new Error("Audio unavailable");
      }
      // Safari versions without MP3 MediaSource support still use the same Sarvam voice.
      if (offset > 0 || !window.MediaSource?.isTypeSupported("audio/mpeg")) {
        const blob = await response.blob();
        signal.throwIfAborted();
        objectUrl = URL.createObjectURL(blob);
        return await start(objectUrl);
      }
      const stream = new MediaSource();
      objectUrl = URL.createObjectURL(stream);
      const open = waitFor(stream, "sourceopen", signal);
      const playback = start(objectUrl);
      const pump = async () => {
        await open;
        const buffer = stream.addSourceBuffer("audio/mpeg");
        const reader = response.body!.getReader();
        for (;;) {
          const {done,value} = await reader.read();
          signal.throwIfAborted();
          if (done) break;
          buffer.appendBuffer(value);
          await waitFor(buffer, "updateend", signal);
        }
        stream.endOfStream();
      };
      await Promise.all([playback, pump()]);
    } finally {
      if (!signal.aborted) this.stop();
    }
  },
};

function computeCanvasSharpness(canvas: HTMLCanvasElement, checkLabel = false): number {
  const probe = document.createElement("canvas");
  const scale = 540 / Math.max(1,canvas.width,canvas.height);
  probe.width = checkLabel ? 160 : Math.max(1,Math.round(canvas.width*scale));
  probe.height = checkLabel ? 120 : Math.max(1,Math.round(canvas.height*scale));
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return 999;
  ctx.drawImage(canvas, 0, 0, probe.width, probe.height);
  const data = ctx.getImageData(0, 0, probe.width, probe.height).data;
  const total = probe.width * probe.height;
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    luma[i] = data[p]! * 0.3 + data[p + 1]! * 0.59 + data[p + 2]! * 0.11;
  }
  let lapSum = 0;
  let count = 0;
  for (let y = 1; y < probe.height - 1; y++) {
    const row = y * probe.width;
    for (let x = 1; x < probe.width - 1; x++) {
      const idx = row + x;
      const lap = Math.abs(
        4 * luma[idx]! - luma[idx - 1]! - luma[idx + 1]! - luma[idx - probe.width]! - luma[idx + probe.width]!
      );
      lapSum += lap;
      count += 1;
    }
  }
  const score = count > 0 ? lapSum / count : 0;
  // A small sharp label can occupy only a fraction of the guide.
  if (checkLabel && score < 5.5 && printRegion(new Uint8Array(luma), probe.width).printed) return 5.5;
  if (!checkLabel && score < 5.5 && hasWrittenPage(data,probe.width)) return 5.5;
  return score;
}

export async function prepareUpload(dataUrl: string, isPack: boolean): Promise<string | null> {
  if (dataUrl.startsWith("data:application/pdf")) return dataUrl;
  const img = new Image();
  img.src = dataUrl;
  try {
    await img.decode();
  } catch {
    return null;
  }
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  const longest = Math.max(img.width, img.height);
  const draw = (limit: number) => {
    const scale = Math.min(1, limit / longest);
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
  draw(isPack ? 640 : 1440);
  if (computeCanvasSharpness(canvas, isPack) < 5.5) return null;
  // Keep small originals. Bound large phone uploads without decoding them twice.
  if (!isPack || (longest <= 1600 && dataUrl.length < 3_800_000)) return dataUrl;
  draw(1600);
  const compressed = canvas.toDataURL("image/jpeg", 0.88);
  return compressed.length < dataUrl.length ? compressed : dataUrl;
}

function enhanceDocumentCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = imgData;
  const totalPixels = data.length / 4;
  if (totalPixels === 0) return canvas;

  // Estimate dark ink & paper levels conservatively so faint blue/black pen ink is NEVER washed out
  const step = Math.max(1, Math.floor(totalPixels / 2500));
  const samples: number[] = [];
  for (let i = 0; i < totalPixels; i += step) {
    const p = i * 4;
    samples.push((data[p]! * 3 + data[p + 1]! * 6 + data[p + 2]!) / 10);
  }
  samples.sort((a, b) => a - b);
  const paperWhite = Math.max(205, samples[Math.floor(samples.length * 0.94)] ?? 235);
  const inkFloor = Math.min(55, samples[Math.floor(samples.length * 0.05)] ?? 25);
  const span = Math.max(120, paperWhite - inkFloor);

  for (let i = 0; i < data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const v = data[i + c]!;
      const norm = Math.max(0, Math.min(1, (v - inkFloor) / span));
      // Mild ink-preserving contrast: darken dark/mid ink strokes slightly, keep paper natural
      const curved = norm < 0.58 ? norm * 0.85 : 0.493 + (norm - 0.58) * 1.207;
      data[i + c] = Math.max(0, Math.min(255, Math.round(curved * 255)));
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

function autoCropDocumentCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const sampleW = 160;
  const sampleH = 160;
  const probe = document.createElement("canvas");
  probe.width = sampleW;
  probe.height = sampleH;
  const pCtx = probe.getContext("2d");
  if (!pCtx) return source;
  pCtx.drawImage(source, 0, 0, sampleW, sampleH);
  const { data } = pCtx.getImageData(0, 0, sampleW, sampleH);

  // Compute luma + local contrast to isolate bright/printed paper from darker background
  const luma = new Float32Array(sampleW * sampleH);
  let lumaSum = 0;
  for (let i = 0; i < sampleW * sampleH; i++) {
    const p = i * 4;
    const yVal = (data[p]! * 3 + data[p + 1]! * 6 + data[p + 2]!) / 10;
    luma[i] = yVal;
    lumaSum += yVal;
  }
  const meanLuma = lumaSum / (sampleW * sampleH);
  const edges=pageEdges(luma,sampleW);
  if(edges) {
    // Correct mild horizontal perspective one scanline at a time, keeping
    // margins beyond the detected edges and the full vertical field.
    const {first,last}=edges;
    const rectified=document.createElement("canvas");
    const dx=source.width/sampleW;
    rectified.width=Math.ceil(dx*(Math.max(first.right-first.left,last.right-last.left)+9));
    rectified.height=source.height;
    const out=rectified.getContext("2d");
    if(out) {
      for(let y=0;y<source.height;y++) {
        const t=Math.max(0,Math.min(1,(y*sampleH/source.height-first.y)/(last.y-first.y)));
        const left=first.left+(last.left-first.left)*t-4;
        const right=first.right+(last.right-first.right)*t+5;
        out.drawImage(source,left*dx,y,(right-left)*dx,1,0,y,rectified.width,1);
      }
      return enhanceDocumentCanvas(rectified);
    }
  }
  const brightThreshold = Math.max(115, meanLuma * 0.92);

  const colHits = new Int32Array(sampleW);
  const rowHits = new Int32Array(sampleH);
  for (let y = 2; y < sampleH - 2; y++) {
    for (let x = 2; x < sampleW - 2; x++) {
      const idx = y * sampleW + x;
      const edge =
        Math.abs(luma[idx]! - luma[idx - 1]!) +
        Math.abs(luma[idx]! - luma[idx - sampleW]!);
      if (luma[idx]! >= brightThreshold || edge > 26) {
        colHits[x]! += 1;
        rowHits[y]! += 1;
      }
    }
  }

  const minRowSupport = Math.round(sampleW * 0.14);
  const minColSupport = Math.round(sampleH * 0.14);
  let minX = 0;
  let maxX = sampleW - 1;
  let minY = 0;
  let maxY = sampleH - 1;
  while (minX < sampleW - 1 && colHits[minX]! < minColSupport) minX++;
  while (maxX > minX && colHits[maxX]! < minColSupport) maxX--;
  while (minY < sampleH - 1 && rowHits[minY]! < minRowSupport) minY++;
  while (maxY > minY && rowHits[maxY]! < minRowSupport) maxY--;

  const padX = Math.round((maxX - minX) * 0.04);
  const padY = Math.round((maxY - minY) * 0.04);
  minX = Math.max(0, minX - padX);
  minY = Math.max(0, minY - padY);
  maxX = Math.min(sampleW - 1, maxX + padX);
  maxY = Math.min(sampleH - 1, maxY + padY);

  const fracW = (maxX - minX) / sampleW;
  const fracH = (maxY - minY) / sampleH;
  const areaFrac = fracW * fracH;
  if (areaFrac < 0.25 || areaFrac > 0.92 || fracW < 0.35 || fracH < 0.35) {
    return enhanceDocumentCanvas(source);
  }

  const sx = Math.round((minX / sampleW) * source.width);
  const sy = Math.round((minY / sampleH) * source.height);
  const sw = Math.max(64, Math.round(fracW * source.width));
  const sh = Math.max(64, Math.round(fracH * source.height));
  const cropped = document.createElement("canvas");
  cropped.width = sw;
  cropped.height = sh;
  const cCtx = cropped.getContext("2d");
  if (!cCtx) return enhanceDocumentCanvas(source);
  cCtx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  return enhanceDocumentCanvas(cropped);
}

// Keep pen strokes at full capture resolution where possible. The wire
// limit includes the base64 expansion and data URL prefix.
export function encodePage(canvas:HTMLCanvasElement):string {
  const page = canvas;
  for (const quality of [0.92,0.84,0.74]) {
    const url = page.toDataURL("image/jpeg",quality);
    if (url.length < 3_950_000) return url;
  }
  const smaller = document.createElement("canvas");
  const scale = Math.min(1,1440 / Math.max(page.width,page.height));
  smaller.width = Math.max(1,Math.round(page.width*scale));
  smaller.height = Math.max(1,Math.round(page.height*scale));
  smaller.getContext("2d")!.drawImage(page,0,0,smaller.width,smaller.height);
  return smaller.toDataURL("image/jpeg",0.8);
}

export async function autoCropDocumentDataUrl(dataUrl: string): Promise<string> {
  if (dataUrl.startsWith("data:application/pdf")) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      const scale = Math.min(1,2560/Math.max(w,h));
      canvas.width = Math.max(1,Math.round(w*scale));
      canvas.height = Math.max(1,Math.round(h*scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0,canvas.width,canvas.height);
      const cropped = autoCropDocumentCanvas(canvas);
      mark("rx-upload", {width:canvas.width, height:canvas.height,
        cropWidth:cropped.width, cropHeight:cropped.height});
      resolve(encodePage(cropped));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export const cameraController = {
  isSupported(): boolean {
    return Boolean(navigator.mediaDevices?.getUserMedia);
  },
  async start(videoEl: HTMLVideoElement): Promise<void> {
    this.stop();
    const generation = cameraGeneration;
    if (!window.isSecureContext) {
      throw new Error(
        "Camera needs http://localhost:5173 on desktop or HTTPS on mobile. Use Upload photo below."
      );
    }
    if (!this.isSupported()) {
      throw new Error("Camera is unavailable in this browser. Use Upload photo below.");
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
    if (generation !== cameraGeneration) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    activeStream = stream;
    videoEl.srcObject = stream;
    await videoEl.play();
  },
  region(videoEl: HTMLVideoElement, guideEl?: HTMLElement | null) {
    let sx = 0;
    let sy = 0;
    let sw = videoEl.videoWidth;
    let sh = videoEl.videoHeight;

    if (guideEl) {
      const vRect = videoEl.getBoundingClientRect();
      const gRect = guideEl.getBoundingClientRect();
      if (vRect.width > 0 && vRect.height > 0 && gRect.width > 0 && gRect.height > 0) {
        // Map screen coordinates to video pixels accounting for object-fit: cover
        const scale = Math.max(vRect.width / videoEl.videoWidth, vRect.height / videoEl.videoHeight);
        const renderedW = videoEl.videoWidth * scale;
        const renderedH = videoEl.videoHeight * scale;
        const offsetX = (vRect.width - renderedW) / 2;
        const offsetY = (vRect.height - renderedH) / 2;

        sx = Math.max(0, Math.round((gRect.left - vRect.left - offsetX) / scale));
        sy = Math.max(0, Math.round((gRect.top - vRect.top - offsetY) / scale));
        sw = Math.min(videoEl.videoWidth - sx, Math.max(64, Math.round(gRect.width / scale)));
        sh = Math.min(videoEl.videoHeight - sy, Math.max(64, Math.round(gRect.height / scale)));
      }
    }

    return {sx,sy,sw,sh};
  },
  capture(
    videoEl: HTMLVideoElement,
    guideEl?: HTMLElement | null,
    maxDim = 1080,
    autoCropDoc = false
  ): (PickedImage & { isBlurry: boolean; sharpness: number }) | null {
    const canvas = this.snapshot(videoEl, autoCropDoc ? null : guideEl, maxDim);
    return canvas && this.encode(canvas, maxDim, autoCropDoc);
  },
  snapshot(videoEl: HTMLVideoElement, guideEl: HTMLElement | null | undefined, maxDim: number) {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return null;

    const {sx,sy,sw,sh} = this.region(videoEl,guideEl);

    const outScale = Math.min(1, maxDim / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * outScale);
    canvas.height = Math.round(sh * outScale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas;
  },
  writingScore(canvas: HTMLCanvasElement) {
    // The 120px motion probe aliases fine strokes and can favor a blurred frame.
    const probe = document.createElement("canvas");
    probe.width = 360;
    probe.height = 540;
    const ctx = probe.getContext("2d");
    if (!ctx) return 0;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(canvas,0,0,probe.width,probe.height);
    const pixels = ctx.getImageData(0,0,probe.width,probe.height).data;
    const green = new Uint8Array(probe.width * probe.height);
    for (let i=0; i<green.length; i++) green[i] = pixels[i*4+1]!;
    return writingDetail(green,probe.width);
  },
  encode(canvas: HTMLCanvasElement, maxDim: number, autoCropDoc: boolean) {
    const finalCanvas = autoCropDoc ? autoCropDocumentCanvas(canvas) : canvas;
    const sharpness = computeCanvasSharpness(finalCanvas, !autoCropDoc);
    const isBlurry = sharpness < 5.5;
    if (autoCropDoc) mark(isBlurry ? "rx-blur" : "rx-steady", {
      width: canvas.width, height: canvas.height, cropWidth: finalCanvas.width,
      cropHeight: finalCanvas.height, sharpness: Math.round(sharpness * 10) / 10
    });
    const dataUrl = autoCropDoc ? encodePage(finalCanvas) : finalCanvas.toDataURL("image/jpeg", maxDim > 1080 ? 0.85 : 0.82);
    return {
      fileName: `pack-capture-${Date.now()}.jpg`,
      previewUrl: dataUrl,
      dataUrl,
      isBlurry, sharpness,
    };
  },
  stop() {
    cameraGeneration++;
    if (activeStream) {
      for (const track of activeStream.getTracks()) track.stop();
      activeStream = null;
    }
  },
};

async function renderPdfFirstPageToJpeg(file: File): Promise<PickedImage | null> {
  try {
    const [pdfjsLib, worker, buffer] = await Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      file.arrayBuffer(),
    ]);
    pdfjsLib.GlobalWorkerOptions.workerSrc = worker.default;
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const maxDim = 1440;
    const scale = Math.min(2.5, maxDim / Math.max(baseViewport.width, baseViewport.height));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return {
      fileName: file.name.replace(/\.pdf$/i, ".jpg"),
      previewUrl: dataUrl,
      dataUrl,
    };
  } catch {
    return null;
  }
}

export function pickImageFile(allowPdf = false): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.oncancel = () => resolve(null);
    input.accept = allowPdf
      ? "image/jpeg,image/png,image/webp,image/*,application/pdf,.pdf"
      : "image/jpeg,image/png,image/webp,image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        if (file.size <= 2_990_000) {
          const preview = await renderPdfFirstPageToJpeg(file);
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result !== "string") return resolve(null);
            resolve({
              fileName: file.name,
              previewUrl: preview?.previewUrl ?? reader.result,
              dataUrl: reader.result,
            });
          };
          reader.readAsDataURL(file);
          return;
        }
        // Never silently substitute page one for a multi-page document.
        resolve({fileName:file.name, previewUrl:"", dataUrl:"", tooLarge:true});
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return resolve(null);
        resolve({
          fileName: file.name,
          previewUrl: URL.createObjectURL(file),
          dataUrl: reader.result,
        });
      };
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

let activeRecorder: MediaRecorder | null = null;
let recordedChunks: Blob[] = [];
let activeMicStream: MediaStream | null = null;
let vadTimer: number | null = null;
let recordingLimit: number | null = null;
let vadCtx: AudioContext | null = null;

function cleanupVad() {
  if (recordingLimit !== null) {
    window.clearTimeout(recordingLimit);
    recordingLimit = null;
  }
  if (vadTimer !== null) {
    window.clearInterval(vadTimer);
    vadTimer = null;
  }
  if (vadCtx) {
    void vadCtx.close().catch(() => {});
    vadCtx = null;
  }
}

let recordingGeneration = 0;
let speechDetected: boolean | undefined;
let lastSound = 0;
export const voiceRecorder = {
  isSupported(): boolean {
    return Boolean(window.isSecureContext && navigator.mediaDevices && typeof MediaRecorder !== "undefined");
  },
  hasSpeech() { return speechDetected; },
  lastSoundTime() { return lastSound; },
  async start(onAutoStop?: () => void, onLevel?: (level: number) => void, onSilence?: () => void): Promise<void> {
    this.cancel();
    if (!this.isSupported()) {
      throw new Error("Voice recording needs http://localhost:5173 or HTTPS.");
    }
    const generation = recordingGeneration;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (generation !== recordingGeneration) {
      stream.getTracks().forEach(track => track.stop());
      throw new Error("Recording cancelled");
    }
    activeMicStream = stream;
    speechDetected = undefined;
    lastSound = 0;
    recordedChunks = [];
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream);
      recorder.start(250);
    } catch (err) {
      this.cancel();
      throw err;
    }
    recorder.ondataavailable = (ev) => {
      if (generation !== recordingGeneration) return;
      if (ev.data.size > 0) recordedChunks.push(ev.data);
    };
    activeRecorder = recorder;

    // Voice Activity Detection: auto-stop after a natural pause (max 15s)
    if (onAutoStop) {
      recordingLimit = window.setTimeout(() => {
        if (generation !== recordingGeneration) return;
        cleanupVad();
        if (onSilence && speechDetected === false) onSilence();
        else onAutoStop();
      }, 15000);
    }
    if (onAutoStop && typeof AudioContext !== "undefined") {
      try {
        const ctx = new AudioContext();
        if (ctx.state === "suspended") {
          void ctx.resume();
        }
        vadCtx = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        // Cover more of each 150ms interval so short words aren't skipped.
        analyser.fftSize = 4096;
        source.connect(analyser);
        const buf = new Float32Array(analyser.fftSize);
        let heardSpeech = false;
        let silenceMs = 0;
        let speechFrames = 0;

        vadTimer = window.setInterval(() => {
          if (generation !== recordingGeneration || ctx.state !== "running") return;
          analyser.getFloatTimeDomainData(buf);
          speechDetected ??= false;
          let sumSq = 0;
          for (let i = 0; i < buf.length; i++) {
            const norm = buf[i]!;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / buf.length);
          onLevel?.(Math.min(1, rms * 9));
          if (rms > 0.009) {
            // A single tap or click should not end the recording.
            speechFrames++;
            if (speechFrames >= 2) heardSpeech = true;
            if (heardSpeech) {
              speechDetected = true;
              lastSound = performance.now();
            }
            silenceMs = 0;
          } else {
            speechFrames = 0;
            if (heardSpeech) silenceMs += 150;
          }

          if (heardSpeech && silenceMs >= pauseMs) {
            cleanupVad();
            onAutoStop();
          }
        }, 150);
      } catch {
        // Manual send and the recording limit still work without an analyser
      }
    }
  },
  stop(): Promise<string> {
    cleanupVad();
    return new Promise((resolve, reject) => {
      const recorder = activeRecorder;
      if (!recorder) return reject(new Error("No active recording."));
      recorder.onstop = () => {
        if (activeRecorder !== recorder) return reject(new Error("Recording cancelled"));
        const blob = new Blob(recordedChunks, { type: recorder.mimeType || "audio/webm" });
        if (activeMicStream) {
          for (const track of activeMicStream.getTracks()) track.stop();
          activeMicStream = null;
        }
        activeRecorder = null;
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === "string" ? reader.result : "";
          const base64 = result.includes(",") ? result.split(",")[1] ?? "" : result;
          resolve(base64);
        };
        reader.onerror = () => reject(new Error("Could not read recorded audio."));
        reader.readAsDataURL(blob);
      };
      recorder.stop();
    });
  },
  cancel() {
    recordingGeneration++;
    cleanupVad();
    if (activeRecorder && activeRecorder.state !== "inactive") {
      activeRecorder.stop();
    }
    activeRecorder = null;
    if (activeMicStream) {
      for (const track of activeMicStream.getTracks()) track.stop();
      activeMicStream = null;
    }
    recordedChunks = [];
  },
};
