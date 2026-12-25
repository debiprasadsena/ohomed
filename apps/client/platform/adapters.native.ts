import { AppState } from "react-native";
import type {
  CameraAdapter,
  FilePickerAdapter,
  LifecycleAdapter,
  PlaybackController,
  VoiceInputAdapter,
} from "./types";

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
  onBackground(callback: () => void) {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") callback();
    });
    return () => sub.remove();
  },
};
