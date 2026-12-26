/**
 * Staged right-to-left inspection loader:
 * - mode="pack": tablets & capsules
 * - mode="prescription": Rx slips, doctor notes, PDF pages, and stamped slips
 * Each item enters softly from the right, pops into sharp focus
 * and holds briefly inside the magnifying glass, then glides out to the left.
 */

export type MagnifierLoaderMode = "pack" | "prescription";

const PACK_ITEMS = [
  { id: "round", delay: "0s" },
  { id: "capsule-green", delay: "-1.4s" },
  { id: "oval-amber", delay: "-2.8s" },
  { id: "capsule-teal", delay: "-4.2s" },
] as const;

const RX_ITEMS = [
  { id: "rx-slip", delay: "0s" },
  { id: "rx-pdf", delay: "-1.4s" },
  { id: "rx-note", delay: "-2.8s" },
  { id: "rx-stamp", delay: "-4.2s" },
] as const;

function PackGraphic({ id }: { id: (typeof PACK_ITEMS)[number]["id"] }) {
  switch (id) {
    case "round":
      return (
        <svg className="mag-pill" viewBox="0 0 44 44" width="40" height="40">
          <circle cx="22" cy="22" r="16" fill="#ffffff" stroke="#1f6b4c" strokeWidth="2.2" />
          <line x1="12" y1="22" x2="32" y2="22" stroke="#1f6b4c" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
        </svg>
      );
    case "capsule-green":
      return (
        <svg className="mag-pill" viewBox="0 0 54 36" width="48" height="34">
          <g transform="rotate(-14 27 18)">
            <rect x="6" y="8" width="42" height="20" rx="10" fill="#ffffff" stroke="#1b6544" strokeWidth="2.2" />
            <path d="M6 18 C6 12.5 10.5 8 16 8 L27 8 L27 28 L16 28 C10.5 28 6 23.5 6 18 Z" fill="#1b6544" />
          </g>
        </svg>
      );
    case "oval-amber":
      return (
        <svg className="mag-pill" viewBox="0 0 50 36" width="44" height="32">
          <rect x="6" y="7" width="38" height="22" rx="11" fill="#fdf5e4" stroke="#8a4b12" strokeWidth="2.2" />
          <line x1="25" y1="11" x2="25" y2="25" stroke="#8a4b12" strokeWidth="1.6" strokeLinecap="round" opacity="0.4" />
        </svg>
      );
    case "capsule-teal":
      return (
        <svg className="mag-pill" viewBox="0 0 54 36" width="48" height="34">
          <g transform="rotate(12 27 18)">
            <rect x="6" y="8" width="42" height="20" rx="10" fill="#eaf4ee" stroke="#229d93" strokeWidth="2.2" />
            <path d="M27 8 L38 8 C43.5 8 48 12.5 48 18 C48 23.5 43.5 28 38 28 L27 28 Z" fill="#229d93" />
          </g>
        </svg>
      );
  }
}

