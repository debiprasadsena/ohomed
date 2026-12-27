import { useLayoutEffect, useRef } from "react";
import { Check } from "lucide-react";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";
import { locales, PreviewIcon, useLanguagePreview } from "./LanguagePreview";

const height = 58;
const count = locales.length;
const rows = [...locales,...locales,...locales];

export function LanguageWheelPicker({value,onChange}:{value:LocaleCode;onChange:(locale:LocaleCode)=>void}) {
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const selected = useRef(value);
  const preview = useLanguagePreview();

  // Scale only the labels, keeping the scroll snap points and tap targets fixed.
  function blend() {
    const el = wrap.current!;
    const center = el.scrollTop / height;
    for (let i = Math.max(0,Math.floor(center)-3); i <= Math.ceil(center)+3; i++) {
      const distance = Math.min(2,Math.abs(i-center));
      const size = 0.84 + 0.44 * (1-distance/2) ** 2;
      (el.children[i] as HTMLElement | undefined)?.style.setProperty("--size",String(size));
    }
  }

  useLayoutEffect(() => {
    wrap.current!.scrollTop = (count + locales.indexOf(value)) * height;
    blend();
    return () => window.clearTimeout(timer.current);
  },[]);

  function choose(code:LocaleCode) {
    selected.current = code;
    onChange(code);
    preview.play(code);
  }

  function move(index:number) {
    window.clearTimeout(timer.current);
    choose(rows[index]!);
    wrap.current?.scrollTo({top:index*height,
      behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
  }

  function settle() {
    blend();
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const el = wrap.current;
      if (!el) return;
      const index = Math.max(0,Math.min(rows.length-1,Math.round(el.scrollTop/height)));
      const code = rows[index]!;
      // Recenter on the equivalent middle row only once scrolling has stopped.
      if (index < count || index >= 2*count) el.scrollTop = (count + index%count)*height;
      if (code !== selected.current) choose(code);
    },150);
  }

  return <div ref={wrap} className="wheel-wrap" onScroll={settle}
    style={{height:5*height,paddingBlock:2*height}}>
    {rows.map((code,i)=>{
      const active = code === value;
      const outer = i < count || i >= count*2;
      return <button key={i} type="button" lang={code} style={{height}} className="wheel-item"
        aria-pressed={active} aria-hidden={outer || undefined} tabIndex={outer || !active ? -1 : 0}
        onClick={()=>move(i)} onKeyDown={event=>{
          if (!["ArrowDown","ArrowUp","Home","End"].includes(event.key)) return;
          event.preventDefault();
          const next = event.key === "Home" ? count : event.key === "End" ? 2*count-1 :
            i + (event.key === "ArrowDown" ? 1 : -1);
          const middle = count + next%count;
          (wrap.current?.children[middle] as HTMLElement)?.focus({preventScroll:true});
          move(next);
        }}>
        {active && <PreviewIcon active={preview.speaking === code}/>}
        <span className="wheel-label">{LANGUAGE_CAPABILITIES[code].nativeName}</span>
        {active && <Check size={21} aria-hidden="true"/>}
      </button>;
    })}
  </div>;
}
