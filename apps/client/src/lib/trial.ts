// Opt-in, local User Timing marks only. No scan IDs, audio, text or image data.
export const trial = import.meta.env.VITE_OHO_TRIAL === "1";
export const pauseMs = trial && import.meta.env.VITE_OHO_PAUSE_MS === "750" ? 750 : 1050;

export function mark(stage: "rx-page" | "rx-steady" | "rx-blur" | "rx-auto" | "rx-manual" |
  "rx-request" | "rx-attach" | "rx-render" | "rx-upload" | "voice-send" | "voice-answer" |
  "voice-playing" | "voice-silence" | "voice-last-sound" | "rx-motion" | "rx-no-page",
  detail?: Record<string, number>) {
  if (trial) performance.mark("oho-" + stage, {detail});
}
