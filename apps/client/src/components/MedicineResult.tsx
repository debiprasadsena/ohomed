import { FeverMedicines } from "./FeverMedicines";
import { demoLabel } from "./scanLabels";
import { recovery } from "./scanRecovery";
import { mark } from "../lib/trial";
import { conversationLabels } from "./Home";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Check, FileText, HeartPulse, Info, Pill, TestTubeDiagonal, LoaderCircle,
  Mic, MessageSquare, MicOff, Pause, Play, RotateCcw, Square, Volume2, X } from "lucide-react";
import { guidance, prescriptionHeading, UI_TRANSLATIONS, type LocaleCode, type ScanStateResponse } from "@ohomed/contracts";
import { mediaPlayer } from "../lib/media";
import { LanguagePill } from "./LanguagePill";
import { medicineLabels } from "./medicineLabels";
import { steps, useMedicineAudio } from "./useMedicineAudio";
import "./MedicineResult.css";

interface Props {
  scan: ScanStateResponse;
  photo: string;
  announce?: boolean;
  sample?: boolean;
  locale: LocaleCode;
  askLabel: string;
  changeLanguage: (locale: LocaleCode) => void;
  restart: () => void;
}

const rxLabels: Record<LocaleCode,[string,string,string]> = {
  en:["Ask about this prescription","Selected lines from the scan","Some details may be missing. Check the original with a pharmacist."],
  hi:["पर्चे के बारे में पूछें","स्कैन की चुनी हुई पंक्तियाँ","दवा लेने से पहले फ़ार्मासिस्ट से मूल पर्चा जाँच करवाएँ।"],
  or:["ପ୍ରେସ୍କ୍ରିପସନ୍ ବିଷୟରେ ପଚାରନ୍ତୁ","ସ୍କାନ୍‌ରୁ ବଛାଯାଇଥିବା ଧାଡ଼ି","ଔଷଧ ନେବା ପୂର୍ବରୁ ମୂଳ ପ୍ରେସ୍କ୍ରିପସନ୍ ଫାର୍ମାସିଷ୍ଟଙ୍କୁ ଦେଖାନ୍ତୁ।"],
  ml:["കുറിപ്പിനെക്കുറിച്ച് ചോദിക്കൂ","തിരഞ്ഞെടുത്ത വരികൾ","മരുന്ന് കഴിക്കുന്നതിന് മുമ്പ് യഥാർഥ കുറിപ്പ് ഫാർമസിസ്റ്റിനെ കാണിക്കുക."],
  kn:["ಚೀಟಿ ಬಗ್ಗೆ ಕೇಳಿ","ಆಯ್ದ ಸಾಲುಗಳು","ಔಷಧ ತೆಗೆದುಕೊಳ್ಳುವ ಮೊದಲು ಮೂಲ ಚೀಟಿಯನ್ನು ಔಷಧಗಾರರಿಗೆ ತೋರಿಸಿ."],
  te:["ప్రిస్క్రిప్షన్ గురించి అడగండి","ఎంచుకున్న పంక్తులు","మందు తీసుకునే ముందు అసలు చీటీని ఫార్మసిస్ట్‌కు చూపించండి."],
  ta:["மருந்துச் சீட்டு பற்றிக் கேளுங்கள்","தேர்ந்தெடுத்த வரிகள்","மருந்து எடுக்கும் முன் அசல் சீட்டை மருந்தாளரிடம் காட்டவும்."],
  mr:["चिठ्ठीबद्दल विचारा","निवडक ओळी","औषध घेण्यापूर्वी मूळ चिठ्ठी फार्मासिस्टला दाखवा."],
  bn:["প্রেসক্রিপশন নিয়ে জিজ্ঞাসা করুন","বাছাই করা লাইন","ওষুধ খাওয়ার আগে আসল প্রেসক্রিপশন ফার্মাসিস্টকে দেখান।"],
  gu:["પ્રિસ્ક્રિપ્શન વિશે પૂછો","પસંદ કરેલી પંક્તિઓ","દવા લેતા પહેલાં મૂળ ચિઠ્ઠી ફાર્માસિસ્ટને બતાવો."],
  pa:["ਪਰਚੀ ਬਾਰੇ ਪੁੱਛੋ","ਚੁਣੀਆਂ ਹੋਈਆਂ ਲਾਈਨਾਂ","ਦਵਾਈ ਲੈਣ ਤੋਂ ਪਹਿਲਾਂ ਅਸਲ ਪਰਚੀ ਫਾਰਮਾਸਿਸਟ ਨੂੰ ਦਿਖਾਓ।"],
};

