import { useRef } from "react";
import { CirclePlay, FileText, ImageUp, Pill, X } from "lucide-react";
import type { LocaleCode, ScanTarget } from "@ohomed/contracts";
import { LanguagePill } from "./LanguagePill";
import "./Home.css";

export const conversationLabels: Record<LocaleCode,[string,string,string,string]> = {
  en:["What would you like me to read?","Upload photo or PDF","Getting your answer…","Starting microphone…"],
  hi:["मैं आपके लिए क्या पढ़ूँ?","फ़ोटो या PDF अपलोड करें","जवाब तैयार कर रहा हूँ…","माइक चालू हो रहा है…"],
  or:["ମୁଁ ଆପଣଙ୍କ ପାଇଁ କ’ଣ ପଢ଼ିବି?","ଫଟୋ କିମ୍ବା PDF ଅପଲୋଡ୍ କରନ୍ତୁ","ଉତ୍ତର ପ୍ରସ୍ତୁତ ହେଉଛି…","ମାଇକ୍ ଚାଲୁ ହେଉଛି…"],
  ml:["ഞാൻ എന്താണ് വായിക്കേണ്ടത്?","ഫോട്ടോ/PDF അപ്‌ലോഡ്","മറുപടി തയ്യാറാക്കുന്നു…","മൈക്ക് ഓണാക്കുന്നു…"],
  kn:["ನಾನು ಏನು ಓದಲಿ?","ಫೋಟೋ/PDF ಅಪ್‌ಲೋಡ್","ಉತ್ತರ ಸಿದ್ಧವಾಗುತ್ತಿದೆ…","ಮೈಕ್ ಆನ್ ಆಗುತ್ತಿದೆ…"],
  te:["నేను ఏమి చదవాలి?","ఫోటో లేదా PDF అప్‌లోడ్ చేయండి","సమాధానం సిద్ధమవుతోంది…","మైక్ ఆన్ అవుతోంది…"],
  ta:["நான் என்ன படிக்கட்டும்?","படம் அல்லது PDF பதிவேற்றவும்","பதில் தயாராகிறது…","மைக் இயக்கப்படுகிறது…"],
  mr:["मी तुमच्यासाठी काय वाचू?","फोटो किंवा PDF अपलोड करा","उत्तर तयार करत आहे…","माइक सुरू होत आहे…"],
  bn:["আমি কী পড়ে শোনাব?","ছবি বা PDF আপলোড করুন","উত্তর তৈরি হচ্ছে…","মাইক চালু হচ্ছে…"],
  gu:["હું તમારા માટે શું વાંચું?","ફોટો અથવા PDF અપલોડ કરો","જવાબ તૈયાર થઈ રહ્યો છે…","માઇક ચાલુ થઈ રહ્યું છે…"],
  pa:["ਮੈਂ ਤੁਹਾਡੇ ਲਈ ਕੀ ਪੜ੍ਹਾਂ?","ਫ਼ੋਟੋ ਜਾਂ PDF ਅੱਪਲੋਡ ਕਰੋ","ਜਵਾਬ ਤਿਆਰ ਹੋ ਰਿਹਾ ਹੈ…","ਮਾਈਕ ਚਾਲੂ ਹੋ ਰਿਹਾ ਹੈ…"],
};

