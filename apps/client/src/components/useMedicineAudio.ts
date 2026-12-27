import { useEffect, useRef, useState } from "react";
import type { LocaleCode, ScanStateResponse, VoiceTopic } from "@ohomed/contracts";
import { apiClient } from "../lib/api";
import { mediaPlayer, voiceRecorder } from "../lib/media";

export const steps = ["identity", "uses", "ingredients", "precautions"] as const;
type Section = typeof steps[number] | VoiceTopic | "document";
type Player = "idle" | "finished" | "loading" | "deferred" | "playing" | "paused" | "failed";
type Recording = "idle" | "starting" | "listening" | "sending" | "failed";
type Answer = {topic: VoiceTopic; transcript?: string; text?: string};

export function useMedicineAudio({scanId, revision, documentText}: ScanStateResponse, locale: LocaleCode) {
  const [index, setIndex] = useState(0);
  const [player, setPlayer] = useState<Player>("idle");
  const [slow, setSlow] = useState(() => {
    try { return localStorage.getItem("ohomed_slow") === "true"; } catch { return false; }
  });
  // Keep prefetched clips reusable when speed changes mid-sentence.
  const rate = useRef(slow ? 0.8 : 1);
  const [single, setSingle] = useState<Section>();
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<Answer>();
  const [history, setHistory] = useState<Answer[]>([]);
  const lastTopic = useRef<VoiceTopic | undefined>(undefined);
  const bookmark = useRef<{section?:Section; offset:number; state:Player} | undefined>(undefined);
  const languagePause = useRef<{section?:Section; state:Player; fromQuestion:boolean} | undefined>(undefined);
  const resumeAt = useRef(0);
  const [mic, setMic] = useState<Recording>("idle");
  const wave = useRef<HTMLSpanElement>(null);
  const epoch = useRef(0);
  const pending = useRef<AbortController | undefined>(undefined);
  const sending = useRef(false);

  function stop() {
    epoch.current++;
    pending.current?.abort();
    pending.current = undefined;
    mediaPlayer.stop();
    setPlayer("idle");
  }

  // Only one future response is held. A jump, question or language change
  // cancels both the active stream and the read-ahead request.
  async function play(from: number, topic?: Section, offset = 0) {
    resumeAt.current = 0;
    stop();
    if (documentText && !topic) topic = "document";
    setSingle(topic);
    if (document.hidden) return;
    const id = epoch.current;
    const controller = new AbortController();
    pending.current = controller;
    const request = (section: Section) => apiClient.streamPlayback({
      scanId, revision, locale, section, speed: "normal", confirmedPrivatePlayback:section === "document"
    }, controller.signal).catch(() => undefined);
    let next: Promise<Response | undefined> | undefined;
    try {
      for (let i = from; i < steps.length && epoch.current === id; i++) {
        if (!topic) setIndex(i);
        setPlayer("loading");
        const response = next ?? request(topic ?? steps[i]!);
        await mediaPlayer.play(async () => {
          const data = await response;
          if (!data) throw new Error("Playback unavailable");
          return data;
        }, () => {
          if (id !== epoch.current) return;
          setPlayer("playing");
          const following = steps[i + 1];
          if (!topic && following) next = request(following);
        }, () => rate.current, i === from ? offset : 0);
        if (topic) break;
      }
      if (id === epoch.current) setPlayer("finished");
    } catch {
      if (id === epoch.current) {
        stop();
        setPlayer("failed");
      }
    }
  }

  function toggle() {
    if (player === "playing") {
      mediaPlayer.pause();
      setPlayer("paused");
    } else if (player === "paused") {
      const id = epoch.current;
      setPlayer("playing");
      void mediaPlayer.resume().catch(() => {
        if (id === epoch.current) setPlayer("failed");
      });
    } else if (player === "loading") {
      // No media has started yet. Keep the selected section for Resume.
      stop();
      setPlayer("deferred");
    }
    else void play(player === "finished" && !single ? 0 : index, single, resumeAt.current);
  }

  function cancel() {
    stop();
    voiceRecorder.cancel();
    sending.current = false;
    setMic("idle");
  }

  function respond(result: Answer) {
    cancel();
    if (result.topic !== "clarify") lastTopic.current = result.topic;
    setAnswer(result);
    void play(index, result.topic);
  }

  async function send(id = epoch.current) {
    if (id !== epoch.current || sending.current) return;
    sending.current = true;
    setMic("sending");
    try {
      const audioBase64 = await voiceRecorder.stop();
      if (id !== epoch.current) return;
      const controller = new AbortController();
      pending.current = controller;
      const result = await apiClient.transcribeVoice(scanId, {
        questionId: documentText ? "ask-document" : "ask-product", revision, locale, audioBase64,
        previousTopic:lastTopic.current,
      },controller.signal);
      if (id !== epoch.current) return;
      if (documentText && result.showDocument) {
        back(false);
        return;
      }
      respond({topic: result.topic ?? "clarify", transcript: result.transcript, text: result.answer});
    } catch {
      if (id === epoch.current) {
        cancel();
        setMic("failed");
      }
    }
  }

  async function ask() {
    if (!asking) {
      bookmark.current = {section:single, state:player, offset:
        player === "playing" || player === "paused" ? mediaPlayer.position() : resumeAt.current};
    } else if (answer) {
      setHistory(previous => [...previous.slice(-2),answer]);
    }
    cancel();
    setAsking(true);
    setAnswer(undefined);
    setMic("starting");
    const id = epoch.current;
    try {
      await voiceRecorder.start(() => void send(id), level => {
        wave.current?.style.setProperty("--level", String(0.22 + level * 0.9));
      });
      if (epoch.current !== id) return;
      setMic("listening");
    } catch {
      if (id === epoch.current) setMic("failed");
    }
  }

  function back(resume: boolean) {
    cancel();
    setAsking(false);
    setAnswer(undefined);
    setHistory([]);
    const saved = bookmark.current;
    bookmark.current = undefined;
    setSingle(saved?.section);
    resumeAt.current = saved?.offset ?? 0;
    if (saved?.state === "finished") setPlayer("finished");
    else if (saved?.state === "paused" || saved?.state === "deferred" ||
      (documentText && saved?.state === "playing")) setPlayer("deferred");
    else if (!documentText && (resume || saved?.section) && saved?.state !== "idle") {
      void play(index,saved?.section,saved?.offset);
    }
  }

  function pauseForLanguage() {
    languagePause.current = {section:single,state:player,fromQuestion:asking};
    if (player === "playing" || player === "loading") toggle();
    if (mic !== "idle") cancel();
  }

  function dismissLanguage() {
    const saved = languagePause.current;
    languagePause.current = undefined;
    if (!document.hidden && (saved?.state === "playing" || saved?.state === "loading") &&
        (player === "paused" || player === "deferred")) toggle();
  }

  useEffect(() => {
    const id = epoch.current;
    const prior = languagePause.current;
    languagePause.current = undefined;
    // A translated section has a different duration. Resume at its start.
    const saved = prior?.fromQuestion ? bookmark.current : prior;
    const topic = saved?.section;
    setSingle(topic);
    resumeAt.current = 0;
    bookmark.current = undefined;
    setAsking(false);
    setAnswer(undefined);
    setHistory([]);
    if (saved?.state === "finished") setPlayer("finished");
    else if (saved?.state === "paused" || saved?.state === "deferred") setPlayer("deferred");
    else if (!documentText && (!saved || saved.state === "playing" || saved.state === "loading")) {
      queueMicrotask(() => { if (id === epoch.current) void play(index,topic); });
    }
    const hide = () => { if (document.hidden) cancel(); };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      cancel();
    };
  }, [scanId, revision, locale]);

  return {wave, index, player, mic, slow, asking, answer, toggle, ask, send, respond, cancel, play,
    single, history, back, pauseForLanguage, dismissLanguage,
    changeSpeed: () => {
      rate.current = slow ? 1 : 0.8;
      mediaPlayer.setPlaybackRate(rate.current);
      setSlow(!slow);
      try { localStorage.setItem("ohomed_slow", String(!slow)); } catch { /* session only */ }
    },
  };
}
