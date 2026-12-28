import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronRight, Info, Pill, X } from "lucide-react";
import type { FeverGuide } from "@ohomed/contracts";

export function FeverMedicines({guide, onOpen}: {guide: FeverGuide; onOpen: () => void}) {
  const sheet = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const drag = useRef(0);
  const [detail, setDetail] = useState<FeverGuide["medicines"][number]>();
  const close = () => sheet.current?.close();

  useLayoutEffect(() => {
    if (sheet.current?.open) {
      sheet.current.scrollTop = 0;
      heading.current?.focus();
    }
  }, [detail]);

  return <>
    <button className="fever-chip" aria-haspopup="dialog" onClick={() => {
      onOpen();
      sheet.current?.showModal();
      heading.current?.focus();
    }}>
      <Pill/> Explore medicines <ChevronRight/>
    </button>
    <dialog ref={sheet} aria-labelledby="fever-title" onClose={() => setDetail(undefined)}
      onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="mr-sheet fever-sheet">
        <div className="mr-title" onTouchStart={e => { drag.current = e.touches[0]!.clientY; }}
          onTouchEnd={e => { if (e.changedTouches[0]!.clientY - drag.current > 50) close(); }}>
          {detail ? <button className="fever-back" onClick={() => setDetail(undefined)}>
            <ArrowLeft/> Medicines
          </button> : <h2 ref={heading} tabIndex={-1} id="fever-title">Fever medicines</h2>}
          <button aria-label="Close" onClick={close}><X/></button>
        </div>
        {detail ? <>
          <div>
            <h2 ref={heading} tabIndex={-1} id="fever-title">{detail.name}</h2>
            <p>{detail.use}</p>
          </div>
          <div className="fever-note">
            <strong><Info size={20}/> Before taking it</strong>
            <p>{detail.precaution}</p>
          </div>
          <button className="mr-ask" onClick={close}>Back to conversation</button>
        </> : <>
          <p>Choose an ingredient to learn about its uses and precautions.</p>
          <div className="fever-options">
            {guide.medicines.map(item => <button key={item.name} onClick={() => setDetail(item)}>
              <span><Pill/></span>{item.name}<ChevronRight/>
            </button>)}
          </div>
          <p>Ask a pharmacist before combining these with any medicine you already take.</p>
        </>}
      </div>
    </dialog>
  </>;
}
