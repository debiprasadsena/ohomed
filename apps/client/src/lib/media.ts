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
  capture(videoEl: HTMLVideoElement): PickedImage | null {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return null;
    const maxDim = 1080;
    const scale = Math.min(1, maxDim / Math.max(videoEl.videoWidth, videoEl.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(videoEl.videoWidth * scale);
    canvas.height = Math.round(videoEl.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    return {
      fileName: `pack-capture-${Date.now()}.jpg`,
      previewUrl: dataUrl,
      dataUrl,
    };
  },
  stop() {
    if (activeStream) {
      for (const track of activeStream.getTracks()) track.stop();
      activeStream = null;
    }
  },
};

export function pickImageFile(): Promise<PickedImage | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp,image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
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
          if (rms > 0.025) {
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
