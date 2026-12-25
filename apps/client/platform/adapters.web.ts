import type {
  CameraAdapter,
  FilePickerAdapter,
  LifecycleAdapter,
  PlaybackController,
  VoiceInputAdapter,
} from "./types";

let activeAudioEl: HTMLAudioElement | null = null;
let activeMediaStream: MediaStream | null = null;
let activeRecognition: { stop: () => void } | null = null;

export const playbackAdapter: PlaybackController = {
  speak(text: string, locale: string, rate: "normal" | "slower") {
    this.stop();
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = rate === "slower" ? 0.78 : 1.0;
    window.speechSynthesis.speak(utterance);
  },
  playBase64Audio(audioBase64: string, rate: "normal" | "slower") {
    this.stop();
    if (typeof Audio === "undefined") return;
    const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
    audio.playbackRate = rate === "slower" ? 0.8 : 1.0;
    activeAudioEl = audio;
    void audio.play();
  },
  pause() {
    if (activeAudioEl) activeAudioEl.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.pause();
    }
  },
  resume() {
    if (activeAudioEl) void activeAudioEl.play();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume();
    }
  },
  stop() {
    if (activeAudioEl) {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  },
};

export const filePickerAdapter: FilePickerAdapter = {
  pickImage() {
    return new Promise((resolve) => {
      if (typeof document === "undefined") {
        resolve(null);
        return;
      }
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            fileName: file.name,
            previewUrl: URL.createObjectURL(file),
            dataUrl: typeof reader.result === "string" ? reader.result : undefined,
          });
        };
        reader.readAsDataURL(file);
      };
      input.click();
    });
  },
};

export const cameraAdapter: CameraAdapter = {
  isSupported() {
    return (
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
    );
  },
  async startStream(videoEl: unknown) {
    this.stopStream();
    if (!this.isSupported()) {
      throw new Error("Camera is unavailable in this browser.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
    activeMediaStream = stream;
    const video = videoEl as HTMLVideoElement | null;
    if (video) {
      video.srcObject = stream;
      await video.play();
    }
  },
  captureFrame(videoEl: unknown) {
    const video = videoEl as HTMLVideoElement | null;
    if (!video || !video.videoWidth || !video.videoHeight) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return {
      fileName: `pack-capture-${Date.now()}.jpg`,
      previewUrl: dataUrl,
      dataUrl,
    };
  },
  stopStream() {
    if (activeMediaStream) {
      for (const track of activeMediaStream.getTracks()) {
        track.stop();
      }
      activeMediaStream = null;
    }
  },
};

export const voiceInputAdapter: VoiceInputAdapter = {
  isSupported() {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  },
  startListening(locale, onResult, onError) {
    this.stopListening();
    if (typeof window === "undefined") return;
    const w = window as unknown as Record<string, new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      start: () => void;
      stop: () => void;
    }>;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      onError("Voice input is not supported in this browser. Use touch or keyboard.");
      return;
    }
    const rec = new Ctor();
    rec.lang = locale;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript ?? "";
      if (text) onResult(text);
    };
    rec.onerror = () => {
      onError("Could not hear clearly. Please tap an option or try again.");
    };
    activeRecognition = rec;
    rec.start();
  },
  stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.stop();
      } catch {
        // ignore stop errors
      }
      activeRecognition = null;
    }
  },
};

export const lifecycleAdapter: LifecycleAdapter = {
  onBackground(callback: () => void) {
    if (typeof document === "undefined") return () => {};
    const handler = () => {
      if (document.visibilityState === "hidden") {
        callback();
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => document.removeEventListener("visibilitychange", handler);
  },
};
