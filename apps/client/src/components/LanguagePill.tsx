import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";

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

      {open ? (
        <div className="sheet-backdrop" onClick={() => setOpen(false)}>
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-title">{title}</div>
            {(Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[]).map((code) => {
              const cap = LANGUAGE_CAPABILITIES[code];
              const selected = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  className={`sheet-option ${selected ? "sheet-option--active" : ""}`}
                  onClick={() => {
                    onChange(code);
                    setOpen(false);
                  }}
                >
                  <span>{cap.nativeName}</span>
                  <span className="sheet-meta">
                    {cap.services.playback ? "Voice + Text" : "Text only"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </>
  );
}
