"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, X, Star, Trash2, ChevronDown, RotateCcw, Pencil, ExternalLink, ListChecks } from "lucide-react";
import { api } from "@/lib/me";
import { usePolling } from "@/lib/usePolling";

// Social tasks (owner, 29 Nov: replaces the social posting tool). Crew make a group of steps, each with a link and what
// to do, and set the group's stars. Attendees send a screenshot for every step (Stars page); crew approve them in
// Reviews; approving the last step pays the group's stars once. Database: 0110 (staff_task_groups, staff_task_group_save).
type Step = { id?: string; title: string; body: string; cta: string; href: string; pending?: number; approved?: number };
type Group = { id: string; title: string; note: string; platform: string; stars: number; active: boolean; createdBy: string | null; done: number; steps: Step[] };
type Res = { cap: number; groups: Group[] };
// single: one task with its own stars (owner, 29 Nov) = a group with one step; it pays as soon as that step is approved
type Draft = { id?: string; single: boolean; title: string; note: string; platform: string; stars: number; steps: Step[] };

const PLATFORMS = ["Instagram", "Facebook", "Threads", "X", "Telegram", "TikTok", "YouTube", "Other"];
const STAR_PICKS = [25, 50, 100, 200];
const blankStep = (): Step => ({ title: "", body: "", cta: "", href: "" });
const blank = (single: boolean): Draft => ({ single, title: "", note: "", platform: "Instagram", stars: single ? 25 : 50, steps: [blankStep()] });

