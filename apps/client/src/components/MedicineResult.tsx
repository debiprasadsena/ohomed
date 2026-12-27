import { conversationLabels } from "./Home";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, FileText, HeartPulse, Info, Pill, TestTubeDiagonal, LoaderCircle,
  Mic, Pause, Play, RotateCcw, Square, Volume2, X } from "lucide-react";
import { guidance, prescriptionHeading, UI_TRANSLATIONS, type LocaleCode, type ScanStateResponse } from "@ohomed/contracts";
import { mediaPlayer } from "../lib/media";
import { LanguagePill } from "./LanguagePill";
import { medicineLabels } from "./medicineLabels";
import { steps, useMedicineAudio } from "./useMedicineAudio";
import "./MedicineResult.css";

interface Props {
  scan: ScanStateResponse;
  photo: string;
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

const topics = ["uses","side_effects","precautions"] as const;

export function MedicineResult({scan, photo, locale, askLabel, changeLanguage, restart}: Props) {
  const rx = scan.documentText;
  const [rxAsk, scanned, warning] = rxLabels[locale];
  if (rx) askLabel = rxAsk;
  const audio = useMedicineAudio(scan, locale);
  const {index, asking, answer, player, mic} = audio;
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
  const back = () => audio.back(!all);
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

  const savedScroll = useRef(0);
  const turn = useRef<HTMLDivElement>(null);
  function ask() {
    if (!asking) savedScroll.current = body.current?.scrollTop ?? 0;
    void audio.ask();
  }
  useLayoutEffect(() => {
    if (!body.current) return;
    if (asking) {
      const top = turn.current?.offsetTop ?? 0;
      body.current.scrollTop = Math.max(0, top - 16);
    } else {
      body.current.scrollTop = savedScroll.current;
      savedScroll.current = 0;
    }
  }, [asking,answer,all,index]);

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

  return <div className="sage-mesh mr" lang={locale}>
    <main>
      <header>
        <button className="mr-back" aria-label={rx ? t.rescanPrescription : t.rescanMedicine} onClick={exit}><ArrowLeft/></button>
        <LanguagePill onOpen={audio.pauseForLanguage} onDismiss={audio.dismissLanguage} locale={locale} onChange={changeLanguage}/>
      </header>
      <div className="mr-pack">
        {rx ? <><div className="mr-doc-icon"><FileText/></div>
          <div><h1>{t.yourPrescription}</h1><span>{scanned}</span></div></> : <>
        <img src={photo} alt=""/>
        <div><h1 title={product.brandName}>{product.brandName}</h1><span>{product.formulation}</span></div></>}
        <button className="mr-info" aria-label={l.precautions + " · " + t.source}
          aria-haspopup="dialog" onClick={showInfo}><Info/></button>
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
      {asking ? <div className="mr-title"><strong>{askLabel}</strong>
        <button onClick={back} aria-label={t.closeBtn}><X/></button></div> : rx ? null :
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
          <p className="mr-warning mr-document-note">{warning}</p>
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
        </> : <div className="mr-body" ref={body} tabIndex={0} data-chat={asking}>
          {asking ? <>
            {audio.history.map((item,i) => <div key={i} className="mr-history">
              {item.transcript && <div className="mr-bubble">{t.youSaid} “{item.transcript}”</div>}
              {item.text ? <p>{item.text}</p> : item.topic === "refer" || item.topic === "clarify"
                ? <p>{t.checkPharmacist}</p> : <><h2>{l[item.topic]}</h2>{content(item.topic)}</>}
            </div>)}
            <div ref={turn} aria-live="polite" className="mr-turn" key={answer ? "answer" : "listen"}>
              {answer?.transcript && <div className="mr-bubble">{t.youSaid} “{answer.transcript}”</div>}
              {answer ? <>
                <h2>{answer.topic === "refer" || answer.topic === "clarify" ? "OhoMed" : l[answer.topic]}</h2>
                {answer.text ? <p>{answer.text}</p> : answer.topic === "refer" || answer.topic === "clarify" ?
                  <p>{t.checkPharmacist}</p> : content(answer.topic)}
              </> : <p>{recording ? t.listeningVoice : waiting ? conversationLabels[locale][mic === "sending" ? 2 : 3] : mic === "failed" ? l.retry : t.tapToSpeak}</p>}
            </div>
            {!answer && !waiting && !rx && <div className="mr-topics">{topics.map(topic =>
              <button key={topic} onClick={() => audio.respond({topic})}>{l[topic]}</button>)}</div>}
          </> : <>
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
          </>}
        </div>}
      </div>
      <footer>
        {player === "failed" && <p role="alert">{guidance[locale].unavailable}</p>}
        {(recording || waiting) ? (
          <div className="mr-audio" data-state={mic}>
            <span className="mr-visual" ref={audio.wave} aria-hidden="true">
              {recording ? <Wave/> : <Dots/>}
            </span>
          </div>
        ) : asking && answer && !busy ? (
          <button className="mr-continue" onClick={back}>
            <ArrowLeft/>{rx ? t.yourPrescription : all ? l.all : l.resume + " · " + l[section]}
          </button>
        ) : (!asking || answer) && (!reading || busy) && (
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
        <button className="mr-ask" disabled={waiting} aria-busy={waiting}
          aria-label={mic === "sending" ? t.stopAndSendVoice : mic === "starting" ? askLabel : undefined}
          onClick={() => recording ? audio.send() : ask()}>
          {recording ? <><Square fill="currentColor"/>{t.stopAndSendVoice}</> :
            waiting ? <LoaderCircle className="mr-spin"/> : <><Mic/>{asking ? l.again : askLabel}</>}
        </button>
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
