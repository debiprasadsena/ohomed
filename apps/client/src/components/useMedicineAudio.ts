import { useEffect, useRef, useState } from "react";
import { prescriptionNarration, type PrescriptionSection, type FeverGuide, type LocaleCode, type ScanStateResponse, type VoiceAnswerRequest, type VoiceTopic } from "@ohomed/contracts";
import { mark, pauseMs, trial } from "../lib/trial";
import { apiClient } from "../lib/api";
import { mediaPlayer, speakOnDevice, voiceRecorder } from "../lib/media";

export const steps = ["identity", "uses", "ingredients", "precautions"] as const;
type Section = typeof steps[number] | VoiceTopic | "document";
type Player = "idle" | "finished" | "loading" | "deferred" | "playing" | "paused" | "failed";
type Recording = "idle" | "starting" | "listening" | "sending" | "blocked" | "failed" | "unavailable";
export type Answer = {guide?: FeverGuide; topic: VoiceTopic; transcript?: string; text?: string; turnId?: string; showTopics?:boolean; documentTopic?:PrescriptionSection["kind"]};

export function useMedicineAudio({scanId, revision, documentText, documentSections}: ScanStateResponse, locale: LocaleCode, prompt:string) {
  const [index, setIndex] = useState(0);
  const [player, setPlayer] = useState<Player>("idle");
  const [slow, setSlow] = useState(() => {
    try { return localStorage.getItem("ohomed_slow") === "true"; } catch { return false; }
  });
  // Keep prefetched clips reusable when speed changes mid-sentence.
  const rate = useRef(slow ? 0.8 : 1);
  const [single, setSingle] = useState<Section>();
  const [asking, setAsking] = useState(false);
  const [conversationActive, setConversationActive] = useState(false);
  const [muted, setMuted] = useState(false);
  const [answer, setAnswer] = useState<Answer>();
  const answerRef = useRef<Answer | undefined>(undefined);
  const [history, setHistory] = useState<Answer[]>([]);
  const lastTopic = useRef<VoiceTopic | undefined>(undefined);
  const [full,setFull] = useState(false);
  const [mic, setMic] = useState<Recording>("idle");
  const wave = useRef<HTMLSpanElement>(null);
  const epoch = useRef(0);
  const pending = useRef<AbortController | undefined>(undefined);
  const sending = useRef(false);
  const conversationRef = useRef(false);
  const mutedRef = useRef(false);

  const restart = useRef<number | undefined>(undefined);
  function stop() {
    window.clearTimeout(restart.current);
    epoch.current++;
    pending.current?.abort();
    pending.current = undefined;
    mediaPlayer.stop();
    setPlayer("idle");
  }

  // Only one future response is held. A jump, question or language change
  // cancels both the active stream and the read-ahead request.
  async function play(from: number, topic?: Section, offset = 0) {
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
          if (asking) mark("voice-playing");
          const following = steps[i + 1];
          if (!topic && following) next = request(following);
        }, () => rate.current, i === from ? offset : 0);
        if (topic) break;
      }
      if (id === epoch.current) {
        setPlayer("finished");
      }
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
    else void play(player === "finished" && !single ? 0 : index, single);
  }

  function cancel() {
    stop();
    voiceRecorder.cancel();
    sending.current = false;
    setMic("idle");
    wave.current?.style.removeProperty("--level");
  }

  function disableLoop() {
    conversationRef.current = false;
    mutedRef.current = false;
    setConversationActive(false);
    setMuted(false);
  }

  function suspend() {
    disableLoop();
    cancel();
  }

  async function replay(result:Answer, follow = false) {
    if ((!result.turnId && !result.documentTopic) || !result.text || document.hidden) return;
    cancel();
    const id = epoch.current;
    setPlayer("loading");
    try {
      let started=false;
      let denied=false;
      const onStart=()=>{
        started=true;
        if (id === epoch.current) { setPlayer("playing"); mark("voice-playing"); }
      };
      try {
        await mediaPlayer.play(async signal => {
          const response=await apiClient.streamPlayback({
            scanId,revision,locale,speed:"normal",section:"clarify",turnId:result.turnId,
            confirmedPrivatePlayback:Boolean(documentText),documentTopic:result.documentTopic
          },signal);
          denied=response.status>=400 && response.status<500;
          return response;
        },onStart,() => rate.current);
      } catch (error) {
        if (started || denied || id!==epoch.current) throw error;
        const controller=new AbortController();
        pending.current=controller;
        await speakOnDevice(result.text,locale,rate.current,controller.signal,onStart);
      }
      if (id !== epoch.current) return;
      setPlayer("finished");
      if (follow && conversationRef.current && !mutedRef.current) {
        restart.current = window.setTimeout(() => {
          if (id === epoch.current && conversationRef.current && !mutedRef.current && !document.hidden) void ask(true);
        }, 220);
      }
    } catch {
      if (id === epoch.current) { suspend(); setPlayer("failed"); }
    }
  }

  async function requestAnswer(id:number, input:Pick<VoiceAnswerRequest,"choice"|"audioBase64">, label?:string) {
    const controller = new AbortController();
    pending.current = controller;
    const response = await apiClient.transcribeVoice(scanId, {
      questionId:documentText ? "ask-document" : "ask-product", revision, locale, ...input,
      previousTopic:lastTopic.current, previousTurnId:answerRef.current?.turnId,
    },controller.signal);
    if (id !== epoch.current) return;
    if (documentText && response.showDocument) { openFull(); return; }
    if (!response.answer || !response.turnId) throw new Error("No answer");
    const result:Answer = {topic:response.topic ?? "clarify",transcript:label ?? response.transcript,
      guide:response.guide,text:response.answer,turnId:response.turnId,showTopics:response.showTopics};
    cancel();
    if (result.guide) { disableLoop(); lastTopic.current = undefined; }
    else if (result.topic !== "clarify") lastTopic.current = result.topic;
    answerRef.current = result;
    setAnswer(result);
    setHistory(previous => [...previous,result]);
    const speak = !documentText || conversationRef.current || !!input.choice;
    if (result.showTopics) disableLoop();
    if (speak) void replay(result,!input.choice);
  }

  async function choose(choice:NonNullable<VoiceAnswerRequest["choice"]>,label:string) {
    suspend();
    mediaPlayer.unlock();
    const section = documentText && documentSections?.find(item=>item.kind===choice);
    if (section) {
      // A topic tap reads only this section and never opens the microphone.
      const result:Answer = {topic:"clarify",transcript:label,documentTopic:section.kind,
        text:prescriptionNarration(locale,section.kind,section.lines)};
      answerRef.current=result;
      setHistory(previous=>[...previous,result]);
      setAnswer(result);
      setAsking(true);
      void replay(result);
      return;
    }
    setAnswer(undefined);
    setAsking(true);
    setMic("sending");
    const id = epoch.current;
    try { await requestAnswer(id,{choice},label); }
    catch { if (id === epoch.current) { suspend(); setPlayer("failed"); } }
  }

  function silence(id: number) {
    if (id !== epoch.current || sending.current) return;
    mark("voice-silence");
    suspend();
    setMic("failed");
  }

  async function send(id = epoch.current) {
    if (id !== epoch.current || sending.current) return;
    const end = voiceRecorder.lastSoundTime();
    if (trial && end) performance.mark("oho-voice-last-sound", {startTime:end});
    mark("voice-send", {pauseMs});
    sending.current = true;
    setMic("sending");
    let audioBase64 = "";
    try {
      audioBase64 = await voiceRecorder.stop();
      if (id !== epoch.current) return;
      if (!audioBase64) throw new Error("Empty recording");
      await requestAnswer(id,{audioBase64});
    } catch {
      if (id === epoch.current) {
        suspend();
        setAnswer(undefined);
        setMic(audioBase64 ? "unavailable" : "failed");
      }
    }
  }

  async function ask(followUp=false) {
    if (document.hidden || mutedRef.current) return;
    conversationRef.current = true;
    setConversationActive(true);
    cancel();
    setFull(false);
    setSingle(undefined);
    setAsking(true);
    // Keep the previous turn for repeat, but never leave an old guide
    // attached to a failed or cancelled new recording.
    setAnswer(undefined);
    setMic("starting");
    const id = epoch.current;
    try {
      await voiceRecorder.start(() => {
        void send(id);
      }, level => {
        wave.current?.style.setProperty("--level", String(0.22 + level * 0.9));
      }, () => {
        if (id!==epoch.current || sending.current) return;
        // An unanswered automatic follow-up is the end of the conversation.
        if (followUp && answerRef.current) {
          suspend();
          setAnswer(answerRef.current);
          setPlayer("finished");
        } else silence(id);
      });
      if (epoch.current !== id) return;
      setMic("listening");
    } catch {
      if (id === epoch.current) { suspend(); setMic("blocked"); }
    }
  }

  function startConversation() {
    conversationRef.current = true;
    mutedRef.current = false;
    setConversationActive(true);
    setMuted(false);
    if (!asking || mic === "idle" || mic === "failed" || mic === "blocked") void ask();
  }

  function toggleMute() {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    cancel();
    if (!mutedRef.current) void ask();
  }

  function endConversation() {
    suspend();
    setFull(false);
    setAsking(false);
    setSingle(undefined);
    answerRef.current = undefined;
    lastTopic.current = undefined;
    setAnswer(undefined);
    setHistory([]);
  }

  function openFull() {
    endConversation();
    setFull(true);
  }

  useEffect(() => {
    endConversation();
    const id = epoch.current;
    queueMicrotask(() => {
      if (!prompt || id !== epoch.current || document.hidden) return;
      void mediaPlayer.play(signal=>apiClient.prompt(prompt,locale,signal),undefined,()=>rate.current)
        .catch(()=>{ /* The prompt is also shown on screen. */ });
    });
    function hide() { if (document.hidden) endConversation(); }
    document.addEventListener("visibilitychange",hide);
    window.addEventListener("pagehide",endConversation);
    return () => {
      document.removeEventListener("visibilitychange",hide);
      window.removeEventListener("pagehide",endConversation);
      suspend();
    };
  }, [scanId,revision,locale]);

  return {wave,index,player,mic,slow,asking,answer,conversationActive,muted,toggle,ask,send,choose,cancel,play,
    single,history,replay,full,openFull,suspend,startConversation,endConversation,toggleMute,
    changeSpeed: () => {
      rate.current = slow ? 1 : 0.8;
      mediaPlayer.setPlaybackRate(rate.current);
      setSlow(!slow);
      try { localStorage.setItem("ohomed_slow", String(!slow)); } catch { /* session only */ }
    },
  };
}
