interface AnimatedSymbolProps {
  mode: "loading" | "header" | "inline";
}

export function AnimatedSymbol({ mode }: AnimatedSymbolProps) {
  if (mode === "header" || mode === "inline") {
    return (
      <div
        className={mode === "inline" ? "symbol-inline" : "symbol-header"}
        aria-label="OhoMed symbol"
      >
        <svg
          className={mode === "inline" ? "svg-logo--inline" : "svg-logo--header"}
          viewBox="0 0 110 124"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={mode === "inline" ? "waveGradInline" : "waveGradHeader"}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#a8d14f" />
              <stop offset="50%" stopColor="#229d93" />
              <stop offset="100%" stopColor="#1b7b57" />
            </linearGradient>
          </defs>
          <g transform="rotate(42 55 62)">
            <rect x="25" y="10" width="60" height="104" rx="30" fill="#1b6544" />
            <path d="M33.5,58 L76.5,58 L76.5,84 A21.5,21.5 0 0,1 33.5,84 Z" fill="#ffffff" />
          </g>
          <rect
            x="26.5"
            y="70"
            width="7.2"
            height="15"
            rx="3.6"
            fill={`url(#${mode === "inline" ? "waveGradInline" : "waveGradHeader"})`}
          />
          <rect
            x="38"
            y="60.5"
            width="7.2"
            height="34"
            rx="3.6"
            fill={`url(#${mode === "inline" ? "waveGradInline" : "waveGradHeader"})`}
          />
          <rect
            x="49.5"
            y="66"
            width="7.2"
            height="23"
            rx="3.6"
            fill={`url(#${mode === "inline" ? "waveGradInline" : "waveGradHeader"})`}
          />
        </svg>
      </div>
    );
  }

  return (
    <div className="symbol-stage" aria-label="OhoMed loading">
      <svg
        className="svg-logo is-playing"
        viewBox="0 0 110 124"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="OhoMed Morphing Logo"
      >
        <defs>
          <linearGradient id="waveGradLoad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#a8d14f" />
            <stop offset="50%" stopColor="#229d93" />
            <stop offset="100%" stopColor="#1b7b57" />
          </linearGradient>

          <linearGradient id="shimmerGradLoad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <clipPath id="capsuleClipLoad">
            <rect x="25" y="10" width="60" height="104" rx="30" transform="rotate(42 55 62)" />
          </clipPath>
        </defs>

        <g className="logo-breathe-wrap">
          <g className="stage-blister">
            <rect x="22" y="20" width="66" height="84" rx="14" fill="#1b6544" />
            <circle cx="40" cy="40" r="8.2" fill="#ffffff" />
            <circle cx="70" cy="40" r="8.2" fill="#ffffff" />
            <circle cx="40" cy="62" r="8.2" fill="#ffffff" />
            <circle cx="70" cy="62" r="8.2" fill="#ffffff" />
            <circle cx="40" cy="84" r="8.2" fill="#ffffff" />
            <circle cx="70" cy="84" r="8.2" fill="#ffffff" />
          </g>

          <g className="stage-tablet">
            <circle cx="55" cy="62" r="34" fill="#1b6544" />
            <rect x="33" y="59.4" width="44" height="5.2" rx="2.6" fill="#ffffff" />
          </g>

          <g className="stage-capsule">
            <g transform="rotate(42 55 62)">
              <rect x="25" y="10" width="60" height="104" rx="30" fill="#1b6544" />
              <path d="M33.5,58 L76.5,58 L76.5,84 A21.5,21.5 0 0,1 33.5,84 Z" fill="#ffffff" />
            </g>
          </g>

          <g className="wave-stamp-group">
            <rect className="wave-bar wave-bar-1" x="26.5" y="70" width="7.2" height="15" rx="3.6" fill="url(#waveGradLoad)" />
            <rect className="wave-bar wave-bar-2" x="38" y="60.5" width="7.2" height="34" rx="3.6" fill="url(#waveGradLoad)" />
            <rect className="wave-bar wave-bar-3" x="49.5" y="66" width="7.2" height="23" rx="3.6" fill="url(#waveGradLoad)" />
          </g>

          <g clipPath="url(#capsuleClipLoad)" style={{ pointerEvents: "none" }}>
            <rect className="shimmer-sweep" x="0" y="0" width="38" height="140" fill="url(#shimmerGradLoad)" />
          </g>
        </g>
      </svg>
    </div>
  );
}
