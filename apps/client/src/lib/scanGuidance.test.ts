import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ScanGuidance } from "./scanGuidance";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

const advance = (ms: number) => vi.advanceTimersByTimeAsync(ms);
function cue(id: string, kind: "intro" | "correction" | "followUp" = "correction", duration = 0) {
  return { id, kind, play: vi.fn(() => duration
    ? new Promise<void>(resolve => setTimeout(resolve, duration))
    : Promise.resolve()) };
}

it("gives four seconds to align and drops short-lived observations", async () => {
  const coach = new ScanGuidance();
  const glare = cue("glare");
  coach.observe(glare);
  await advance(3999);
  expect(glare.play).not.toHaveBeenCalled();
  coach.observe();
  await advance(5000);
  coach.observe(glare);
  await advance(2999);
  expect(glare.play).not.toHaveBeenCalled();
  await advance(1);
  expect(glare.play).toHaveBeenCalledTimes(1);
});

it("finishes speaking and waits six seconds before only the latest hint", async () => {
  const coach = new ScanGuidance();
  const intro = cue("align", "intro", 3500);
  const glare = cue("glare");
  const closer = cue("closer");
  coach.observe(intro);
  await advance(20);
  coach.observe(glare);
  coach.replay(glare);
  await advance(3400);
  expect(coach.speaking).toBe(true);
  coach.observe(closer);
  await advance(6079);
  expect(closer.play).not.toHaveBeenCalled();
  await advance(1);
  expect(closer.play).toHaveBeenCalledOnce();
  expect(glare.play).not.toHaveBeenCalled();
  coach.observe(intro);
  await advance(20000);
  expect(intro.play).toHaveBeenCalledOnce();
});

it("limits repeats across fluctuations and speaks each requested view once", async () => {
  const coach = new ScanGuidance();
  const steady = cue("steady");
  coach.observe(steady);
  await advance(30000);
  coach.observe();
  coach.observe(steady);
  await advance(10000);
  expect(steady.play).toHaveBeenCalledTimes(2);
  const flip = cue("view-1-flip", "followUp");
  coach.observe(flip);
  await advance(15000);
  expect(flip.play).toHaveBeenCalledOnce();
  coach.replay(flip);
  expect(flip.play).toHaveBeenCalledTimes(2);
});

it("cancels pending corrections on capture without cutting the introduction", async () => {
  const coach = new ScanGuidance();
  const glare = cue("glare");
  coach.observe(cue("align", "intro", 1700));
  await advance(100);
  coach.observe(glare);
  coach.observe();
  const done = vi.fn();
  void coach.finish().then(done);
  await advance(1599);
  expect(done).not.toHaveBeenCalled();
  await advance(1);
  expect(done).toHaveBeenCalledOnce();
  await advance(20000);
  expect(glare.play).not.toHaveBeenCalled();
});

it("bounds the result wait when playback stalls", async () => {
  const coach = new ScanGuidance();
  coach.replay(cue("align", "intro", 60000));
  const done = vi.fn();
  void coach.finish().then(done);
  await advance(4000);
  expect(done).toHaveBeenCalledOnce();
});