const privateNotice: Record<LocaleCode,string> = {
  en:"Check against the original. Play only in private.",
  hi:"मूल पर्चे से मिलाएँ। अकेले में ही सुनें।",
  or:"ମୂଳ ପ୍ରେସ୍କ୍ରିପସନ୍ ସହ ମିଳାନ୍ତୁ। ଏକା ଥିଲେ ଶୁଣନ୍ତୁ।",
  ml:"അസലുമായി ഒത്തുനോക്കുക. സ്വകാര്യമായി മാത്രം കേൾക്കുക.",
  kn:"ಮೂಲ ಚೀಟಿಯೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ. ಖಾಸಗಿಯಾಗಿ ಮಾತ್ರ ಆಲಿಸಿ.",
  te:"అసలుతో పోల్చి చూడండి. ఒంటరిగా ఉన్నప్పుడే వినండి.",
  ta:"அசலுடன் சரிபார்க்கவும். தனியாக இருக்கும்போது மட்டும் கேட்கவும்.",
  mr:"मूळ चिठ्ठीशी तपासा. एकांतातच ऐका.",
  bn:"আসলের সঙ্গে মিলিয়ে নিন। একা থাকলেই শুনুন।",
  gu:"મૂળ ચિઠ્ઠી સાથે તપાસો. એકાંતમાં જ સાંભળો.",
  pa:"ਅਸਲ ਪਰਚੀ ਨਾਲ ਮਿਲਾਓ। ਇਕੱਲੇ ਹੋਣ ਵੇਲੇ ਹੀ ਸੁਣੋ।",
};

const voiceLabels: Record<LocaleCode,[string,string,string,string]> = {
  en:["Mic off","Thinking","Cancel","Interrupt and ask"],
  ml:["മൈക്ക് ഓഫ്","ആലോചിക്കുന്നു","റദ്ദാക്കുക","നിർത്തി ചോദിക്കുക"],
  or:["ମାଇକ୍ ବନ୍ଦ","ଭାବୁଛି","ବାତିଲ କରନ୍ତୁ","ଅଟକାଇ ପଚାରନ୍ତୁ"],
  hi:["माइक बंद है","सोच रहा हूँ","रद्द करें","रोककर पूछें"],
  kn:["ಮೈಕ್ ಆಫ್","ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ","ರದ್ದುಮಾಡಿ","ನಿಲ್ಲಿಸಿ ಕೇಳಿ"],
  te:["మైక్ ఆఫ్","ఆలోచిస్తున్నాను","రద్దు చేయండి","ఆపి అడగండి"],
  ta:["மைக் அணைக்கப்பட்டுள்ளது","யோசிக்கிறேன்","ரத்து செய்","நிறுத்திக் கேளுங்கள்"],
  mr:["माइक बंद आहे","विचार करत आहे","रद्द करा","थांबवून विचारा"],
  bn:["মাইক বন্ধ","ভাবছি","বাতিল করুন","থামিয়ে জিজ্ঞাসা করুন"],
  gu:["માઇક બંધ છે","વિચારી રહ્યો છું","રદ કરો","રોકીને પૂછો"],
  pa:["ਮਾਈਕ ਬੰਦ ਹੈ","ਸੋਚ ਰਿਹਾ ਹਾਂ","ਰੱਦ ਕਰੋ","ਰੋਕ ਕੇ ਪੁੱਛੋ"],
};
const prompts:Record<LocaleCode,[string,string,string,string,string,string,string]> = {
  en:["Scan complete","What would you like to know?","View full result","Ask by voice","View conversation","Mute microphone","End"],
  hi:["स्कैन पूरा हुआ","आप क्या जानना चाहते हैं?","पूरा परिणाम देखें","बोलकर पूछें","बातचीत देखें","माइक बंद करें","समाप्त"],
  or:["ସ୍କାନ୍ ସରିଲା","ଆପଣ କ’ଣ ଜାଣିବାକୁ ଚାହାନ୍ତି?","ସମ୍ପୂର୍ଣ୍ଣ ଫଳାଫଳ ଦେଖନ୍ତୁ","କହି ପଚାରନ୍ତୁ","କଥାବାର୍ତ୍ତା ଦେଖନ୍ତୁ","ମାଇକ୍ ବନ୍ଦ କରନ୍ତୁ","ଶେଷ"],
  ml:["സ്കാൻ പൂർത്തിയായി","എന്താണ് അറിയേണ്ടത്?","മുഴുവൻ ഫലം കാണുക","സംസാരിച്ച് ചോദിക്കൂ","സംഭാഷണം കാണുക","മൈക്ക് ഓഫ് ചെയ്യുക","അവസാനിപ്പിക്കുക"],
  ta:["ஸ்கேன் முடிந்தது","என்ன தெரிந்துகொள்ள விரும்புகிறீர்கள்?","முழு முடிவு","பேசிக் கேளுங்கள்","உரையாடல்","மைக் அணைக்கவும்","முடி"],
  te:["స్కాన్ పూర్తయింది","ఏం తెలుసుకోవాలి?","పూర్తి ఫలితం","మాట్లాడి అడగండి","సంభాషణ","మైక్ ఆపండి","ముగించు"],
  kn:["ಸ್ಕ್ಯಾನ್ ಮುಗಿದಿದೆ","ಏನು ತಿಳಿಯಬೇಕು?","ಪೂರ್ಣ ಫಲಿತಾಂಶ","ಮಾತನಾಡಿ ಕೇಳಿ","ಸಂಭಾಷಣೆ","ಮೈಕ್ ಆಫ್ ಮಾಡಿ","ಮುಗಿಸಿ"],
  mr:["स्कॅन पूर्ण","काय जाणून घ्यायचे आहे?","पूर्ण निकाल","बोलून विचारा","संभाषण पहा","माइक बंद करा","समाप्त"],
  bn:["স্ক্যান সম্পূর্ণ","কী জানতে চান?","পুরো ফলাফল","মুখে বলুন","কথোপকথন দেখুন","মাইক বন্ধ করুন","শেষ"],
  gu:["સ્કેન પૂર્ણ","શું જાણવા માંગો છો?","સંપૂર્ણ પરિણામ","બોલીને પૂછો","વાતચીત જુઓ","માઇક બંધ કરો","સમાપ્ત"],
  pa:["ਸਕੈਨ ਪੂਰਾ","ਕੀ ਜਾਣਨਾ ਚਾਹੁੰਦੇ ਹੋ?","ਪੂਰਾ ਨਤੀਜਾ","ਬੋਲ ਕੇ ਪੁੱਛੋ","ਗੱਲਬਾਤ ਵੇਖੋ","ਮਾਈਕ ਬੰਦ ਕਰੋ","ਖਤਮ"],
};

