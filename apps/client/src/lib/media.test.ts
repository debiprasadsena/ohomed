import { afterEach, expect, it, vi } from "vitest";
import { mediaPlayer } from "./media";

let source: TestSource | undefined;
const received: number[] = [];

class TestSource extends EventTarget {
  static isTypeSupported(type: string) { return type === "audio/mpeg"; }
  constructor() { super(); source = this; }
  addSourceBuffer() {
    const buffer = new EventTarget();
    return Object.assign(buffer, {
      appendBuffer(data: Uint8Array) {
        received.push(...data);
        queueMicrotask(() => buffer.dispatchEvent(new Event("updateend")));
      },
    });
  }
  endOfStream() { audio.dispatchEvent(new Event("ended")); }
}

class TestAudio extends EventTarget {
  currentTime = 0;
  duration = 20;
  playbackRate = 1;
  src = "";
  pause() {}
  load() {}
  removeAttribute() { this.src = ""; }
  async play() {
    if (source) source.dispatchEvent(new Event("sourceopen"));
    else setTimeout(() => this.dispatchEvent(new Event("ended")), 0);
  }
}
const audio = new TestAudio();

function setup(streaming: boolean) {
  vi.stubGlobal("Audio", function () { return audio; });
  vi.stubGlobal("window", {MediaSource: streaming ? TestSource : undefined});
  vi.stubGlobal("MediaSource", TestSource);
  vi.spyOn(URL,"createObjectURL").mockReturnValue("blob:audio");
  vi.spyOn(URL,"revokeObjectURL").mockImplementation(() => {});
}

afterEach(() => {
  mediaPlayer.stop();
  source = undefined;
  received.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("appends the first MP3 chunk before the producer finishes", async () => {
  setup(true);
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({start(c) { controller = c; }});
  const done = mediaPlayer.play(async () => new Response(body,{headers:{"Content-Type":"audio/mpeg"}}));
  controller.enqueue(new Uint8Array([1,2]));
  await vi.waitFor(() => expect(received).toEqual([1,2]));
  controller.enqueue(new Uint8Array([3]));
  controller.close();
  await done;
  expect(received).toEqual([1,2,3]);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:audio");
});

it("buffers the same MP3 when MediaSource is unavailable", async () => {
  setup(false);
  const start = vi.fn();
  await mediaPlayer.play(async () => new Response(new Uint8Array([1]), {
    headers:{"Content-Type":"audio/mpeg"},
  }),start);
  expect(start).toHaveBeenCalledOnce();
  expect(URL.createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
});

it("cancels a pending request before starting another prompt", async () => {
  setup(false);
  const start = vi.fn();
  const old = mediaPlayer.play(signal => new Promise((_,reject) => {
    signal.addEventListener("abort",() => reject(new Error("cancelled")));
  }),start);
  const next = mediaPlayer.play("/prompts/or-flip.mp3");
  await expect(old).rejects.toThrow("cancelled");
  await next;
  expect(start).not.toHaveBeenCalled();
});

it("resumes the same clip after pause without reopening the stream", async () => {
  setup(false);
  const play = vi.spyOn(audio, "play").mockResolvedValue();
  const start = vi.fn();
  const done = mediaPlayer.play("test.mp3", start);
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce());
  mediaPlayer.pause();
  await mediaPlayer.resume();
  expect(audio.src).toBe("test.mp3");
  expect(play).toHaveBeenCalledTimes(2);
  audio.dispatchEvent(new Event("ended"));
  await done;
  expect(start).toHaveBeenCalledOnce();
});

it("changes speed in place and resets it for unrelated prompts", async () => {
  setup(false);
  vi.spyOn(audio, "play").mockResolvedValue();
  const start = vi.fn();
  const done = mediaPlayer.play("medicine.mp3", start, () => 0.8);
  await vi.waitFor(() => expect(start).toHaveBeenCalledOnce());
  expect(audio.playbackRate).toBe(0.8);
  mediaPlayer.setPlaybackRate(1);
  expect(audio.playbackRate).toBe(1);
  mediaPlayer.pause();
  mediaPlayer.setPlaybackRate(0.8);
  expect(audio.play).toHaveBeenCalledOnce();
  await mediaPlayer.resume();
  expect(audio.playbackRate).toBe(0.8);
  audio.dispatchEvent(new Event("ended"));
  await done;
  const prompt = mediaPlayer.play("prompt.mp3", start);
  await vi.waitFor(() => expect(start).toHaveBeenCalledTimes(2));
  expect(audio.playbackRate).toBe(1);
  audio.dispatchEvent(new Event("ended"));
  await prompt;
});

it("restores the interrupted position after a voice answer, allowing a short overlap",async () => {
  setup(true);
  const start = vi.fn();
  const done = mediaPlayer.play(async () => new Response(new Uint8Array([1]),{
    headers:{"content-type":"audio/mpeg"},
  }),start,()=>0.8,7.5);
  await vi.waitFor(() => expect(audio.src).toBe("blob:audio"));
  expect(start).not.toHaveBeenCalled();
  audio.dispatchEvent(new Event("loadedmetadata"));
  await done;
  expect(audio.currentTime).toBeCloseTo(7.15);
  expect(audio.playbackRate).toBe(0.8);
  expect(start).toHaveBeenCalledOnce();
});
