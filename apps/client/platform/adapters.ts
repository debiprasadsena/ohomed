import type {
  CameraAdapter,
  FilePickerAdapter,
  LifecycleAdapter,
  PlaybackController,
  VoiceInputAdapter,
} from "./types";

/**
 * Fallback module for TypeScript resolution.
 * Metro resolves adapters.web.ts on web and adapters.native.ts on iOS/Android.
 */
export const playbackAdapter: PlaybackController = {
  speak() {},
  pause() {},
  resume() {},
  stop() {},
};

export const filePickerAdapter: FilePickerAdapter = {
  async pickImage() {
    return null;
  },
};

export const cameraAdapter: CameraAdapter = {
  isSupported: () => false,
  async startStream() {},
  captureFrame: () => null,
  stopStream() {},
};

export const voiceInputAdapter: VoiceInputAdapter = {
  isSupported: () => false,
  startListening() {},
  stopListening() {},
};

export const lifecycleAdapter: LifecycleAdapter = {
  onBackground() {
    return () => {};
  },
};
