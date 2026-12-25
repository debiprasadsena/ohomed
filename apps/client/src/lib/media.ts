export interface PickedImage {
  fileName: string;
  previewUrl: string;
  dataUrl: string;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeStream: MediaStream | null = null;

export const mediaPlayer = {
  playBase64(audioBase64: string, _speed: "normal" | "slower", onEnd?: () => void) {
    this.stop();
    const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
    audio.playbackRate = 1.0;
    audio.onended = () => onEnd?.();
    activeAudioEl = audio;
    void audio.play();
  },
  speakFallback(text: string, locale: string, speed: "normal" | "slower", onEnd?: () => void) {
    this.stop();
    if (!("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = speed === "slower" ? 0.72 : 0.88;
    utterance.onend = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  },
  stop() {
    if (activeAudioEl) {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl = null;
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
    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(videoEl.videoWidth, videoEl.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(videoEl.videoWidth * scale);
    canvas.height = Math.round(videoEl.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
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

export const voiceRecorder = {
  isSupported(): boolean {
    return Boolean(window.isSecureContext && navigator.mediaDevices && typeof MediaRecorder !== "undefined");
  },
  async start(): Promise<void> {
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
    recorder.start();
  },
  stop(): Promise<string> {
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
