export type Cue = {
  id: string;
  kind: "intro" | "correction" | "followUp";
  play: () => Promise<void>;
};

// A single current observation, never a queue of old camera hints.
export class ScanGuidance {
  private current?: Cue;
  private timer?: ReturnType<typeof setTimeout>;
  private playing?: Promise<void>;
  private counts = new Map<string, number>();
  private graceUntil = Date.now() + 4000;
  private quietUntil = 0;
  private stableAt = 0;

  observe(cue?: Cue) {
    if (this.current?.id === cue?.id) return;
    clearTimeout(this.timer);
    this.current = cue;
    this.stableAt = Date.now() + (cue?.kind === "correction" ? 3000 : 0);
    this.schedule();
  }

  private schedule() {
    const cue = this.current;
    if (!cue || this.playing) return;
    const count = this.counts.get(cue.id) ?? 0;
    if (count >= (cue.kind === "correction" ? 2 : 1)) return;
    const due = Math.max(this.stableAt, this.quietUntil,
      cue.kind === "correction" ? this.graceUntil : 0);
    this.timer = setTimeout(() => this.speak(cue), Math.max(0, due - Date.now()));
  }

  replay(cue: Cue) {
    if (!this.playing) this.speak(cue);
  }

  private speak(cue: Cue) {
    clearTimeout(this.timer);
    this.counts.set(cue.id, (this.counts.get(cue.id) ?? 0) + 1);
    this.playing = cue.play().catch(() => {
      // Keep visual guidance if the browser blocks audio.
    }).finally(() => {
      this.playing = undefined;
      this.quietUntil = Date.now() + 6000;
      this.schedule();
    });
  }

  get speaking() { return !!this.playing; }

  // Upload immediately, but allow an in-flight sentence to finish before
  // handing the shared player to results. A stalled clip cannot block results.
  async finish() {
    if (!this.playing) return;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([this.playing, new Promise<void>(resolve => {
      timeout = setTimeout(resolve, 4000);
    })]);
    clearTimeout(timeout);
  }
}

export function confirmCapture(sound: boolean) {
  try {
    navigator.vibrate?.(25);
    if (!sound || typeof AudioContext === "undefined") return;
    const ctx = new AudioContext();
    if (ctx.state !== "running") { void ctx.close(); return; }
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    tone.frequency.value = 720;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    tone.connect(gain).connect(ctx.destination);
    tone.onended = () => { void ctx.close(); };
    tone.start(now);
    tone.stop(now + 0.13);
  } catch { /* Feedback is optional on unsupported devices. */ }
}
