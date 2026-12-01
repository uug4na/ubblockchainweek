"use client";

// App Home › Up next (owner, 1 Dec: "highlight upcoming event with star reward like happening now but different design").
// A ticket under Happening now: the soonest event that still pays stars (not invite-only, not already earned), with the
// countdown on the left and the reward on a lime stub on the right. Events that start together share the slot (max 2).
import Link from "next/link";
import { ChevronRight, Star } from "lucide-react";
import { starsFor } from "@/data/rewards";
import { sessionTime, type Session } from "@/data/schedule";

const DAY = 86_400_000;
const ubDate = (ms: number) => new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10); // Ulaanbaatar is UTC+8
const dayName = (ymd: string) => new Date(`${ymd}T12:00:00+08:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Ulaanbaatar" });

const startsIn = (s: Session, now: number) => {
  const m = Math.max(1, Math.ceil((sessionTime(s).start - now) / 60_000));
  if (m < 60) return `Starts in ${m} min`;
  if (ubDate(now) === s.day) return `Starts in ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
  if (ubDate(now + DAY) === s.day) return `Tomorrow ${s.start}`;
  return `${dayName(s.day)} ${s.start}`;
};

export function UpNextCards({ sessions, now, attended, online }: { sessions: Session[]; now: number; attended: string[]; online: (s: Session) => boolean }) {
  const paying = sessions
    .filter((s) => sessionTime(s).start > now && starsFor(s) > 0 && !attended.includes(s.id))
    .sort((a, b) => sessionTime(a).start - sessionTime(b).start);
  if (!paying.length) return null;
  const first = sessionTime(paying[0]).start;
  const next = paying.filter((s) => sessionTime(s).start === first).slice(0, 2);
  return (
    <section className="next" aria-label="Up next for stars">
      {next.map((s) => {
        const stars = starsFor(s);
        return (
          <Link key={s.id} href="/app/agenda" className="next-card">
            <span className="next-body">
              <span className="next-top">{startsIn(s, now)}</span>
              <strong>{s.title}</strong>
              <span className="next-where">{s.start}{s.end && s.end !== "23:59" && `–${s.end}`}{s.room ? ` · ${s.room}` : ""}</span>
              <span className="next-how">{online(s) ? "Social task" : "Scan the poster"} <ChevronRight size={14} /></span>
            </span>
            <span className="next-stub" aria-label={`${stars} stars`}>
              <Star size={18} fill="currentColor" />
              <b>{stars}</b>
              <small>stars</small>
            </span>
          </Link>
        );
      })}
    </section>
  );
}