function ScanArt({pack}:{pack:boolean}) {
  return <svg viewBox="0 0 114 96" width="114" height="96" fill="none" aria-hidden="true">
    <path d="M23 23v-5q0-5 5-5h7m44 0h7q5 0 5 5v5m0 50v5q0 5-5 5h-7m-44 0h-7q-5 0-5-5v-5"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity=".52"/>
    {pack ? <g transform="rotate(-16 57 48)">
      <rect x="35" y="16" width="44" height="66" rx="8" fill="#0a472d"/>
      <rect x="35" y="13" width="44" height="66" rx="8" fill="#e2f4dc" stroke="#fff" strokeWidth="2"/>
      {[0,1,2,3,4,5].map(i=><g key={i} transform={`translate(${47+20*(i%2)} ${27+19*Math.floor(i/2)})`}>
        <circle cy="1.7" r="7.6" fill="#92c2a0"/><circle r="7" fill="#fff"/>
        <path d="M-4 3l8-6" stroke="#c5dfcc" strokeWidth="1.8" strokeLinecap="round"/>
      </g>)}
    </g> : <g transform="rotate(10 57 48)" strokeLinejoin="round">
      <path d="M34 18h34l13 13v48q0 4-4 4H37q-4 0-4-4Z" fill="#e8c58e"/>
      <path d="M33 18q0-4 4-4h30l14 14v47q0 4-4 4H37q-4 0-4-4Z" fill="#fffdf7" stroke="#aa7436" strokeWidth="2"/>
      <path d="M67 15v13h13" fill="#f5d293" stroke="#aa7436" strokeWidth="2"/>
      <path d="M45 26v13m-6.5-6.5h13" stroke="#cc8734" strokeWidth="4" strokeLinecap="round"/>
      <path d="M42 48h29M42 57h29M42 66h17" stroke="#c6a273" strokeWidth="3" strokeLinecap="round"/>
    </g>}
  </svg>;
}

interface Props {
  locale:LocaleCode;
  changeLanguage:(next:LocaleCode)=>void;
  labels:Record<string,string>;
  greeting:string;
  samples:{id:string;title:string}[];
  sample:(id:string)=>void;
  open:(mode:ScanTarget)=>void;
  upload:(mode:ScanTarget)=>void;
  disabled:boolean;
  error:string|null;
}

const bars = [5,9,15,21,13,10,21,43,55,36,22,30,53,74,60,37,20,29,46,33,16,9,18,12,5];

export function Home({locale,changeLanguage,labels:t,greeting,samples,sample,open,upload,disabled,error}:Props) {
  const menu = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLDialogElement>(null);
  const [prompt,uploadLabel] = conversationLabels[locale];
  const modes = ["pack","prescription"] as const;
  const name = (mode:ScanTarget) => mode === "pack" ? t.medicineCardLabel : t.uploadPrescription;
  return <main className="oh-home" lang={locale}>
    <header>
      <span className="wordmark">OhoMed</span>
      <LanguagePill showGlobe locale={locale} onChange={changeLanguage}/>
    </header>
    <div className="oh-welcome">
      <p>{greeting}</p>
      <h1>{prompt}</h1>
      <div className="oh-signal" aria-hidden="true">{bars.map((height,i)=>
        <i key={i} style={{height:height+"%",animationDelay:(-i*0.14)+"s"}}/>)}</div>
    </div>
    <div className="oh-actions">
      <div className="home-scan-grid">{modes.map(mode=>
        <button key={mode} className={"home-mini-card home-mini-card--"+(mode==="pack"?"medicine":"prescription")}
          disabled={disabled} onClick={()=>open(mode)}>
          <ScanArt pack={mode==="pack"}/><span>{name(mode)}</span>
        </button>)}</div>
      <div className="home-secondary">
        <button className="btn-amber-link" disabled={disabled} onClick={()=>picker.current?.showModal()} aria-haspopup="dialog">
          <ImageUp size={20} aria-hidden="true"/>{uploadLabel}
        </button>
        <button className="btn-amber-link oh-sample" disabled={disabled} onClick={()=>menu.current?.showModal()} aria-haspopup="dialog">
          <CirclePlay size={20} aria-hidden="true"/>{t.trySample}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
    <p className="footer-note">{t.confirmDoseFooter}</p>
    {[menu,picker].map((ref,i)=><dialog key={i} ref={ref} aria-labelledby={"home-dialog-"+i}
      onClick={e=>{if(e.currentTarget===e.target) ref.current?.close();}}>
      <div>
        <header><h2 id={"home-dialog-"+i}>{i ? uploadLabel : t.trySample}</h2>
          <button onClick={()=>ref.current?.close()} aria-label={t.closeBtn}><X/></button></header>
        {i ? modes.map(mode=><button key={mode} onClick={()=>{ref.current?.close();upload(mode);}}>
            {mode === "pack" ? <Pill/> : <FileText/>}{name(mode)}</button>) :
          samples.map(item=><button key={item.id} onClick={()=>{ref.current?.close();sample(item.id);}}>{item.title}</button>)}
      </div>
    </dialog>)}
  </main>;
}