function Editor({ draft, setDraft, cap, busy, onCancel, onSave }: {
  draft: Draft; setDraft: (d: Draft) => void; cap: number; busy: boolean; onCancel: () => void; onSave: () => void;
}) {
  const [custom, setCustom] = useState(!STAR_PICKS.includes(draft.stars));
  const step = (i: number, patch: Partial<Step>) => setDraft({ ...draft, steps: draft.steps.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const ok = draft.title.trim() && draft.stars >= 1 && draft.stars <= cap && draft.steps.length > 0
    && draft.steps.every((s) => (draft.single || s.title.trim()) && /^https:\/\/\S+$/i.test(s.href.trim()));
  const one = draft.steps[0];
  return (
    <form className="panel form tg-edit" onSubmit={(e) => { e.preventDefault(); onSave(); }}>
      <div className="panel-head"><h2>{draft.id ? "Edit" : "New"} {draft.single ? "task" : "group"}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onCancel}><X size={18} /></button></div>
      {!draft.id && (
        <div className="segmented tg-kind" role="tablist" aria-label="Kind">
          <button type="button" role="tab" aria-selected={draft.single} className={`seg ${draft.single ? "is-on" : ""}`} onClick={() => setDraft({ ...draft, single: true, steps: draft.steps.slice(0, 1) })}>Single task</button>
          <button type="button" role="tab" aria-selected={!draft.single} className={`seg ${!draft.single ? "is-on" : ""}`} onClick={() => setDraft({ ...draft, single: false })}>Group of steps</button>
        </div>
      )}
      <div className="field">
        <label htmlFor="tg-title">{draft.single ? "What to do" : "Group name"}</label>
        <input id="tg-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required maxLength={80} placeholder={draft.single ? "Ard-ыг Instagram-д дагах" : "Ard-ын Instagram даалгавар"} autoFocus={!draft.id} />
      </div>
      {draft.single && (
        <>
          <div className="field">
            <label htmlFor="tg-one-h">Link</label>
            <input id="tg-one-h" value={one.href} onChange={(e) => step(0, { href: e.target.value })} required inputMode="url" placeholder="https://www.instagram.com/…" />
          </div>
          <div className="field">
            <label htmlFor="tg-one-c">Button text <i>optional</i></label>
            <input id="tg-one-c" value={one.cta} onChange={(e) => step(0, { cta: e.target.value })} maxLength={40} placeholder="Instagram нээх" />
          </div>
        </>
      )}
      <div className="field">
        <label htmlFor="tg-note">{draft.single ? "Details" : "Note for attendees"} <i>optional</i></label>
        <input id="tg-note" value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} maxLength={300} placeholder="Алхам бүрийн дэлгэцийн зургийг илгээгээрэй." />
      </div>
      <div className="field">
        <label>Platform</label>
        <div className="rw-picks">
          {PLATFORMS.map((p) => (
            <button type="button" key={p} className={`chip-btn ${draft.platform === p ? "is-on" : ""}`} onClick={() => setDraft({ ...draft, platform: p })}>{p}</button>
          ))}
        </div>
        {draft.platform === "Instagram" && <small className="muted">Instagram groups use the account each person linked on the Stars page.</small>}
      </div>
      <div className="field">
        <label>{draft.single ? "Stars" : "Stars for finishing the group"}</label>
        <div className="rw-picks">
          {STAR_PICKS.filter((n) => n <= cap).map((n) => (
            <button type="button" key={n} className={`chip-btn ${!custom && draft.stars === n ? "is-on" : ""}`} onClick={() => { setCustom(false); setDraft({ ...draft, stars: n }); }}>+{n}</button>
          ))}
          <button type="button" className={`chip-btn ${custom ? "is-on" : ""}`} onClick={() => setCustom(true)}>Other</button>
        </div>
        {custom && <input type="number" inputMode="numeric" min={1} max={cap} value={draft.stars} onChange={(e) => setDraft({ ...draft, stars: Number(e.target.value) })} aria-label={`Stars, 1 to ${cap}`} style={{ marginTop: 8 }} />}
      </div>

      {!draft.single && <div className="tg-steps">
        {draft.steps.map((s, i) => (
          <fieldset className="tg-step" key={s.id ?? `new-${i}`}>
            <legend>Step {i + 1}{s.approved ? <small className="muted"> · {s.approved} approved</small> : null}</legend>
            {draft.steps.length > 1 && (
              <button type="button" className="icon-btn tg-step-x" aria-label={`Remove step ${i + 1}`}
                onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
            )}
            <div className="field">
              <label htmlFor={`tg-s${i}-t`}>What to do</label>
              <input id={`tg-s${i}-t`} value={s.title} onChange={(e) => step(i, { title: e.target.value })} required maxLength={80} placeholder="Дагах" />
            </div>
            <div className="field">
              <label htmlFor={`tg-s${i}-h`}>Link</label>
              <input id={`tg-s${i}-h`} value={s.href} onChange={(e) => step(i, { href: e.target.value })} required inputMode="url" placeholder="https://www.instagram.com/…" />
            </div>
            <div className="field">
              <label htmlFor={`tg-s${i}-b`}>Details <i>optional</i></label>
              <input id={`tg-s${i}-b`} value={s.body} onChange={(e) => step(i, { body: e.target.value })} maxLength={300} placeholder="@ardholdings хуудсыг дагаарай." />
            </div>
            <div className="field">
              <label htmlFor={`tg-s${i}-c`}>Button text <i>optional</i></label>
              <input id={`tg-s${i}-c`} value={s.cta} onChange={(e) => step(i, { cta: e.target.value })} maxLength={40} placeholder="Instagram нээх" />
            </div>
          </fieldset>
        ))}
        {draft.steps.length < 10 && (
          <button type="button" className="btn btn-ghost wide" onClick={() => setDraft({ ...draft, steps: [...draft.steps, blankStep()] })}><Plus size={16} /> Add a step</button>
        )}
      </div>}

      <button className="btn btn-clay btn-lg wide" type="submit" disabled={busy || !ok}>
        {busy ? "Saving…" : `${draft.id ? "Save" : "Create"} · ${draft.single ? "single task" : `${draft.steps.length} step${draft.steps.length === 1 ? "" : "s"}`} · +${draft.stars}★`}
      </button>
    </form>
  );
}

