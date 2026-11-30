"use client";

// App Home › Happening now (owner, 30 Nov: under the partners, noticeable, unique). One lime card per live event. The card
// itself is the clock: aqua fills it from the left as the event runs, with a halftone edge. The whole card opens the way to earn.
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { Check, ChevronRight, ScanLine, Star } from "lucide-react";
import { starsFor } from "@/data/rewards";
import { sessionTime, type Session } from "@/data/schedule";
import { IsoArt } from "@/components/iso/IsoArt";
import tvArt from "@/components/iso/figures/minis/tv";
import micArt from "@/components/iso/figures/minis/mic";

const left = (ms: number) => {
  const m = Math.max(1, Math.ceil(ms / 60_000));
  const h = Math.floor(m / 60);
  return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ""} left` : `${m} min left`;
};

export function NowCards({ live, now, attended, online }: { live: Session[]; now: number; attended: string[]; online: (s: Session) => boolean }) {
  // the fill grows in once when the card appears
  const [on, setOn] = useState(false);
  useEffect(() => { const f = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(f); }, []);
  if (!live.length) return null;
  return (
    <section className="now" aria-label="Happening now">
      {live.map((s) => {
        const t = sessionTime(s);
        const ends = !!s.end && s.end !== "23:59"; // an open end is never shown
        const part = !ends ? 0 : Math.min(1, (now - t.start) / (t.end - t.start));
        const stars = starsFor(s);
        const done = attended.includes(s.id);
        const web = online(s);
        const href = done || !stars ? "/app/agenda" : web ? "/app/stars" : "/app/scan";
        return (
          <Link key={s.id} href={href} className="now-card" style={{ "--p": on ? part : 0 } as CSSProperties}>
            <span className="now-fill" aria-hidden />
            <IsoArt mini={web || s.room === "TenGer TV" ? tvArt : micArt} width={128} className="now-art" />
            <span className="now-top"><b>Happening now</b>{ends && <em>{left(t.end - now)}</em>}</span>
            <strong>{s.title}</strong>
            <span className="now-where">{s.start}{ends && `–${s.end}`}{s.room ? ` · ${s.room}` : ""}</span>
            <span className="now-go">
              {done ? <><Check size={16} /> Checked in</>
                : !stars ? <>Agenda <ChevronRight size={16} /></>
                : web ? <><Star size={16} fill="currentColor" /> Social task · {stars} stars</>
                : <><ScanLine size={16} /> Scan the poster · {stars} stars</>}
            </span>
          </Link>
        );
      })}
    </section>
  );
}