function RxGraphic({ id }: { id: (typeof RX_ITEMS)[number]["id"] }) {
  switch (id) {
    case "rx-slip":
      return (
        <svg className="mag-pill" viewBox="0 0 44 50" width="38" height="44">
          <rect x="6" y="4" width="32" height="42" rx="5" fill="#ffffff" stroke="#1f6b4c" strokeWidth="2.2" />
          <text x="12" y="19" fill="#1b6544" fontSize="11" fontWeight="800" fontFamily="system-ui, sans-serif">
            Rx
          </text>
          <line x1="12" y1="26" x2="32" y2="26" stroke="#1f6b4c" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
          <line x1="12" y1="33" x2="28" y2="33" stroke="#1f6b4c" strokeWidth="2" strokeLinecap="round" opacity="0.35" />
          <line x1="12" y1="39" x2="24" y2="39" stroke="#1f6b4c" strokeWidth="2" strokeLinecap="round" opacity="0.25" />
        </svg>
      );
    case "rx-pdf":
      return (
        <svg className="mag-pill" viewBox="0 0 44 50" width="38" height="44">
          <path d="M8 4 H28 L38 14 V44 A2 2 0 0 1 36 46 H8 A2 2 0 0 1 6 44 V6 A2 2 0 0 1 8 4 Z" fill="#fdf5e4" stroke="#8a4b12" strokeWidth="2.2" />
          <path d="M28 4 V14 H38" fill="none" stroke="#8a4b12" strokeWidth="2" strokeLinejoin="round" />
          <line x1="12" y1="24" x2="31" y2="24" stroke="#8a4b12" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <line x1="12" y1="31" x2="29" y2="31" stroke="#8a4b12" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
          <line x1="12" y1="38" x2="23" y2="38" stroke="#8a4b12" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
        </svg>
      );
    case "rx-note":
      return (
        <svg className="mag-pill" viewBox="0 0 46 46" width="40" height="40">
          <g transform="rotate(-5 23 23)">
            <rect x="6" y="6" width="34" height="34" rx="5" fill="#eaf4ee" stroke="#229d93" strokeWidth="2.2" />
            <path d="M12 16 Q18 12 24 16 T34 15" fill="none" stroke="#1b6544" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 24 Q19 21 26 24 T33 23" fill="none" stroke="#1b6544" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
            <line x1="12" y1="32" x2="26" y2="32" stroke="#229d93" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          </g>
        </svg>
      );
    case "rx-stamp":
      return (
        <svg className="mag-pill" viewBox="0 0 46 46" width="40" height="40">
          <rect x="5" y="7" width="36" height="32" rx="5" fill="#ffffff" stroke="#1b6544" strokeWidth="2.2" />
          <circle cx="15" cy="17" r="4" fill="#eaf4ee" stroke="#1f6b4c" strokeWidth="1.6" />
          <line x1="23" y1="15" x2="35" y2="15" stroke="#1b6544" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          <line x1="23" y1="21" x2="32" y2="21" stroke="#1b6544" strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
          <rect x="11" y="27" width="24" height="6" rx="2" fill="#eaf4ee" stroke="#229d93" strokeWidth="1.4" />
        </svg>
      );
  }
}

function StageItems({
  mode,
  sharp,
}: {
  mode: MagnifierLoaderMode;
  sharp?: boolean;
}) {
  const items = mode === "prescription" ? RX_ITEMS : PACK_ITEMS;
  return (
    <div className={`mag-stage-items ${sharp ? "mag-stage-items--sharp" : "mag-stage-items--soft"}`} aria-hidden="true">
      {items.map((item) => (
        <div
          key={item.id}
          className="mag-pill-runner"
          style={{ animationDelay: item.delay }}
        >
          {mode === "prescription" ? (
            <RxGraphic id={item.id as (typeof RX_ITEMS)[number]["id"]} />
          ) : (
            <PackGraphic id={item.id as (typeof PACK_ITEMS)[number]["id"]} />
          )}
        </div>
      ))}
    </div>
  );
}

export function MedicineMagnifierLoader({
  mode = "pack",
}: {
  mode?: MagnifierLoaderMode;
}) {
  return (
    <div
      className="mag-loader"
      aria-label={mode === "prescription" ? "Reading prescription" : "Analyzing medicine"}
    >
      <div className="mag-stage-outer">
        <StageItems mode={mode} />
      </div>

      <div className="mag-glass-wrap" aria-hidden="true">
        <div className="mag-lens-clip">
          <div className="mag-lens-scan" />
          <div className="mag-lens-track-holder">
            <StageItems mode={mode} sharp />
          </div>
        </div>

        <svg className="mag-frame-svg" viewBox="0 0 180 180" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="magRimGrad" x1="24" y1="24" x2="136" y2="136" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#28835e" />
              <stop offset="55%" stopColor="#1b6544" />
              <stop offset="100%" stopColor="#12452f" />
            </linearGradient>
            <linearGradient id="magHandleGrad" x1="126" y1="126" x2="164" y2="164" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1b6544" />
              <stop offset="100%" stopColor="#0f3b28" />
            </linearGradient>
          </defs>

          <circle cx="80" cy="80" r="58" fill="rgba(255, 255, 255, 0.14)" />
          <path
            d="M44 54 A44 44 0 0 1 88 36"
            stroke="rgba(255, 255, 255, 0.72)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          <line x1="122" y1="122" x2="131" y2="131" stroke="#165439" strokeWidth="9" strokeLinecap="round" />
          <line x1="131" y1="131" x2="162" y2="162" stroke="url(#magHandleGrad)" strokeWidth="14" strokeLinecap="round" />
          <line x1="133" y1="130" x2="158" y2="155" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="3" strokeLinecap="round" />

          <circle cx="80" cy="80" r="59" stroke="url(#magRimGrad)" strokeWidth="6.5" />
          <circle cx="80" cy="80" r="55.5" stroke="rgba(255, 255, 255, 0.4)" strokeWidth="1.2" />
        </svg>
      </div>
    </div>
  );
}