export function TaskGroupsView() {
  const { data, error, setData } = usePolling<Res>("/api/rpc/staff_task_groups", 20_000);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [closing, setClosing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const cap = data?.cap ?? 100;

  async function save(payload: Record<string, unknown>) {
    setBusy(true);
    setErr("");
    try {
      setData(await api<Res>("/api/rpc/staff_task_group_save", { payload }));
      return true;
    } catch (e) {
      setErr((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  const open = data?.groups.filter((g) => g.active) ?? [];
  const closed = data?.groups.filter((g) => !g.active) ?? [];
  const edit = (g: Group) => setDraft({ id: g.id, single: g.steps.length === 1, title: g.title, note: g.note, platform: g.platform, stars: g.stars, steps: g.steps.map((s) => ({ ...s })) });

  return (
    <>
      <div className="staff-head">
        <div>
          <span className="eyebrow">Social tasks</span>
          <h1 className="app-h1">Social tasks</h1>
          <p className="muted">Single tasks pay when approved. Groups pay when every step is approved. A screenshot per step.</p>
        </div>
        {!draft && <button className="btn btn-clay btn-lg" onClick={() => setDraft(blank(true))}><Plus size={18} /> New task</button>}
      </div>
      {(err || error) && <p className="form-error" role="alert">{err || error}</p>}

      {draft && (
        <Editor draft={draft} setDraft={setDraft} cap={cap} busy={busy} onCancel={() => { setDraft(null); setErr(""); }}
          onSave={async () => {
            // a single task's one step carries the task's name and details
            const steps = draft.single
              ? [{ id: draft.steps[0].id, title: draft.title, body: draft.note, cta: draft.steps[0].cta, href: draft.steps[0].href.trim() }]
              : draft.steps.map((s) => ({ id: s.id, title: s.title, body: s.body, cta: s.cta, href: s.href.trim() }));
            if (await save({ id: draft.id, title: draft.title, note: draft.note, platform: draft.platform, stars: draft.stars, steps })) setDraft(null);
          }} />
      )}

      {data && open.length === 0 && !draft && (
        <div className="panel empty"><ListChecks size={34} /><p>No open tasks. Make one for a partner, a post or a campaign.</p></div>
      )}

      <div className="rw-list">
        {open.map((g) => {
          const waiting = g.steps.reduce((t, s) => t + (s.pending ?? 0), 0);
          return (
            <article className="rw-card tg-card" key={g.id}>
              <div className="rw-open tg-head">
                <span className="rw-stars"><Star size={14} fill="currentColor" />{g.stars}</span>
                <span className="rw-main">
                  <b>{g.title}</b>
                  <small>{g.platform} · {g.steps.length === 1 ? "single task" : `${g.steps.length} steps`} · {g.done.toLocaleString("en-US")} finished{waiting ? ` · ${waiting} waiting` : ""}</small>
                </span>
              </div>
              {g.steps.length > 1 ? <ol className="tg-list">
                {g.steps.map((s) => (
                  <li key={s.id}>
                    <a href={s.href} target="_blank" rel="noreferrer">{s.title} <ExternalLink size={12} /></a>
                    <small className="muted">{s.approved ?? 0} approved{s.pending ? ` · ${s.pending} waiting` : ""}</small>
                  </li>
                ))}
              </ol> : <a className="tg-one" href={g.steps[0]?.href} target="_blank" rel="noreferrer">{g.steps[0]?.href} <ExternalLink size={12} /></a>}
              <div className="rw-actions">
                {closing === g.id ? (
                  <>
                    <button className="btn btn-ghost" onClick={() => setClosing(null)}>Keep open</button>
                    <button className="btn rw-end-yes" disabled={busy} onClick={async () => { if (await save({ id: g.id, active: false })) setClosing(null); }}>Close {g.steps.length === 1 ? "task" : "group"}</button>
                  </>
                ) : (
                  <>
                    <button className="btn btn-primary" onClick={() => edit(g)}><Pencil size={15} /> Edit</button>
                    {waiting > 0 && <Link className="btn btn-ghost" href="/staff/reviews">Review {waiting}</Link>}
                    <button className="btn btn-ghost rw-end" onClick={() => setClosing(g.id)} aria-label={`Close ${g.title}`}>Close</button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {closed.length > 0 && (
        <details className="rw-ended">
          <summary>Closed ({closed.length}) <ChevronDown size={16} /></summary>
          <div className="rw-ended-list">
            {closed.map((g) => (
              <div className="rw-ended-row" key={g.id}>
                <span className="rw-main"><b>{g.title}</b><small>+{g.stars}★ · {g.steps.length === 1 ? "single task" : `${g.steps.length} steps`} · {g.done.toLocaleString("en-US")} finished</small></span>
                <button className="btn btn-ghost" disabled={busy} onClick={() => save({ id: g.id, active: true })}><RotateCcw size={15} /> Reopen</button>
              </div>
            ))}
          </div>
        </details>
      )}
    </>
  );
}
