import { useEffect, useRef } from "react";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";

const ITEM_HEIGHT = 56;

interface LanguageWheelPickerProps {
  value: LocaleCode;
  onChange: (locale: LocaleCode) => void;
}

export function LanguageWheelPicker({ value, onChange }: LanguageWheelPickerProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const locales = Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[];

  useEffect(() => {
    const idx = Math.max(0, locales.indexOf(value));
    if (wrapRef.current && Math.abs(wrapRef.current.scrollTop - idx * ITEM_HEIGHT) > 24) {
      wrapRef.current.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
    }
  }, [value, locales]);

  const handleScroll = () => {
    const el = wrapRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(locales.length - 1, idx));
    const next = locales[clamped];
    if (next && next !== value) {
      onChange(next);
    }
  };

  const selectByIndex = (idx: number) => {
    const next = locales[idx];
    if (!next) return;
    onChange(next);
    wrapRef.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
  };

  return (
    <div ref={wrapRef} className="wheel-wrap" onScroll={handleScroll}>
      <div className="wheel-spacer" />
      {locales.map((code, idx) => {
        const cap = LANGUAGE_CAPABILITIES[code];
        const focused = code === value;
        return (
          <button
            key={code}
            type="button"
            onClick={() => selectByIndex(idx)}
            className={`wheel-item ${focused ? "wheel-item--active" : ""}`}
            aria-pressed={focused}
          >
            {cap.nativeName}
          </button>
        );
      })}
      <div className="wheel-spacer" />
    </div>
  );
}
