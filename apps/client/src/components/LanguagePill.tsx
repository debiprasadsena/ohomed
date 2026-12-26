import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";
import { LanguageWheelPicker } from "./LanguageWheelPicker";

interface LanguagePillProps {
  locale: LocaleCode;
  onChange: (locale: LocaleCode) => void;
  title?: string;
}

export function LanguagePill({ locale, onChange, title = "Choose language" }: LanguagePillProps) {
  const [open, setOpen] = useState(false);
  const current = LANGUAGE_CAPABILITIES[locale];

  return (
    <>
      <button
        type="button"
        className="lang-pill"
        onClick={() => setOpen(true)}
        aria-label={`Language: ${current.englishName}`}
      >
        <span>{current.nativeName}</span>
        <ChevronDown size={15} strokeWidth={2.2} />
      </button>

      {open
        ? createPortal(
            <div className="sheet-backdrop" onClick={() => setOpen(false)}>
              <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
                <div className="sheet-handle" />
                <div className="sheet-title" style={{ textAlign: "center" }}>{title}</div>
                <LanguageWheelPicker
                  value={locale}
                  onChange={onChange}
                  variant="sheet"
                  onConfirm={() => setOpen(false)}
                />
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setOpen(false)}
                >
                  <Check size={18} strokeWidth={2.4} />
                  <span>{current.nativeName} · {current.englishName}</span>
                </button>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