function SpokenWheel({text, fraction, browse=false}: {text:string; fraction:number; browse?:boolean}) {
  const [selected,setSelected] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    if (!browse && track.current) {
      track.current.scrollTop=0;
      setSelected(0);
    }
  },[browse]);
  const measure = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<string[]>([]);
  useLayoutEffect(() => {
    const probe = measure.current!;
    function wrap() {
      // Use the browser's shaping and actual font metrics, including Indic scripts.
      const rows: string[] = [];
      let top = -1;
      for (const word of probe.querySelectorAll("span")) {
        if (word.offsetWidth > probe.clientWidth) {
          // Split unusually long names only at grapheme boundaries.
          const range = document.createRange();
          const node = word.firstChild!;
          let start = 0;
          const value = word.textContent!.trim();
          for (const {index, segment} of new Intl.Segmenter(undefined, {granularity:"grapheme"}).segment(value)) {
            range.setStart(node, start);
            range.setEnd(node, index + segment.length);
            if (index > start && range.getBoundingClientRect().width > probe.clientWidth) {
              rows.push(value.slice(start,index));
              start = index;
            }
          }
          rows.push(value.slice(start));
          top = -1;
          continue;
        }
        if (word.offsetTop !== top) {
          rows.push("");
          top = word.offsetTop;
        }
        rows[rows.length - 1] = rows[rows.length - 1]! + word.textContent;
      }
      setLines(rows.map(row => row.trim()));
    }
    wrap();
    const observer = new ResizeObserver(wrap);
    observer.observe(probe);
    document.fonts.ready.then(() => { if (probe.isConnected) wrap(); });
    return () => observer.disconnect();
  }, [text]);

  // Estimate each line's share of the clip from its word count.
  const counts = lines.map(line => line.split(/\s+/).length);
  const position = fraction * counts.reduce((sum,n) => sum + n, 0);
  let active = 0;
  let end = counts[0] ?? 0;
  while (active + 1 < lines.length && position >= end) end += counts[++active]!;
  if (browse) active=Math.min(selected,Math.max(0,lines.length-1));

  return <div className="voice-spoken-wheel" role="group" aria-label={text}>
    <div className="voice-measure" ref={measure} aria-hidden="true">
      {text.trim().split(/\n+/).map((part,i) => <div key={i} dir="auto">
        {part.trim().replace(/\s+/g," ").split(/(?<=[/ \u2010-])/u).map((word,j) => <span key={j}>{word}</span>)}
      </div>)}
    </div>
    <div ref={track} className="voice-spoken-track" data-browse={browse} aria-hidden={!browse}
      tabIndex={browse ? 0 : undefined}
      onScroll={browse ? event=>{
        const el=event.currentTarget;
        setSelected(Math.max(0,Math.round(el.scrollTop / (el.clientHeight/3))));
      } : undefined}
      style={{transform:`translateY(${browse ? 0 : -active*1.65}em)`}}>
      {lines.map((line,i) => <div key={i} dir="auto"
        className={i===active ? "current" : Math.abs(i-active)===1 ? "neighbor" : ""}>{line}</div>)}
    </div>
  </div>;
}

