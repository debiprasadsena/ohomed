import { scanSwitch } from "./scanSwitch";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Camera, FileText, Image, MapPin, Pill, Square, Volume2, X } from "lucide-react";
import { UI_TRANSLATIONS, type LocaleCode, type ScanTarget } from "@ohomed/contracts";
import { apiClient } from "../lib/api";
import { mediaPlayer } from "../lib/media";
import type { Recovery } from "./scanRecovery";
import { demoLabel } from "./scanLabels";
import { ReviewNames } from "./ReviewNames";

export function SubjectFeedback({target, issue, locale, close, retry, upload, autoSpeak, sample, photo, reviewName}: {
  sample?:boolean; autoSpeak:boolean; issue:Recovery; target:ScanTarget; locale:LocaleCode;
  close:()=>void; retry:(target:ScanTarget)=>void; upload:()=>void; photo?:string; reviewName?:string;
}) {
  const t = UI_TRANSLATIONS[locale];
  const sheet = useRef<HTMLDialogElement>(null);
  const announced = useRef<Recovery | undefined>(undefined);
  const [speaking,setSpeaking] = useState(false);
  const [replay,setReplay] = useState(0);
  const lastReplay=useRef(0);
  useLayoutEffect(()=>{
    const dialog=sheet.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  useEffect(()=>{
    if (lastReplay.current===replay && (!autoSpeak || !issue.speak || announced.current===issue)) return;
    let active=true;
    queueMicrotask(()=>{
      if (!active || document.hidden) return;
      lastReplay.current=replay;
      announced.current=issue;
      setSpeaking(true);
      const message = issue.switchTo ? [issue.title,issue.advice].join(" ") : issue.title;
      void mediaPlayer.play(signal=>apiClient.prompt(sample ? demoLabel[locale]+". "+message : message,locale,signal))
        .catch(()=>{}).finally(()=>{if(active)setSpeaking(false);});
    });
    return ()=>{active=false; setSpeaking(false); mediaPlayer.stop();};
  },[issue,locale,replay,autoSpeak,sample]);
  const Icon = (issue.switchTo ?? target)==="pack" ? Pill : FileText;
  return <>
    {photo && !photo.startsWith("data:application/pdf") && <img className="scan-still" src={photo} alt=""/>}
    <dialog className="scan-recovery" ref={sheet} lang={locale} aria-labelledby="scan-reason" aria-describedby={issue.advice?"scan-advice":undefined}
      onCancel={e=>{e.preventDefault();close();}}>
      <div className="recovery-body">
        <div className="recovery-tools">
          <button aria-label={speaking?t.stopSpeaking:t.listen} onClick={()=>speaking?mediaPlayer.stop():setReplay(n=>n+1)}>
            {speaking?<Square size={18}/>:<Volume2 size={21}/>}
          </button>
          <Icon aria-hidden="true"/>
          <button aria-label={t.closeBtn} onClick={close}><X/></button>
        </div>
        {sample && <strong>{demoLabel[locale]}</strong>}
        <h1 id="scan-reason">{issue.title}</h1>
        {issue.advice && <p id="scan-advice">{issue.advice}</p>}
        {reviewName && <ReviewNames name={reviewName} locale={locale}/>}
        {issue.switchTo && <button className="btn-primary" onClick={()=>retry(issue.switchTo!)}>
          {scanSwitch[locale][issue.switchTo].button}</button>}
        {issue.pharmacist && <a className="btn-primary" target="_blank" rel="noreferrer"
          href="https://www.google.com/maps/search/pharmacy+near+me"><MapPin size={20}/>{t.findPharmacist}</a>}
        <button className={issue.switchTo || issue.pharmacist || issue.offerUpload ? "scan-listen" : "btn-primary"}
          onClick={()=>retry(target)}><Camera size={20}/>{target==="pack"?t.rescanMedicine:t.rescanPrescription}</button>
        {!issue.switchTo && <button className={issue.offerUpload?"btn-primary":"scan-listen"} onClick={upload}>
          <Image size={20}/>{t.uploadPhoto}</button>}
      </div>
    </dialog>
  </>;
}
