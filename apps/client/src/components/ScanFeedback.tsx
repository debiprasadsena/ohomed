import { ReviewNames } from "./ReviewNames";
import { useLayoutEffect, useRef } from "react";
import { Camera, Check, CircleAlert, Image, MapPin, Square, Volume2, X } from "lucide-react";
import { noMoreViews, stripText, guidance, UI_TRANSLATIONS, type LocaleCode, type ScanStateResponse } from "@ohomed/contracts";
import { MedicineMagnifierLoader } from "./MedicineMagnifierLoader";
import { scanLabels } from "./scanLabels";
import "./ScanFeedback.css";

export function ScanIndicator({mode,locale,success=false}: {
  mode:"pack"|"prescription"; locale:LocaleCode; success?:boolean;
}) {
  const labels=scanLabels[locale];
  return <div className="camera-processing" role="status">
    <div className="camera-brand" aria-hidden="true">
      {success ? <Check className="camera-success" size={88}/> : <MedicineMagnifierLoader mode={mode}/>}
    </div>
    {!success && <strong id="scan-status">{mode==="pack" ? labels.checking : labels.reading}</strong>}
  </div>;
}

export function ScanProgress({locale, mode, photo, close}: {
  locale: LocaleCode; mode: "pack" | "prescription"; photo: string; close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const t = UI_TRANSLATIONS[locale];
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return <dialog className="scan-progress" ref={dialog} onCancel={close} lang={locale} aria-labelledby="scan-status">
    {photo && !photo.startsWith("data:application/pdf") && <img className="scan-still" src={photo} alt=""/>}
    <ScanIndicator locale={locale} mode={mode}/>
    <button aria-label={t.closeBtn} className="scan-close" onClick={close}><X/></button>
  </dialog>;
}

export function ScanRetry({locale, scan, photo, close, camera, upload, finish, listen, speaking, audioError, error}: {
  locale: LocaleCode; scan: ScanStateResponse; photo: string; close: () => void;
  camera: () => void; finish: () => void; upload: () => void; listen: () => void; speaking: boolean;
  audioError: boolean; error: string | null;
}) {
  const labels = scanLabels[locale];
  const t = UI_TRANSLATIONS[locale];
  const reason = scan.uncertainty;
  const prompt = scan.question?.prompt ?? guidance[locale].closer;
  return <div className="sage-mesh" lang={locale}>
    <main className="scan-stage scan-retry">
      <button aria-label={t.closeBtn} className="scan-close" onClick={close}><X/></button>
      <div className="scan-review">
        <img src={photo} alt=""/>
        <span>{reason ? <CircleAlert/> : <Check/>}</span>
      </div>
      <div role="status">
        <h1>{reason ? reason.heading ?? (reason.stripIssue ? reason.explanation : t.cannotConfirm) : scan.question?.printed ? "“" + scan.question.printed + "”" : labels.more}</h1>
        {scan.question?.printed && <p>{stripText[locale].partial}</p>}
        {(!reason?.stripIssue || reason.heading) && <p>{reason?.explanation ?? prompt}</p>}
        {reason && <p className="scan-advice">{reason.nextUsefulAction}</p>}
      </div>
      <button className="scan-listen" onClick={listen}>
        {speaking ? <Square size={16} fill="currentColor"/> : <Volume2 size={20}/>}{speaking ? t.stopSpeaking : t.listen}
      </button>
      {(error || audioError) && <p role="alert">{error ?? guidance[locale].unavailable}</p>}
      {reason?.reasonCode === "missing_source" && reason.labelName &&
        <ReviewNames name={reason.labelName} locale={locale}/>}
      {scan.question?.allowCantTell && <button className="scan-listen" onClick={finish}>{noMoreViews[locale]}</button>}
      <div className="scan-actions">
        {reason?.offerPharmacistHelp ?
          <a className="btn-primary" target="_blank" rel="noreferrer"
            href="https://www.google.com/maps/search/pharmacy+near+me"><MapPin size={21}/>{t.findPharmacist}</a> :
          <button className="btn-primary" onClick={upload}><Image size={20}/>{t.uploadPhoto}</button>}
        <button className="scan-listen" onClick={camera}><Camera size={20}/>{t.rescanMedicine}</button>
      </div>
    </main>
  </div>;
}
