"use client";

// Agenda: the week as one plain list, a card per day. Time, title, place. No search or tracks.
// The bookmark on each session saves it to My agenda on Home (owner, 20 Nov).
// Every event is somewhere else: the place under each title opens a map with directions.
// Finished events leave their day and sit under Past events at the end (owner, 30 Nov).
// Tapping an event opens its sheet (owner, 24 Nov): what, when, where on a map, how far, directions, Save.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, ChevronDown, Flame, MapPin, Radio, Star } from "lucide-react";
import { days } from "@/data/site";
import { farText, metres, useEventPlaces } from "@/lib/eventPlaces";
import { bestSpot, ROUGH_M, type Spot } from "@/lib/geo";
import { PlaceSheet } from "@/components/map/PlaceSheet";
import { sessions, sessionTime, type Session } from "@/data/schedule";
import { useNow, ubDate } from "@/lib/time";
import { SAVES_SHOWN_FROM, useSaveCount, useSaved } from "@/lib/saved";
import { firstNFor, starsFor } from "@/data/rewards";

export default function AgendaPage() {
  const now = useNow();
  const today = now == null ? null : ubDate(now);
  const places = useEventPlaces(60_000);  // save counts climb (0109)
  const saved = useSaved();
  const saveCount = useSaveCount();
  // The last number each count showed: a count pops only when it goes up, not when the page first fills in.
  const seen = useRef(new Map<string, number>());
  const shown = places ? Object.fromEntries(sessions.map((s) => [s.id, saveCount(s.id, places[s.id]?.saves)])) : null;
  const shownKey = shown ? JSON.stringify(shown) : "";
  useEffect(() => {
    if (shownKey) for (const [id, v] of Object.entries(JSON.parse(shownKey) as Record<string, number>)) seen.current.set(id, v);
  }, [shownKey]);
  const router = useRouter();
  const [open, setOpen] = useState<string | null>(null);   // the session whose sheet is open
  // How far each venue is from you (owner, 18 Nov). Only reads the location when it's already allowed: no prompt
  // on page load. Otherwise the first map you open asks, and its answer fills in every item.
  const [spot, setSpot] = useState<Spot | null>(null);
  useEffect(() => {
    let on = true;
    (async () => {
      const perm = await navigator.permissions?.query({ name: "geolocation" as PermissionName }).catch(() => null);
      if (perm?.state !== "granted") return;
      const s = await bestSpot().catch(() => null);
      if (on && s) setSpot(s);
    })();
    return () => { on = false; };
  }, []);

  // an event with no end time counts as 3 hours (sessionTime); one with no time yet is past once its day is
  const over = (s: Session) => now != null && (s.start ? sessionTime(s).end <= now : s.day < today!);
  const pastCount = sessions.filter(over).length;
  // null until the clock is known, so finished events don't show for a moment and then move
  const panels = (past: boolean) => now == null ? null : days.map((d) => {
        const all = sessions.filter((s) => s.day === d.date);
        // a day with nothing left on this side isn't shown
        if (all.length ? !all.some((s) => over(s) === past) : (d.date < today!) !== past) return null;
        const list = all.filter((s) => over(s) === past).sort((a, b) => (!a.start ? 1 : 0) - (!b.start ? 1 : 0) || a.start.localeCompare(b.start));
        return (
          <section className="panel agenda-panel" key={d.date}>
            <div className="panel-head">
              <h2>{d.weekday} {d.short} {d.month}</h2>
              <span className="agenda-day">{d.date === today ? "Today" : d.allDay ? "" : d.label}</span>
            </div>
            {d.allDay ? (
              <div className="mini-list">
                <div className="mini">
                  <time>All day</time>
                  <div>
                    <b>{d.label}</b>
                  </div>
                </div>
              </div>
            ) : list.length === 0 ? (
              <p className="agenda-empty">Coming soon.</p>
            ) : (
              <div className="mini-list">
                {list.map((s) => {
                  const t = sessionTime(s);
                  const live = now != null && t.start <= now && now < t.end;
                  const pl = places?.[s.id];
                  const pinned = pl && pl.mode !== "online" && pl.lat != null && pl.lng != null;
                  const where = s.room || pl?.name;
                  const on = saved.ids.includes(s.id);
                  const n = shown?.[s.id] ?? 0;
                  const was = seen.current.get(s.id);
                  const up = was !== undefined && n > was;
                  return (
                    <div className={`mini has-save ${live ? "is-live" : ""}`} key={s.id}>
                      <time>{s.start || "TBA"}</time>
                      <div>
                        <button type="button" className="mini-open" onClick={() => setOpen(s.id)} aria-haspopup="dialog"><b>{s.title}</b></button>
                        {/* what taking part pays (owner, 29 Nov): crew's amount when loaded, else the agenda's own, so nothing moves */}
                        {(() => {
                          // online events pay through a social task crew make (owner, 29 Nov; 0113). Before the places load,
                          // the TenGer panels and Inside UB Blockchain Week are the online ones, so the chip doesn't change
                          const online = pl ? pl.mode === "online" : /^(TenGer Panel|Inside UB Blockchain Week|Дефакто)/.test(s.title);
                          if (s.invite) return <span className="mini-reward is-invite"><b>Invite only</b></span>;
                          if (online) return <Link href="/app/stars" className="mini-reward is-task"><Star size={13} fill="currentColor" aria-hidden /><b>{"Social task - online event"}</b></Link>;
                          const stars = pl?.stars ?? starsFor(s);
                          const first = pl?.firstN !== undefined ? pl.firstN : firstNFor(s);
                          return stars > 0 ? (
                            <span className="mini-reward"><Star size={13} fill="currentColor" aria-hidden /><b>+{stars}</b>{first ? <em>first {first}</em> : null}</span>
                          ) : null;
                        })()}
                        {s.end && <span>{live ? "Now · " : ""}until {s.end}</span>}
                        {pl && (
                          pinned ? (
                            <button type="button" className={`mini-place ${where?.startsWith("IT Park") ? "is-full" : ""}`} onClick={() => setOpen(s.id)}>
                              <MapPin size={14} aria-hidden /> <span>{where || "See on map"}</span>
                              {spot && <em className="mini-far">· {spot.acc > ROUGH_M ? "~" : ""}{farText(metres(spot, { lat: pl.lat!, lng: pl.lng! }))} away</em>}
                              {pl.mode === "both" && <em>· also online</em>}
                            </button>
                          ) : pl.mode === "online" ? (
                            <span className="mini-place is-static"><Radio size={14} aria-hidden /> Online</span>
                          ) : !where && s.invite ? null : (   // invite-only with no place shown (Roundtable #1, owner 1 Dec)
                            <span className="mini-place is-static"><MapPin size={14} aria-hidden /> {where || "Place to be announced"}</span>
                          )
                        )}
                        {!pl && where && <span className="mini-place is-static"><MapPin size={14} aria-hidden /> {where}</span>}
                      </div>
                      <button
                        type="button"
                        className={`mini-save has-count ${on ? "is-on" : ""}`}
                        aria-pressed={on}
                        aria-label={(on ? `Remove ${s.title} from My agenda` : `Save ${s.title} to My agenda`) + (n >= SAVES_SHOWN_FROM ? ` · ${n} saved` : "")}
                        onClick={() => (saved.signedIn ? saved.toggle(s.id) : router.push("/app/profile"))}
                      >
                        <Bookmark size={20} fill={on ? "currentColor" : "none"} aria-hidden />
                        {/* the count's space is always kept (an empty slot while loading), so nothing moves when the numbers arrive;
                            key={n} replays the pop only when it went up; 100+ gets a flame */}
                        {n >= SAVES_SHOWN_FROM
                          ? <small className={`mini-save-n ${up ? "is-up" : ""}`} key={n} aria-hidden>{n >= 100 && <Flame size={12} strokeWidth={2.6} />}{n}</small>
                          : <small className="mini-save-n is-empty" aria-hidden>00</small>}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      });

  return (
    <>
      <h1 className="app-h1">Agenda.</h1>
      <p className="app-sub">Ulaanbaatar time</p>

      <div className="agenda-days">
      {panels(false)}
      </div>

      {pastCount > 0 && (
        <details className="agenda-past">
          <summary>Past events <small>{pastCount}</small><ChevronDown size={20} aria-hidden /></summary>
          <div className="agenda-days">{panels(true)}</div>
        </details>
      )}
      {(() => {
        const s = open ? sessions.find((x) => x.id === open) : null;
        if (!s) return null;
        const d = days.find((x) => x.date === s.day)!;
        const pl = places?.[s.id];
        const pinned = pl && pl.mode !== "online" && pl.lat != null && pl.lng != null;
        const where = s.room || pl?.name || "";
        const t = sessionTime(s);
        const hours = s.start ? `${s.start}${s.end ? `–${s.end}` : ""}` : "Time to be announced";
        return (
          <PlaceSheet
            key={s.id}
            title={s.title}
            place={pinned ? { lat: pl.lat!, lng: pl.lng!, name: where || null } : null}
            event={{
              kind: `${s.kind} · ${s.track}`,
              when: `${d.weekday} ${d.short} ${d.month} · ${hours}`,
              live: now != null && !!s.start && t.start <= now && now < t.end,
              lang: s.lang,
              stars: pl?.stars ?? starsFor(s),
              social: (pl ? pl.mode === "online" : /^(TenGer Panel|Inside UB Blockchain Week|Дефакто)/.test(s.title)),
              firstN: pl?.firstN !== undefined ? pl.firstN : firstNFor(s),
              about: s.about,
              topic: s.description,
              speakers: s.speakers,
              where: pl?.mode === "online" ? "Online" : where || (s.invite ? "Invite only" : "Place to be announced"),
              mode: pl?.mode ?? null,
              saved: saved.ids.includes(s.id),
              saves: saveCount(s.id, pl?.saves),
              onSave: () => (saved.signedIn ? saved.toggle(s.id) : router.push("/app/profile")),
            }}
            onClose={() => setOpen(null)}
            onSpot={setSpot}
          />
        );
      })()}
    </>
  );
}
