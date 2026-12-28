import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Globe, X } from "lucide-react";
import { LANGUAGE_CAPABILITIES, UI_TRANSLATIONS, type LocaleCode } from "@ohomed/contracts";
import { languageText, locales, PreviewIcon, useLanguagePreview } from "./LanguagePreview";

interface LanguagePillProps {
  locale: LocaleCode;
  onChange: (locale:LocaleCode)=>void;
  onOpen?: ()=>void;
  showGlobe?: boolean;
  onDismiss?: ()=>void;
}

export function LanguagePill({locale,onChange,onOpen,onDismiss,showGlobe}:LanguagePillProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open,setOpen] = useState(false);
  const [draft,setDraft] = useState(locale);
  const preview = useLanguagePreview(open);
  const start = useRef<number | null>(null);
  const name = LANGUAGE_CAPABILITIES[locale].nativeName;
  function close(confirm = false) {
    preview.stop();
    dialog.current?.close();
    setOpen(false);
    if (confirm && draft !== locale) onChange(draft);
    else onDismiss?.();
  }
  return <>
    <button type="button" className="lang-pill" aria-haspopup="dialog" aria-expanded={open}
      aria-label={languageText[locale][0] + " · " + name} onClick={()=>{
        onOpen?.();
        setDraft(locale);
        setOpen(true);
        dialog.current?.showModal();
        const active = dialog.current?.querySelector<HTMLElement>('.lp-grid [lang="'+locale+'"]');
        active?.focus({preventScroll:true});
        active?.scrollIntoView({block:"nearest"});
      }}>
      {showGlobe && <Globe size={16} aria-hidden="true"/>}
      <span>{name}</span><ChevronDown size={15} strokeWidth={2.2}/>
    </button>
    {createPortal(<dialog ref={dialog} className="lp-dialog" aria-labelledby="lp-title"
      onCancel={e=>{e.preventDefault();close();}}
      onClick={e=>{if(e.target===e.currentTarget) close();}}>
      <div className="lp-inner" lang={draft}>
        <div className="lp-grip" onTouchStart={e=>{start.current=e.touches[0]?.clientY ?? null;}}
          onTouchCancel={()=>{start.current=null;}}
          onTouchEnd={e=>{
            const y = e.changedTouches[0]?.clientY;
            if (start.current !== null && y !== undefined && y-start.current > 54) close();
            start.current=null;
          }}>
          <h2 id="lp-title">{languageText[draft][0]}</h2>
          <button type="button" aria-label={UI_TRANSLATIONS[draft].closeBtn} onClick={()=>close()}><X size={22}/></button>
        </div>
        <div className="lp-grid">
          {locales.map(code=>{
            const active = code===draft;
            return <button key={code} type="button" lang={code} aria-pressed={active}
              onClick={()=>{setDraft(code);preview.play(code);}}>
              {active && <PreviewIcon active={preview.speaking===code}/>}
              {LANGUAGE_CAPABILITIES[code].nativeName}
              {active && <Check size={17} aria-hidden="true"/>}
            </button>;
          })}
        </div>
        <button type="button" className="btn-primary" onClick={()=>close(true)}>
          <Check size={19}/>{languageText[draft][1]}
        </button>
      </div>
    </dialog>,document.body)}
  </>;
}
