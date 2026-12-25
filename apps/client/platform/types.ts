export interface PlaybackController {
  speak(text: string, locale: string, rate: "normal" | "slower"): void;
  playBase64Audio?(audioBase64: string, rate: "normal" | "slower"): void;
  pause(): void;
  resume(): void;
  stop(): void;
}

export interface FileSelectionResult {
  fileName: string;
  previewUrl: string;
  dataUrl?: string;
}

export interface FilePickerAdapter {
  pickImage(): Promise<FileSelectionResult | null>;
}

export interface CameraAdapter {
  isSupported(): boolean;
  startStream(videoEl: unknown): Promise<void>;
  captureFrame(videoEl: unknown): FileSelectionResult | null;
  stopStream(): void;
}

export interface VoiceInputAdapter {
  isSupported(): boolean;
  startListening(
    locale: string,
    onResult: (transcript: string) => void,
    onError: (message: string) => void
  ): void;
  stopListening(): void;
}

export interface LifecycleAdapter {
  onBackground(callback: () => void): () => void;
}
