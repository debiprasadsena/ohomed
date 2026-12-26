import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PickedImage {
  fileName: string;
  previewUrl: string;
  dataUrl: string;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeStream: MediaStream | null = null;

// 1-frame silent WAV to unlock iOS/Safari audio inside synchronous user tap handlers
const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

function getSharedAudio(): HTMLAudioElement {
  if (!activeAudioEl) {
    activeAudioEl = new Audio();
  }
  return activeAudioEl;
}

export const mediaPlayer = {
  unlock() {
    try {
      const audio = getSharedAudio();
      if (!audio.src || audio.paused) {
        audio.src = SILENT_WAV;
        audio.volume = 0;
        void audio.play().then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
        }).catch(() => {});
      }
    } catch {
      // ignore unlock errors
    }
  },
  playBase64(audioBase64: string, _speed: "normal" | "slower", onEnd?: () => void) {
    this.stop();
    const audio = getSharedAudio();
    const mime = audioBase64.startsWith("UklGR") ? "audio/wav" : "audio/mp3";
    audio.src = `data:${mime};base64,${audioBase64}`;
    audio.volume = 1;
    audio.playbackRate = 1.0;
    audio.onended = () => onEnd?.();
    audio.onerror = () => onEnd?.();
    void audio.play().catch(() => {
      onEnd?.();
    });
  },
  speakFallback(text: string, locale: string, speed: "normal" | "slower", onEnd?: () => void) {
    this.stop();
    if (!("speechSynthesis" in window)) {
      onEnd?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = speed === "slower" ? 0.72 : 0.88;
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  },
  stop() {
    if (activeAudioEl) {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  },
};

function computeCanvasSharpness(canvas: HTMLCanvasElement): number {
  const probe = document.createElement("canvas");
  probe.width = 160;
  probe.height = 120;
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
  return count > 0 ? lapSum / count : 0;
}

export async function isDataUrlBlurry(dataUrl: string): Promise<boolean> {
  if (dataUrl.startsWith("data:application/pdf")) {
    return false;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = Math.min(640, img.width || 640);
      c.height = Math.min(480, img.height || 480);
      const ctx = c.getContext("2d");
      if (!ctx) return resolve(false);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(computeCanvasSharpness(c) < 5.5);
    };
    img.onerror = () => resolve(false);
    img.src = dataUrl;
  });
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

export async function autoCropDocumentDataUrl(dataUrl: string): Promise<string> {
  if (dataUrl.startsWith("data:application/pdf")) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0);
      const cropped = autoCropDocumentCanvas(canvas);
      if (cropped === canvas) return resolve(dataUrl);
      resolve(cropped.toDataURL("image/jpeg", 0.85));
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
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
    } catch {
      stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false,
      });
    }
    activeStream = stream;
    videoEl.srcObject = stream;
    await videoEl.play();
  },
  capture(
    videoEl: HTMLVideoElement,
    guideEl?: HTMLElement | null,
    maxDim = 1080,
    autoCropDoc = false
  ): (PickedImage & { isBlurry: boolean }) | null {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return null;

    let sx = 0;
    let sy = 0;
    let sw = videoEl.videoWidth;
    let sh = videoEl.videoHeight;

    if (guideEl && !autoCropDoc) {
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

    const outScale = Math.min(1, maxDim / Math.max(sw, sh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(sw * outScale);
    canvas.height = Math.round(sh * outScale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const finalCanvas = autoCropDoc ? autoCropDocumentCanvas(canvas) : canvas;
    const isBlurry = computeCanvasSharpness(finalCanvas) < 5.5;
    const dataUrl = finalCanvas.toDataURL("image/jpeg", maxDim > 1080 ? 0.85 : 0.82);
    return {
      fileName: `pack-capture-${Date.now()}.jpg`,
      previewUrl: dataUrl,
      dataUrl,
      isBlurry,
    };
  },
  stop() {
    if (activeStream) {
      for (const track of activeStream.getTracks()) track.stop();
      activeStream = null;
    }
  },
};

async function renderPdfFirstPageToJpeg(file: File): Promise<PickedImage | null> {
  try {
    const buffer = await file.arrayBuffer();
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
    input.accept = allowPdf
      ? "image/jpeg,image/png,image/webp,image/*,application/pdf,.pdf"
      : "image/jpeg,image/png,image/webp,image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        if (file.size <= 2_600_000) {
          const preview = await renderPdfFirstPageToJpeg(file);
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result !== "string") return resolve(preview);
            resolve({
              fileName: file.name,
              previewUrl: preview?.previewUrl ?? reader.result,
              dataUrl: reader.result,
            });
          };
          reader.readAsDataURL(file);
          return;
        }
        void renderPdfFirstPageToJpeg(file).then(resolve);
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
let vadCtx: AudioContext | null = null;

function cleanupVad() {
  if (vadTimer !== null) {
    window.clearInterval(vadTimer);
    vadTimer = null;
  }
  if (vadCtx) {
    void vadCtx.close().catch(() => {});
    vadCtx = null;
  }
}

export const voiceRecorder = {
  isSupported(): boolean {
    return Boolean(window.isSecureContext && navigator.mediaDevices && typeof MediaRecorder !== "undefined");
  },
  async start(onAutoStop?: () => void): Promise<void> {
    this.cancel();
    if (!this.isSupported()) {
      throw new Error("Voice recording needs http://localhost:5173 or HTTPS.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    activeMicStream = stream;
    recordedChunks = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) recordedChunks.push(ev.data);
    };
    activeRecorder = recorder;
    recorder.start(250);

    // Voice Activity Detection: auto-stop 1.3s after user finishes speaking (max 9s)
    if (onAutoStop && typeof AudioContext !== "undefined") {
      try {
        const ctx = new AudioContext();
        if (ctx.state === "suspended") {
          void ctx.resume();
        }
        vadCtx = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const buf = new Uint8Array(analyser.fftSize);
        let heardSpeech = false;
        let silenceMs = 0;
        const startedAt = Date.now();

        vadTimer = window.setInterval(() => {
          analyser.getByteTimeDomainData(buf);
          let sumSq = 0;
          for (let i = 0; i < buf.length; i++) {
            const norm = (buf[i]! - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / buf.length);
          if (rms > 0.015) {
            heardSpeech = true;
            silenceMs = 0;
          } else if (heardSpeech) {
            silenceMs += 150;
          }

          if ((heardSpeech && silenceMs >= 1300) || Date.now() - startedAt >= 9000) {
            cleanupVad();
            onAutoStop();
          }
        }, 150);
      } catch {
        // Fallback to manual Stop & Send if AudioContext fails
      }
    }
  },
  stop(): Promise<string> {
    cleanupVad();
    return new Promise((resolve, reject) => {
      const recorder = activeRecorder;
      if (!recorder) return reject(new Error("No active recording."));
      recorder.onstop = () => {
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
