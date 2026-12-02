"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { finalists } from "@/data/researchFinalists";
import { rcFinal } from "@/data/researchCall";
import { withBase } from "@/lib/base";

// Landing › Top 9 research papers (owner, 2 Dec: "highlight top 8 research submission"; "more unique"; "make it hover open and its 9").
// A shelf of paper spines: each spine shows its number and the title running up the side; hover (or click / focus) one
// and it opens wide to show the whole title and the school. Nothing rotates by itself. Phones: the spines stack
// as rows and the tapped one opens. Data: src/data/researchFinalists.ts.
export function ResearchFinalists() {
  const [open, setOpen] = useState(0);
  const total = String(finalists.length).padStart(2, "0");
  return (
    <section className="t-band rf" id="research-finalists" aria-labelledby="rf-title">
      <div className="t-wrap">
        <header className="rf-head" data-reveal>
          <div>
            <p className="t-eyebrow">The Future of Money · Эрдэм шинжилгээний хурал</p>
            <h2 className="t-title t-title-sm" id="rf-title">Top {finalists.length}<span>research papers</span></h2>
            <p className="rf-powered">
              <span>Powered by</span>
              <a href="https://most.mn" target="_blank" rel="noopener noreferrer" aria-label="MOST Fintech">
                <img src={withBase("/brand/partners/svg/most-white.svg")} alt="" width={140} height={32} />
              </a>
            </p>
          </div>
          <div className="rf-meta">
            <p>Shortlisted by the review panel. The authors present at the final and defend their work before the jury.</p>
            <dl>
              <div><dt>Final</dt><dd>{rcFinal.short}</dd></div>
              <div><dt>Time</dt><dd>{rcFinal.time}</dd></div>
              <div><dt>Prize pool</dt><dd>₮3M</dd></div>
            </dl>
          </div>
        </header>

        <ol className="rf-shelf" data-reveal style={{ ["--n" as string]: finalists.length }}>
          {finalists.map((f, i) => {
            const n = String(i + 1).padStart(2, "0");
            const on = i === open;
            return (
              <li key={f.title} className={on ? "is-open" : undefined}>
                <button type="button" aria-expanded={on} onClick={() => setOpen(i)} onMouseEnter={() => setOpen(i)} onFocus={() => setOpen(i)}>
                  <span className="rf-n">{n}</span>
                  <span className="rf-spine" aria-hidden={on}>{f.title}</span>
                  <span className={`rf-page${f.title.length > 90 ? " is-long" : ""}`} aria-hidden={!on}>
                    <small>Paper {n} / {total}</small>
                    <b>{f.title}</b>
                    {f.school && <em>{f.school}</em>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <Link href="/program#future-of-money" className="fom-link rf-more">About the conference <ArrowRight size={16} /></Link>
      </div>
    </section>
  );
}
