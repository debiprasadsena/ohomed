import { afterEach, expect, it, vi } from "vitest";
import { encodePage, localVoice, mediaPlayer, voiceRecorder } from "./media";
import { pauseMs } from "./trial";

let source: TestSource | undefined;
const received: number[] = [];

it("only falls back to installed voices in the requested language",()=>{
  const voices=[{localService:false,lang:"or-IN"},{localService:true,lang:"en-IN"},{localService:true,lang:"hi_IN"}] as SpeechSynthesisVoice[];
  expect(localVoice(voices,"or")).toBeUndefined();
  expect(localVoice(voices,"hi")).toBe(voices[2]);
});

it("tries a smaller JPEG before sending an oversized prescription",()=>{
  const toDataURL = vi.fn().mockReturnValueOnce("a".repeat(4_000_001)).mockReturnValueOnce("data:image/jpeg;base64,AA==");
  expect(encodePage({toDataURL} as unknown as HTMLCanvasElement)).toBe("data:image/jpeg;base64,AA==");
  expect(toDataURL).toHaveBeenCalledTimes(2);
});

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
  voiceRecorder.cancel();
  vi.useRealTimers();
  mediaPlayer.stop();
  source = undefined;
  received.length = 0;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function recording() {
  vi.useFakeTimers();
  let level = 0;
  const stop = vi.fn();
  vi.stubGlobal("window",{isSecureContext:true,setInterval,clearInterval,setTimeout,clearTimeout});
  vi.stubGlobal("navigator",{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop}]})}});
  vi.stubGlobal("MediaRecorder",class {start() {} stop() {}});
  vi.stubGlobal("AudioContext",class {
    state = "running";
    createMediaStreamSource() {return {connect() {}};}
    createAnalyser() {return {getFloatTimeDomainData(buf:Float32Array) {
      for (let i=0;i<buf.length;i++) buf[i]=(i%2 ? level : -level)/128;
    }};}
    async close() {}
  });
  const send = vi.fn();
  const silent = vi.fn(()=>voiceRecorder.cancel());
  await voiceRecorder.start(send,undefined,silent);
  return {send,silent,stop,sample(value:number,ms:number) {level=value;vi.advanceTimersByTime(ms);}};
}

it("discards silence and a single click at the recording limit",async()=>{
  const r=await recording();
  r.sample(15,150);
  r.sample(0,15000);
  expect(r.silent).toHaveBeenCalledOnce();
  expect(r.send).not.toHaveBeenCalled();
  expect(r.stop).toHaveBeenCalledOnce();
});

it("recognizes quiet sustained speech before the recording limit",async()=>{
  const r=await recording();
  r.sample(1.5,600);
  r.sample(0,pauseMs);
  expect(r.send).toHaveBeenCalledOnce();
  expect(r.silent).not.toHaveBeenCalled();
});

it("allows a mid-question pause and auto-sends only once",async()=>{
  const r=await recording();
  r.sample(9,450);
  r.sample(0,600);
  r.sample(10,300);
  r.sample(0,pauseMs-150);
  expect(r.send).not.toHaveBeenCalled();
  r.sample(0,150);
  expect(r.send).toHaveBeenCalledOnce();
  r.sample(0,15000);
  expect(r.send).toHaveBeenCalledOnce();
  expect(r.silent).not.toHaveBeenCalled();
});

it("cancels pending voice detection when leaving chat",async()=>{
  const r=await recording();
  r.sample(10,450);
  voiceRecorder.cancel();
  r.sample(0,16000);
  expect(r.send).not.toHaveBeenCalled();
  expect(r.silent).not.toHaveBeenCalled();
  expect(r.stop).toHaveBeenCalledOnce();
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
