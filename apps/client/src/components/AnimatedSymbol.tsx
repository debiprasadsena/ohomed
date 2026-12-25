interface AnimatedSymbolProps {
  mode: "loading" | "header";
}

export function AnimatedSymbol({ mode }: AnimatedSymbolProps) {
  if (mode === "header") {
    return (
      <div className="symbol-header" aria-label="OhoMed symbol">
        <div className="capsule capsule--header">
          <div className="capsule__fill" />
          <div className="capsule__waves">
            <span className="capsule__bar capsule__bar--1" />
            <span className="capsule__bar capsule__bar--2" />
            <span className="capsule__bar capsule__bar--3" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="symbol-stage" aria-label="OhoMed loading">
      <div className="symbol-ripple" />
      <div className="symbol-ripple symbol-ripple--delay" />
      <div className="symbol-orb">
        <div className="capsule capsule--loading">
          <div className="capsule__fill" />
          <div className="capsule__waves">
            <span className="capsule__bar capsule__bar--1" />
            <span className="capsule__bar capsule__bar--2" />
            <span className="capsule__bar capsule__bar--3" />
          </div>
        </div>
      </div>
    </div>
  );
}
