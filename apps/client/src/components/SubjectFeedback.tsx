import { useEffect, useState } from "react";
import { Camera, FileText, Pill, Square, Volume2, X } from "lucide-react";
import { missingSubject, UI_TRANSLATIONS, type LocaleCode, type ScanTarget } from "@ohomed/contracts";
import { apiClient } from "../lib/api";
import { mediaPlayer } from "../lib/media";

export function SubjectFeedback({target, detectedSubject, locale, close, retry, upload, switchTarget, unclear, autoSpeak}: {
  autoSpeak: boolean; unclear: boolean; target: ScanTarget; detectedSubject?: ScanTarget; locale: LocaleCode;
  close: () => void; retry: () => void; upload?: () => void; switchTarget?: (target: ScanTarget) => void;
}) {
  const t = UI_TRANSLATIONS[locale];
  const reason = missingSubject(target,locale,"",1,unclear,detectedSubject).uncertainty!;
  const [speaking, setSpeaking] = useState(false);
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    if (!autoSpeak && !replay) return;
    let current = true;
    queueMicrotask(() => {
      if (!current || document.hidden) return;
      setSpeaking(true);
      void apiClient.speakMissing(target,locale,unclear,detectedSubject).finally(() => { if (current) setSpeaking(false); });
    });
    return () => { current = false; mediaPlayer.stop(); };
  }, [target,locale,replay,unclear,autoSpeak,detectedSubject]);
  return <div className="sage-mesh" lang={locale}>
    <main className="scan-stage scan-retry">
      <button className="scan-close" aria-label={t.closeBtn} onClick={close}><X/></button>
      <div className="scan-subject">{(detectedSubject ?? target) === "pack" ? <Pill size={46}/> : <FileText size={46}/>}</div>
      <div role="status">
        <h1>{reason.explanation}</h1>
        {!detectedSubject && <p>{reason.nextUsefulAction}</p>}
      </div>
      <button className="scan-listen" onClick={() => speaking ? mediaPlayer.stop() : setReplay(n => n+1)}>
        {speaking ? <Square size={16} fill="currentColor"/> : <Volume2 size={20}/>}
        {speaking ? t.stopSpeaking : t.listen}
      </button>
      <div className="scan-actions">
        {detectedSubject && switchTarget && <button className="btn-primary" onClick={() => switchTarget(detectedSubject)}>
          {reason.nextUsefulAction}
        </button>}
        <button className={detectedSubject ? "scan-listen" : "btn-primary"} onClick={retry}><Camera size={20}/>
          {target === "pack" ? t.rescanMedicine : t.rescanPrescription}
        </button>
        {target === "prescription" && upload && <button className="scan-listen" onClick={upload}>
          <FileText size={20}/>{t.uploadPhoto}
        </button>}
      </div>
    </main>
  </div>;
}
