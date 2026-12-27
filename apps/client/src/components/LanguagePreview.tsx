import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";
import "./Language.css";

export const locales = Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[];
export const languageText: Record<LocaleCode,[string,string,string]> = {
  en:["Choose your language","Continue","Scroll or tap to hear a preview"],
  hi:["अपनी भाषा चुनें","आगे बढ़ें","आवाज़ सुनने के लिए स्क्रॉल करें या टैप करें"],
  or:["ଆପଣଙ୍କ ଭାଷା ବାଛନ୍ତୁ","ଆଗକୁ ବଢ଼ନ୍ତୁ","ଶୁଣିବା ପାଇଁ ସ୍କ୍ରଲ୍ କରନ୍ତୁ କିମ୍ବା ଛୁଅନ୍ତୁ"],
  ml:["ഭാഷ തിരഞ്ഞെടുക്കുക","തുടരുക","കേൾക്കാൻ സ്ക്രോൾ ചെയ്യുക അല്ലെങ്കിൽ തൊടുക"],
  kn:["ನಿಮ್ಮ ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ","ಮುಂದುವರಿಸಿ","ಕೇಳಲು ಸ್ಕ್ರಾಲ್ ಮಾಡಿ ಅಥವಾ ಟ್ಯಾಪ್ ಮಾಡಿ"],
  te:["మీ భాషను ఎంచుకోండి","కొనసాగించండి","వినడానికి స్క్రోల్ చేయండి లేదా తాకండి"],
  ta:["உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்","தொடரவும்","கேட்க நகர்த்தவும் அல்லது தொடவும்"],
  mr:["तुमची भाषा निवडा","पुढे चला","ऐकण्यासाठी स्क्रोल करा किंवा टॅप करा"],
  bn:["আপনার ভাষা বেছে নিন","এগিয়ে যান","শুনতে স্ক্রল করুন বা ট্যাপ করুন"],
  gu:["તમારી ભાષા પસંદ કરો","આગળ વધો","સાંભળવા માટે સ્ક્રોલ કરો અથવા ટૅપ કરો"],
  pa:["ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ","ਅੱਗੇ ਵਧੋ","ਸੁਣਨ ਲਈ ਸਕ੍ਰੋਲ ਜਾਂ ਟੈਪ ਕਰੋ"],
};

const clip = (code:LocaleCode) => "/prompts/" + code + "-hello.mp3";

// Only the eleven public greetings are retained. Blob URLs let a browser
// play a cached MP3 immediately, including when it normally uses range requests.
const ready = new Map<LocaleCode,string>();
const loading = new Set<LocaleCode>();
async function preload(code:LocaleCode) {
  if (ready.has(code) || loading.has(code)) return;
  loading.add(code);
  try {
    const url = clip(code);
    const cache = await window.caches?.open("ohomed-greetings-v1").catch(()=>undefined);
    const cached = await cache?.match(url).catch(()=>undefined);
    const response = cached ?? await fetch(url,{cache:"force-cache"});
    if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/")) return;
    if (cache && !cached) void cache.put(url,response.clone()).catch(()=>{});
    ready.set(code,URL.createObjectURL(await response.blob()));
  } catch {
    // The direct clip URL remains available when storage is disabled.
  } finally {
    loading.delete(code);
  }
}

// Keep the preview independent of paused narration and its streaming buffer.
export function useLanguagePreview(enabled = true) {
  const player = useRef<HTMLAudioElement | null>(null);
  const [speaking, setSpeaking] = useState<LocaleCode>();
  const generation = useRef(0);
  function stop() {
    generation.current++;
    player.current?.pause();
    setSpeaking(undefined);
  }
  function play(code:LocaleCode) {
    stop();
    const id = generation.current;
    const audio = player.current ??= new Audio();
    audio.src = ready.get(code) ?? clip(code);
    const finish = () => { if (id === generation.current) setSpeaking(undefined); };
    audio.onended = finish;
    audio.onerror = finish;
    void audio.play().then(() => {
      if (id === generation.current) setSpeaking(code);
    }).catch(finish);
  }
  useEffect(() => {
    if (!enabled) return;
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange",hide);
    for (const code of locales) void preload(code);
    return () => {
      document.removeEventListener("visibilitychange",hide);
      stop();
    };
  },[enabled]);
  return {speaking,play,stop};
}

export function PreviewIcon({active}:{active:boolean}) {
  return active ? <span aria-hidden="true" className="lp-signal">
    {[7,14,20,12,6].map((height,i)=><i key={i} style={{height,animationDelay:(i*-.18)+"s"}}/>)}
  </span> : <Volume2 size={20} aria-hidden="true"/>;
}