export function MedicineResult({scan, sample=false, announce=true, photo, locale, askLabel, changeLanguage, restart}: Props) {
  const rx = scan.documentText;
  const [rxAsk, scanned, warning] = rxLabels[locale];
  if (rx) askLabel = rxAsk;
  const [ready,prompt,view,speak,conversation,mute,end] = prompts[locale];
  const confirmation = sample ? demoLabel[locale] : ready;
  const audio = useMedicineAudio(scan,locale,!announce ? "" : scan.documentPartial ? recovery[locale].partial : confirmation+". "+prompt);
  const sheet = useRef<HTMLDialogElement>(null);
  const drag = useRef(0);
  const [replaying,setReplaying] = useState<number>();
  const [request,setRequest] = useState<Parameters<typeof audio.choose>>();
  const [showConfirmation,setShowConfirmation] = useState(true);
  const [spokenFraction,setSpokenFraction] = useState(0);
  useEffect(()=>{
    setShowConfirmation(true);
    const timer = window.setTimeout(()=>setShowConfirmation(false),3000);
    return ()=>window.clearTimeout(timer);
  },[scan.scanId,scan.revision]);
  useLayoutEffect(()=>{ sheet.current?.close(); setRequest(undefined); },[locale,scan.scanId,scan.revision]);
  const {index, asking, answer, player, mic, conversationActive, muted} = audio;
  const [all, setAll] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const product = scan.product!;
  const learn = scan.learn;
  const t = UI_TRANSLATIONS[locale];
  const l = medicineLabels[locale];
  const section = steps[index]!;
  const loading = player === "loading";
  const speaking = player === "playing";
  const waiting = mic === "starting" || mic === "sending";
  const recording = mic === "listening";
  const info = useRef<HTMLDialogElement>(null);
  const reading = all && !asking;
  const finished = player === "finished";
  const paused = player === "paused" || player === "deferred";
  const busy = loading || speaking || paused;
  const thinking = waiting || loading;
  const state = recording ? "listening" : thinking ? "thinking" : speaking ? "speaking"
    : mic === "blocked" || mic === "failed" || mic==="unavailable" || player === "failed" ? "error" : "idle";
  const [offLabel, thinkingLabel, cancelLabel, interruptLabel] = voiceLabels[locale];
  const status = recording ? t.listeningVoice : speaking ? t.ohoSpeaking
    : mic === "starting" ? conversationLabels[locale][3] : thinking ? thinkingLabel : offLabel;
  useLayoutEffect(() => {
    if (rx) mark("rx-render");
  }, [scan.scanId, scan.revision, rx]);
  useLayoutEffect(() => {
    if (answer) mark("voice-answer");
  }, [answer]);

  function mode(readAll: boolean) {
    if (all === readAll) return;
    setAll(readAll);
    if (readAll) audio.cancel();
    else void audio.play(index);
  }
  function showInfo() {
    if (speaking) audio.toggle();
    else if (loading || recording || waiting) audio.cancel();
    info.current?.showModal();
  }
  const guided = !rx && !asking && !all;
  const gesture = useRef<{x:number; y:number; index:number} | null>(null);
  const progress = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const current = progress.current?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!current) return;
    const update = () => {
      const fraction = finished ? 1 : (speaking || paused) ? mediaPlayer.fractionPlayed() : null;
      current.style.setProperty("--played", String(fraction ?? 0));
    };
    update();
    if (!speaking) return;
    const timer = window.setInterval(update, 120);
    return () => window.clearInterval(timer);
  }, [index, player, guided]);

  useEffect(() => {
    if (!speaking) {
      setSpokenFraction(finished ? 1 : 0);
      return;
    }
    const update = () => setSpokenFraction(mediaPlayer.fractionPlayed() ?? 0);
    update();
    const timer = window.setInterval(update, 120);
    return () => window.clearInterval(timer);
  }, [speaking, finished, answer?.turnId]);

  const ask = () => { setRequest(undefined); void audio.ask(); };
  const source = learn?.sourceReference && <small>{t.source} · {/^https:\/\//.test(learn.revision) ?
              <a href={learn.revision} target="_blank" rel="noreferrer">{learn.sourceReference}</a> : learn.sourceReference}</small>;

  function content(key: typeof steps[number] | "side_effects") {
    if (key === "identity") return <>
      <p>{product.brandName} · {product.formulation}</p>
    </>;
    if (key === "ingredients") return <>
      <small>{l.strength}</small>
      <dl>{product.genericIngredients.map(({name, strength}, i) =>
        <div key={i}><dt>{name}</dt><dd>{strength}</dd></div>)}</dl>
    </>;
    const facts = key === "uses" ? learn?.commonUses : key === "precautions" ? learn?.precautions : learn?.sideEffects;
    return facts?.length ? facts.map((fact,i) => <p key={i}>{fact}</p>) : <p>{t.checkPharmacist}</p>;
  }

  const control = speaking || loading ? l.pause : paused ? l.resume : finished ? l.replay : t.listen;
  function exit() {
    audio.cancel();
    restart();
  }

  const header = <header>
    <button className="mr-back" aria-label={sample || asking || audio.full ? t.closeBtn : rx ? t.rescanPrescription : t.rescanMedicine}
      onClick={asking || audio.full ? audio.endConversation : exit}><ArrowLeft/></button>
    <LanguagePill showGlobe={!audio.full} onOpen={audio.suspend} locale={locale} onChange={changeLanguage}/>
  </header>;

  if (!audio.full) {
    const guide = asking && locale === "en" && mic === "idle" && !muted ? answer?.guide : undefined;
    const showTopics = rx && asking && (answer?.showTopics || state==="error");
    const privateReply = rx && answer && !answer.showTopics && !busy && mic==="idle" && !finished && !muted;
    const privacy = guide ? "Play only in private." : privateNotice[locale];
    const failed = state==="error";
    const idle = !waiting && !recording && !busy && !muted;
    const retryTopic = idle && player==="failed" && !answer && request;
    const retryAudio = idle && player==="failed" && answer;
    const phase = muted ? "muted" : privateReply && !failed ? "private" : state;
    const caption = !asking ? ready : retryAudio ? guidance[locale].unavailable : mic==="unavailable" || retryTopic ? (locale==="en" ? "Try again" : l.again) : failed ? offLabel : privateReply ? (locale==="en" ? "Private answer · Tap Read aloud" : t.listen)
      : (finished || guide && !busy) && locale==="en" ? "Your turn" : status;
    const latest = !asking ? prompt : mic==="blocked" ? locale==="en" ? "Allow microphone access to ask by voice." : guidance[locale].unavailable : mic==="failed" ? l.retry : muted ? l.resume :
      mic==="unavailable" ? (locale==="en" ? rx ? "Voice unavailable. Choose a topic below." : "Voice unavailable. Try again." : prompt) :
      retryTopic ? (locale==="en" ? "Couldn’t load the answer. Try again." : t.cannotConfirm) :
      waiting && request ? request[1] : answer?.text || (failed ? l.retry : recording ? askLabel : thinking ? thinkingLabel : askLabel);
    const choices = rx ? (["medicine","test","care","unclear"] as const).filter(key=>
      key==="unclear" || !scan.documentSections?.length || scan.documentSections.some(section=>section.kind===key)) :
      (["uses","side_effects","ingredients","precautions"] as const);
    function openSheet() {
      if (busy || recording || waiting || conversationActive || muted) audio.suspend();
      sheet.current?.showModal();
      const log=sheet.current?.querySelector(".voice-log");
      if(log) log.scrollTop=log.scrollHeight;
    }
    function action() {
      if (retryTopic) void audio.choose(...retryTopic);
      else if (retryAudio) void audio.replay(retryAudio);
      else if (muted) audio.toggleMute();
      else if (recording) void audio.send();
      else if (thinking) audio.suspend();
      else ask();
    }
    const label = retryAudio ? t.listen : retryTopic ? locale==="en" ? "Try again" : l.again :
      muted ? l.resume : recording ? t.stopAndSendVoice : thinking ? cancelLabel :
      speaking ? interruptLabel : !asking ? speak : locale==="en" ? failed ? "Try again" : "Ask another question" : l.again;
    return <div className="sage-mesh mr voice" lang={locale}>
      <main data-phase={phase} className="voice-chat">
        <div className="voice-hero">
          {!guide && photo && <img className="voice-hero-image" src={photo} alt="" />}
          <div className="voice-hero-content">
            {header}
            <div className="voice-subject">
            {guide ? <><h1>Fever in adults</h1><span>General information</span></> : <>
            <span className="voice-confirmation" aria-hidden={!sample && !showConfirmation}>
              {!sample && <Check size={15} strokeWidth={2.5} aria-hidden="true"/>}
              {!sample && rx && locale==="en" ? "Prescription scanned" : confirmation}
            </span>
            <h1>{rx ? sample ? t.sampleHandwrittenRx : t.yourPrescription : product.brandName}</h1>
            <span>{rx ? scan.documentPartial ? recovery[locale].partial : locale==="en" ? "Some lines may be unclear" : scanned : product.formulation}</span>
            </>}
            </div>
          </div>
        </div>
        <div className="voice-stage">
          {!asking && <div className="voice-intro">
            <p className="voice-latest" dir="auto" aria-live="polite">{latest}</p>
          </div>}
          <button className="voice-wave" onClick={privateReply && !retryAudio ? ()=>void audio.replay(answer,true) : action}
            aria-label={privateReply ? t.listen : label}>
            <span ref={audio.wave} aria-hidden="true">{Array.from({length:27},(_,i)=>{
              const d=i-13;
              const h = thinking ? 13 : muted || phase==="private" ? 5 :
                failed ? 5+15*Math.exp(-d*d/28) : recording || speaking ?
                8+Math.exp(-d*d/100)*(18+64*Math.cos(d*.44+(recording?1:-.65))**2) :
                6+48*Math.cos(d*.36)**2*Math.exp(-d*d/90);
              return <i key={i} style={{height:h,left:"calc(50% + "+(thinking?Math.sign(d)*25:d*9)+"px)",
                opacity:thinking ? Math.abs(d)>1?0:.7-.28*d : 1-.05*Math.abs(d),animationDelay:d*.11+"s"}}/>;
            })}</span>
          </button>
          {asking && <>
            <div role="status"><span key={caption}>{caption}</span></div>
            {answer?.text && !answer.showTopics && !muted && mic==="idle" ?
              <SpokenWheel key={answer.turnId ?? answer.documentTopic} text={answer.text} browse={!busy && !finished}
                fraction={loading ? 0 : finished ? 1 : spokenFraction}/>
              : mic==="sending" ?
              <SpokenWheel text={request?.[1] ?? thinkingLabel} fraction={0}/>
              : <p className="voice-latest" dir="auto" aria-live={rx?"off":"polite"}>{latest}</p>}
            {guide && <FeverMedicines guide={guide} onOpen={() => { if (busy) audio.suspend(); }}/>}
          </>}
          {(!asking || showTopics) && <div className="voice-topics">{choices.map(key=>{
            if (showTopics && key==="unclear") return null;
            const title=key==="unclear" ? locale==="en"?"Unclear lines":t.cannotConfirm! :
              key==="medicine"||key==="test"||key==="care" ? key==="care" && locale==="en" ? "Instructions" :
              prescriptionHeading(locale,key) : key==="uses"&&locale==="en"?"Uses":l[key];
            return <button key={key} aria-label={rx ? title+" · "+t.listen : undefined}
              onClick={()=>{setRequest([key,title]);void audio.choose(key,title);}}>
              {title}</button>;
          })}{showTopics && <button onClick={audio.openFull}>{view}</button>}</div>}
        </div>
        <footer>
          {!asking ? <button onClick={audio.openFull}>{view}</button> : <>
            {rx && idle && answer && !answer.showTopics && !showTopics && <button onClick={audio.openFull}>{view}</button>}
          </>}
          <div className={"mr-actions"+(!asking ? " voice-home-actions" : "")}>
            {privateReply || retryAudio
              ? <button className="voice-end" aria-label={t.closeBtn} onClick={audio.endConversation}><X/></button>
              : idle && answer
                ? <button className="mr-replay" aria-label={rx?t.listen:l.replay}
                    onClick={()=>void audio.replay(answer,true)}>{rx?<Volume2/>:<RotateCcw/>}</button>
                : asking
                  ? <button className="voice-end" aria-label={end} onClick={audio.endConversation}><X/></button>
                  : <span className="voice-action-placeholder" aria-hidden="true"/>}
            <button className="mr-ask" onClick={privateReply && !retryAudio ? ()=>void audio.replay(answer,true) : action}>
              {privateReply || retryAudio?<Volume2/>:retryTopic?<RotateCcw/>:recording?<Square/>:thinking?<X/>:<Mic/>}
              {privateReply && !retryAudio ? locale==="en"?"Read aloud":t.listen : label}
            </button>
            {recording || conversationActive && !muted && !waiting && !privateReply
              ? <button className="voice-mute" aria-label={mute} onClick={audio.toggleMute}><MicOff/></button>
              : !!audio.history.length
              ? <button className="voice-conversation" aria-label={conversation} aria-haspopup="dialog" onClick={openSheet}>
                  <MessageSquare/>
                </button>
              : <span className="voice-action-placeholder" aria-hidden="true"/>}
          </div>
        </footer>
        {asking && <dialog ref={sheet} onClose={()=>{if(busy)audio.cancel();}} aria-labelledby="voice-title" onClick={e=>{if(e.target===e.currentTarget)sheet.current?.close();}}>
          <div className="mr-sheet">
            <div className="mr-title" onTouchStart={e=>{drag.current=e.touches[0]!.clientY;}}
              onTouchEnd={e=>{if(e.changedTouches[0]!.clientY-drag.current>50)sheet.current?.close();}}>
              <h2 id="voice-title">{conversation}</h2><button aria-label={t.closeBtn} onClick={()=>sheet.current?.close()}><X/></button>
            </div>
            <div className="voice-log">{rx && <small>{privacy}</small>}{audio.history.map((item,i)=><article key={i}>
              <strong>{t.youSaid}</strong><p dir="auto">{item.transcript}</p>
              <div className="mr-title"><strong>Oho</strong>
                <button aria-label={(busy && replaying===i ? cancelLabel : t.listen)+" "+(i+1)} onClick={()=>{
                  if(busy && replaying===i) audio.cancel();
                  else { setReplaying(i); void audio.replay(item); }
                }}>
                  {busy && replaying===i?<Square/>:<Volume2/>}</button></div>
              <p dir="auto">{item.text}</p>
            </article>)}</div>
            <button className="mr-ask" onClick={()=>{sheet.current?.close();ask();}}><Mic/>{l.again}</button>
          </div>
        </dialog>}
      </main>
    </div>;
  }

  return <div className="sage-mesh mr" lang={locale}>
    <main>
      {header}
      <div className="mr-pack">
        {rx ? <><div className="mr-doc-icon"><FileText/></div>
          <div><h1>{sample ? t.sampleHandwrittenRx : t.yourPrescription}</h1><span>{sample ? confirmation : scanned}</span></div></> : <>
        {photo && <img src={photo} alt=""/>}
        <div><h1 title={product.brandName}>{product.brandName}</h1><span>{sample ? confirmation+" · " : ""}{product.formulation}</span></div></>}
        {!asking && <button className="mr-info" aria-label={l.precautions + " · " + t.source}
          aria-haspopup="dialog" onClick={showInfo}><Info/></button>}
      </div>
      <dialog ref={info} aria-labelledby="mr-info-title" onClick={event => {
        if (event.target === event.currentTarget) info.current?.close();
      }}>
        <div className="mr-sheet">
          <div className="mr-title"><h2 id="mr-info-title">{l.precautions}</h2>
            <button aria-label={t.closeBtn} onClick={() => info.current?.close()}><X/></button>
          </div>
          {rx ? <p className="mr-warning">{warning}</p> : <><strong>{product.brandName} · {product.formulation}</strong>
          <p className="mr-warning">{t.confirmDoseFooter}</p>
          {content("precautions")}
          {source}
          <small>{t.generalInfoFooter}</small></>}
        </div>
      </dialog>
      {asking || rx ? null :
        <div className="mr-modes">
          <button aria-pressed={!all} onClick={() => mode(false)}>{l.guided}</button>
          <button aria-pressed={all} onClick={() => mode(true)}>{l.all}</button>
        </div>}
      <div className="mr-panel">
        {rx && !asking ? <>
          <div className="mr-body mr-document" ref={body} tabIndex={0}>
            {scan.documentSections?.map(({kind,lines},i) => {
              const Icon = {medicine:Pill,test:TestTubeDiagonal,care:HeartPulse}[kind];
              return <section key={i}>
                <h2><Icon size={19} aria-hidden="true"/>{prescriptionHeading(locale,kind)}</h2>
                <p dir="auto">{lines.join("\n")}</p>
              </section>;
            }) ?? <p>{rx}</p>}
          </div>
          <p className="mr-warning mr-document-note">{scan.documentPartial ? recovery[locale].partial+" "+warning : warning}</p>
        </> : guided ? <>
          <div className="mr-progress" ref={progress} role="group" aria-label={l.guided}>
            {steps.map((key,i) => <button key={key} aria-label={(i+1) + " · " + l[key]}
              aria-current={i === index ? "step" : undefined} data-complete={i < index}
              onClick={() => audio.play(i)}><i/></button>)}
          </div>
          <div className="mr-pages" aria-live="polite"
            onTouchStart={event => {
              const touch = event.touches[0];
              gesture.current = touch && event.touches.length === 1 ?
                {x:touch.clientX, y:touch.clientY, index} : null;
            }}
            onTouchCancel={() => { gesture.current = null; }}
            onTouchEnd={event => {
              const start = gesture.current;
              gesture.current = null;
              const end = event.changedTouches[0];
              if (!start || !end || start.index !== index) return;
              const dx = end.clientX - start.x;
              if (Math.abs(dx) < 44 || Math.abs(dx) < 1.6 * Math.abs(end.clientY - start.y)) return;
              const next = index + (dx < 0 ? 1 : -1);
              if (steps[next]) void audio.play(next);
            }}>
            {steps.map((key,i) => <div key={key} className="mr-body mr-page"
              data-side={Math.sign(i-index)} inert={i !== index} aria-hidden={i !== index}
              ref={i === index ? body : undefined} tabIndex={0}>
              <div><h2><button aria-label={t.listen + " · " + l[key]} onClick={() => audio.play(i)}>
                {l[key]}</button></h2>{content(key)}</div>
            </div>)}
          </div>
          <div className="mr-count">{index+1} / {steps.length}</div>
        </> : <div className="mr-body" ref={body} tabIndex={0}>
            {[...steps,"side_effects" as const].map(key => {
              const current = audio.single === key && busy;
              const Icon = current ? speaking ? Pause : loading ? LoaderCircle : Play : Volume2;
              return <section key={key}>
                <h2><button aria-label={(current ? control : t.listen) + " · " + l[key]}
                  onClick={() => current ? audio.toggle() : audio.play(index,key)}>
                  {l[key]}<Icon fill={current && !loading ? "currentColor" : "none"} className={current && loading ? "mr-spin" : ""}/>
                </button></h2>
                {content(key)}
              </section>;
            })}
            {source}
            <small>{t.generalInfoFooter}</small>
        </div>}
      </div>
      <footer>
        {player === "failed" && <p role="alert">{guidance[locale].unavailable}</p>}
        {(!reading || busy) && (
          <div className="mr-audio mr-playback" data-state={player}>
            <button className="mr-player" data-state={player} onClick={audio.toggle} aria-label={control}>
              <span className="mr-player-icon" aria-hidden="true">
                <Pause fill="currentColor" data-active={speaking || loading}/>
                <Play fill="currentColor" data-active={!(speaking || loading || finished)}/>
                <RotateCcw data-active={finished}/>
              </span>
              <span className="mr-visual" aria-hidden="true">
                <Wave/>
                {loading && <Dots/>}
              </span>
            </button>
            <button className="mr-speed" aria-pressed={audio.slow}
              aria-label={l.slower + " · " + (audio.slow ? "0.8×" : "1×")}
              onClick={audio.changeSpeed}>{audio.slow ? "0.8×" : "1×"}</button>
          </div>
        )}
        <button className="mr-ask" onClick={ask}><Mic/>{askLabel}</button>
      </footer>
    </main>
  </div>;
}

const bars = [5,8,13,19,26,17,10,15,27,38,32,20,13,18,30,43,34,19,12,18,26,19,12,8,5];

function Wave() {
  return <span className="mr-wave" aria-hidden="true">{bars.map((height,i) =>
    <i key={i} style={{height, animationDelay: (-i * 0.115) + "s"}}/>)}</span>;
}

function Dots() {
  return <span className="mr-dots"><i/><i/><i/></span>;
}
