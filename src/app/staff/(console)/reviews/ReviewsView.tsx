"use client";

import { useEffect, useState } from "react";
import { Check, X, Inbox, ExternalLink, ImageOff } from "lucide-react";
import { api } from "@/lib/me";
import { usePolling } from "@/lib/usePolling";
import { site } from "@/data/site";
import { shotUrls } from "@/lib/shots";

type Queue = {
  pending: { id: string; userId: string; name: string; taskId: string; title?: string; stars?: number; live?: boolean; proof: string; shot: string | null; at: number;
    group?: string | null; groupStars?: number | null; groupSteps?: number; platform?: string | null; href?: string | null }[];  // group: a social task group step (0110)
  reviewedToday: number;
};

const ago = (ms: number) => {
  const m = Math.round((Date.now() - ms) / 60_000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : new Date(ms).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: site.tz });
};
const isUrl = (s: string) => /^https?:\/\//i.test(s);
// A bare @handle opens that profile on the task's platform.
function proofLink(proof: string, platform?: string) {
  const m = proof.match(/^(Instagram|Facebook|TikTok|X):\s*(.+)$/);   // 0122: the social they chose
  if (m) {
    const name = m[2].trim();
    if (isUrl(name)) return name;
    const u = name.replace(/^@/, "");
    if (/^[\w.-]+\.com\//i.test(u)) return `https://${u}`;
    if (!/^[\w.-]+$/.test(u)) return m[1] === "Facebook" ? `https://www.facebook.com/search/people/?q=${encodeURIComponent(u)}` : null;
    return m[1] === "Instagram" ? `https://instagram.com/${u}` : m[1] === "Facebook" ? `https://facebook.com/${u}` : m[1] === "TikTok" ? `https://www.tiktok.com/@${u}` : `https://x.com/${u}`;
  }
  if (isUrl(proof)) return proof;
  const h = proof.replace(/^@/, "");
  if (!/^[\w.]+$/.test(h)) return null;
  return platform === "Instagram" ? `https://instagram.com/${h}` : platform === "X" ? `https://x.com/${h}` : platform === "Telegram" ? `https://t.me/${h}` : null;
}

export function ReviewsView() {
  const { data, error, reload, setData } = usePolling<Queue>("/api/staff/review", 8_000);
  const [working, setWorking] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [urls, setUrls] = useState<Record<string, string>>({});

  // signed links for screenshots we haven't fetched yet (they last 10 minutes; the queue polls every 8 s)
  const missing = (data?.pending ?? []).map((p) => p.shot).filter((s): s is string => !!s && !urls[s]);
  const missingKey = missing.join("|");
  useEffect(() => {
    if (!missingKey) return;
    let live = true;
    shotUrls(missingKey.split("|")).then((u) => live && setUrls((prev) => ({ ...prev, ...u }))).catch(() => {});
    return () => { live = false; };
  }, [missingKey]);

  async function decide(id: string, approve: boolean) {
    setWorking(id);
    setErr("");
    try {
      await api("/api/staff/review", { id, approve });
      // Drop it straight away so the next one slides up under the thumb.
      setData((d) => (d ? { ...d, pending: d.pending.filter((p) => p.id !== id), reviewedToday: d.reviewedToday + 1 } : d));
    } catch (e) {
      setErr((e as Error).message);
      reload();
    } finally {
      setWorking(null);
    }
  }

  return (
    <>
      <span className="eyebrow">Star tasks</span>
      <h1 className="app-h1">Star tasks</h1>
      <p className="app-sub">Check the screenshot. Approving pays the stars.</p>
      {(error || err) && <p className="form-error" role="alert">{err || error}</p>}

      <div className="shift" style={{ marginBottom: 16 }}>
        <div><b>{data?.pending.length ?? "–"}</b><span>waiting</span></div>
        <div><b>{data?.reviewedToday ?? "–"}</b><span>reviewed today</span></div>
      </div>

      {data && data.pending.length === 0 ? (
        <div className="panel empty"><Inbox size={36} /><p>All caught up.</p></div>
      ) : (
        <div className="review-cards">
          {data?.pending.map((p) => {
            // watch tasks are online events; group steps carry their group, platform and link (0110)
            const platform = p.live ? "Live" : p.platform ?? "Task";
            const link = p.live ? null : proofLink(p.proof, p.platform ?? undefined);
            return (
              <article className="review-card" key={p.id}>
                <div className="task-top">
                  <span className={`platform p-${platform?.toLowerCase()}`}>{platform}</span>
                  <span className="muted small">{ago(p.at)}</span>
                </div>
                <h3>{p.title ?? p.taskId}</h3>
                {p.group && <p className="muted small">{p.group} · {p.href ? <a href={p.href} target="_blank" rel="noreferrer">open the link <ExternalLink size={12} /></a> : null}{p.href ? " · " : ""}{p.groupSteps === 1 ? `+${p.groupStars}★ when approved` : `+${p.groupStars}★ when every step is approved`}</p>}
                <p><b>{p.name}</b> <code className="muted">{p.userId}</code></p>
                {p.shot && urls[p.shot] ? (
                  <a className="review-shot" href={urls[p.shot]} target="_blank" rel="noreferrer" aria-label="Open the screenshot full size">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urls[p.shot]} alt={`Screenshot from ${p.name}`} />
                  </a>
                ) : (
                  <div className="review-shot is-empty">{p.shot ? "Loading screenshot…" : <><ImageOff size={20} /> No screenshot</>}</div>
                )}
                {p.proof && (
                  <div className="proof-box">
                    <span>{p.live ? "Note" : p.group ? "Their account" : "Username"}</span>
                    {link ? <a href={link} target="_blank" rel="noreferrer">{p.proof} <ExternalLink size={13} /></a> : <b>{p.proof}</b>}
                  </div>
                )}
                <div className="decide">
                  <button className="btn btn-lg reject" disabled={working === p.id} onClick={() => decide(p.id, false)}><X size={18} /> Reject</button>
                  <button className="btn btn-lg approve" disabled={working === p.id} onClick={() => decide(p.id, true)}><Check size={18} /> {p.live ? `Approve: attended +${p.stars ?? 0}` : p.group ? (p.groupSteps === 1 ? `Approve +${p.groupStars ?? 0}` : "Approve step") : `Approve +${p.stars ?? 0}`}</button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
