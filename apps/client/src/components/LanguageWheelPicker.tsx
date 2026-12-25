import { useEffect, useRef } from "react";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";

const ITEM_HEIGHT = 56;

interface LanguageWheelPickerProps {
  value: LocaleCode;
  onChange: (locale: LocaleCode) => void;
  variant?: "compact" | "sheet";
  onConfirm?: () => void;
}

export function LanguageWheelPicker({
  value,
  onChange,
  variant = "compact",
  onConfirm,
}: LanguageWheelPickerProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const locales = Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[];
  const activeIdx = Math.max(0, locales.indexOf(value));

  useEffect(() => {
    if (wrapRef.current && Math.abs(wrapRef.current.scrollTop - activeIdx * ITEM_HEIGHT) > 24) {
      wrapRef.current.scrollTo({ top: activeIdx * ITEM_HEIGHT, behavior: "smooth" });
    }
  }, [activeIdx]);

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
    if (next === value && onConfirm) {
      onConfirm();
      return;
    }
    onChange(next);
    wrapRef.current?.scrollTo({ top: idx * ITEM_HEIGHT, behavior: "smooth" });
  };

  const spacerClass = variant === "sheet" ? "wheel-spacer--sheet" : "wheel-spacer";

  return (
    <div
      ref={wrapRef}
      className={`wheel-wrap ${variant === "sheet" ? "wheel-wrap--sheet" : ""}`}
      onScroll={handleScroll}
    >
      <div className={spacerClass} />
      {locales.map((code, idx) => {
        const cap = LANGUAGE_CAPABILITIES[code];
        const dist = Math.abs(idx - activeIdx);
        const focused = dist === 0;
        const blurClass =
          variant === "sheet" && !focused
            ? dist === 1
              ? "wheel-item--near"
              : "wheel-item--far"
            : "";
        return (
          <button
            key={code}
            type="button"
            onClick={() => selectByIndex(idx)}
            className={`wheel-item ${focused ? "wheel-item--active" : blurClass}`}
            aria-pressed={focused}
          >
            {cap.nativeName}
          </button>
        );
      })}
      <div className={spacerClass} />
    </div>
  );
}
