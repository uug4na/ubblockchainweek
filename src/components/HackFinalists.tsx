"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { hackFinalists } from "@/data/hackathon";

// /hackathon › Финалд шалгарсан 8 баг: the 8 teams as 8 linked blocks (owner picked "Block chain", 2 Dec). Click a
// block and the spotlight below shows that team. A→Z and unnumbered: the order is not a ranking (owner, 2 Dec). Plain code-point
// order (Latin, then Cyrillic): localeCompare differs between Node and the browser (hydration mismatch).
const rows = [...hackFinalists].sort((a, b) => (a.project < b.project ? -1 : a.project > b.project ? 1 : 0));

export function HackFinalists() {
  const [at, setAt] = useState(0);
  const f = rows[at];
  const step = (d: number) => setAt((at + d + rows.length) % rows.length);
  return (
    <div className="hf">
      <ul className="hf-chain">
        {rows.map((r, i) => (
          <li key={r.project}>
            <button type="button" className={i === at ? "is-on" : undefined} aria-pressed={i === at} onClick={() => setAt(i)}>
              <span className="hf-no">{r.dir}</span>
              <b>{r.project}</b>
              <small>{r.team}</small>
            </button>
          </li>
        ))}
      </ul>

      <section className="hf-spot" aria-live="polite">
        <div className="hf-spot-in" key={at}>
          <p className="hf-meta"><i />Финалист · 12/03</p>
          <h3>{f.project}</h3>
          <p className="hf-who"><b>{f.team}</b><span>{f.dir}</span></p>
          <p className="hf-text">{f.text}</p>
        </div>
        <div className="hf-nav">
          <button type="button" onClick={() => step(-1)} aria-label="Өмнөх баг"><ArrowLeft size={20} /></button>
          <button type="button" onClick={() => step(1)} aria-label="Дараагийн баг"><ArrowRight size={20} /></button>
        </div>
      </section>
    </div>
  );
}
