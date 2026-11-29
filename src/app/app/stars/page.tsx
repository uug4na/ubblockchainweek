"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Clock, ExternalLink, ImagePlus, Share2, Copy, Star, Users, Heart, MessageCircle, CirclePlus } from "lucide-react";
import { AuthPanel } from "@/components/AuthPanel";
import { RewardsHead } from "@/components/RewardsHead";
import { api, setMe, useMe, type Me } from "@/lib/me";
import { DESK_STARS, REFERRAL_STARS, type SocialTask, type TaskAction } from "@/data/rewards";
import { useTaskGroups, type TaskGroup } from "@/lib/taskGroups";
import { site } from "@/data/site";
import { page } from "@/lib/base";
import { haptic } from "@/lib/haptics";
import { uploadShot } from "@/lib/shots";
import { useOpen } from "@/lib/open";
import { PageSkeleton } from "@/components/Skeleton";

const when = (ms: number) =>
  new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: site.tz });

// Online events pay through social tasks (0113); the old live-link "Watch online" tasks are gone.

// What to do on the post (0117), shown on each task as icons with words.
const ACTIONS: Record<TaskAction, { icon: typeof Heart; label: string }> = {
  like: { icon: Heart, label: "Like" },
  comment: { icon: MessageCircle, label: "Comment" },
  story: { icon: CirclePlus, label: "Story" },
};

// How social tasks work, once above the tasks (owner, 29 Nov: people couldn't tell what to do).
function TaskGuide({ story }: { story: boolean }) {
  const steps = [
    story ? "Open the post, like it, comment and share it to your story." : "Open the link and do the task.",
    story ? "Upload a screenshot of your story." : "Upload your screenshot.",
    "Write your social username and send it for review.",
    "Stars arrive once the crew check it.",
  ];
  return (
    <div className="task-guide">
      <b>How to earn</b>
      <ol>{steps.map((x, i) => <li key={x}><span>{i + 1}</span>{x}</li>)}</ol>
    </div>
  );
}

// The username comes last, with the screenshot (owner, 30 Nov; 0122): any of these socials. The last one used on this
// phone is filled in again, else the one on their profile.
const SOCIALS = ["Instagram", "Facebook", "TikTok", "X"] as const;
type Social = (typeof SOCIALS)[number];
const LAST_SOCIAL = "ubbw.task-social.";
function firstSocial(me: Me): { social: Social; name: string } {
  try {
    const x = JSON.parse(localStorage.getItem(LAST_SOCIAL + me.user.id) ?? "null");
    if (x && SOCIALS.includes(x.social) && typeof x.name === "string") return x;
  } catch {}
  const so = me.user.socials ?? {};
  const ig = me.user.igHandle || so.instagram;
  return ig ? { social: "Instagram", name: ig } : so.facebook ? { social: "Facebook", name: so.facebook } : so.x ? { social: "X", name: so.x } : { social: "Instagram", name: "" };
}

function TaskCard({ task, status, me }: { task: SocialTask; status?: "pending" | "approved" | "rejected"; me: Me }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [social, setSocial] = useState<Social>("Instagram");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(f: File | undefined) {
    if (!f) return;
    setError("");
    if (!file) { const x = firstSocial(me); setSocial(x.social); setName(x.name); }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }
  function clear() {
    setFile(null);
    setPreview("");
    setError("");
    if (picker.current) picker.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const who = name.trim();
    if (!file || !who) return;
    setBusy(true);
    setError("");
    try {
      const shot = await uploadShot(task.id, file);
      setMe(await api<Me>("/api/me/tasks", { taskId: task.id, proof: `${social}: ${social === "Facebook" || /^@|\//.test(who) ? who : `@${who}`}`, shot }));
      try { localStorage.setItem(LAST_SOCIAL + me.user.id, JSON.stringify({ social, name: who })); } catch {}
      haptic.success();
      clear();
    } catch (err) {
      setError((err as Error).message);
      haptic.error();
    } finally {
      setBusy(false);
    }
  }

  const done = status === "approved";
  const acts = task.actions ?? [];
  return (
    <article className={`task ${done ? "is-done" : ""}`}>
      <div className="task-top">
        <span className={`platform p-${task.platform.toLowerCase()}`}>{task.platform}</span>
        {task.stars > 0 && <span className="task-stars"><Star size={13} fill="currentColor" /> +{task.stars}</span>}
      </div>
      <h3>{task.title}</h3>
      {!acts.length && task.body && <p className="task-body">{task.body}</p>}
      {done ? (
        <span className="task-status ok"><Check size={15} /> Done</span>
      ) : status === "pending" ? (
        <span className="task-status wait"><Clock size={15} /> Screenshot sent · waiting for the crew</span>
      ) : (
        <>
          {status === "rejected" && !file && <span className="task-status bad">Not approved. Send a clearer screenshot.</span>}
          <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
          {file ? (
            <form className="task-proof" onSubmit={submit}>
              <div className="shot-preview">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Your screenshot" />
                <div>
                  <button type="button" className="link-btn" onClick={() => picker.current?.click()} disabled={busy}>Change</button>
                  <button type="button" className="link-btn" onClick={clear} disabled={busy}>Remove</button>
                </div>
              </div>
              <label htmlFor={`proof-${task.id}`}>Your social username</label>
              <div className="task-socials" role="group" aria-label="Social">
                {SOCIALS.map((x) => <button key={x} type="button" className={`chip-btn ${social === x ? "is-on" : ""}`} aria-pressed={social === x} disabled={busy} onClick={() => { if (x !== social) { setSocial(x); setName(""); } }}>{x}</button>)}
              </div>
              <input id={`proof-${task.id}`} value={name} onChange={(e) => setName(e.target.value)} placeholder={social === "Facebook" ? "Name or profile link" : "@username"} maxLength={150} autoCapitalize="off" autoCorrect="off" spellCheck={false} required />
              {error && <span className="form-error">{error}</span>}
              <button className="btn btn-tint wide" type="submit" disabled={busy || !name.trim()}>{busy ? "Sending…" : "Send for review"}</button>
            </form>
          ) : (
            <ol className="task-steps">
              <li>
                <span>1</span>
                <a className="btn btn-ghost" href={task.href} target="_blank" rel="noreferrer">{task.cta} <ExternalLink size={14} /></a>
              </li>
              {acts.length > 0 && (
                <li>
                  <span>2</span>
                  <div className="task-acts">
                    {acts.map((a) => { const { icon: Icon, label } = ACTIONS[a]; return <span key={a}><Icon size={18} /> {label}</span>; })}
                  </div>
                </li>
              )}
              <li>
                <span>{acts.length ? 3 : 2}</span>
                <button className="btn btn-tint" onClick={() => picker.current?.click()}><ImagePlus size={16} /> Upload screenshot</button>
              </li>
            </ol>
          )}
        </>
      )}
    </article>
  );
}

function Invite({ me }: { me: Me }) {
  const [copied, setCopied] = useState(false);
  const link = typeof window === "undefined" ? "" : `${window.location.origin}${page("/app/profile")}?ref=${me.user.id}`;
  async function share() {
    const text = `Come to ${site.name} with me: ${site.dates}, ${site.city}. Get your UB Blockchain Passport here:`;
    if (navigator.share) {
      try { await navigator.share({ title: site.name, text, url: link }); } catch {}
    } else {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }
  return (
    <section className="panel invite">
      <div className="panel-head"><h2>Bring friends</h2>{REFERRAL_STARS > 0 && <span className="task-stars"><Star size={13} fill="currentColor" /> {REFERRAL_STARS} each</span>}</div>
      <p className="muted">{REFERRAL_STARS > 0 ? <>Friend signs up and checks in: +{REFERRAL_STARS}★</> : "Friends who sign up with your link count toward the Ambassador achievement."}</p>
      <div className="invite-code">
        <code>{me.user.id}</code>
        <button className="btn btn-clay" onClick={share}>{copied ? <><Copy size={16} /> Link copied</> : <><Share2 size={16} /> Share invite</>}</button>
      </div>
      <p className="invite-count"><Users size={15} /> {me.invited} signed up with your link</p>
    </section>
  );
}

// Owner, 2026-11-13: the Stars section shows "Coming soon" for now. Flip STARS_OPEN (src/data/open.ts) to bring the full page back.

export default function StarsPage() {
  const open = useOpen();
  if (open.loading && !open.stars) return <PageSkeleton />;
  return open.stars ? <StarsLive /> : <StarsSoon />;
}

function StarsSoon() {
  return (
    <>
      <span className="eyebrow">Stars</span>
      <h1 className="app-h1">Earn stars.</h1>
      <section className="panel stars-soon">
        <span className="stars-soon-ico" aria-hidden><Star size={26} fill="currentColor" /></span>
        <h2>Coming soon</h2>
        <p className="muted">Session posters, games and social tasks open closer to the week.</p>
      </section>
    </>
  );
}

// One social task group (0110): its steps, how many are approved, and the group's stars once all are.
function GroupTasks({ g, me }: { g: TaskGroup; me: Me }) {
  const steps: SocialTask[] = g.steps.map((x) => ({
    id: x.id, title: x.title, body: x.body, stars: 0, platform: g.platform, href: x.href, cta: x.cta || "Open",
    verify: "review", proofLabel: "Your username", proofPlaceholder: "@username", actions: x.actions,
  }));
  const done = steps.filter((x) => me.tasks[x.id] === "approved").length;
  const all = done === steps.length;
  return (
    <section className={`tasks-section group-task ${all ? "is-done" : ""}`}>
      <div className="section-mini-head">
        <h2>{g.title}</h2>
        <span className="task-stars"><Star size={13} fill="currentColor" /> +{g.stars} for all {steps.length}</span>
      </div>
      {g.note && <p className="group-note">{g.note}</p>}
      <div className="group-progress" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} aria-label="Steps approved">
        <span style={{ ["--p" as string]: done / steps.length }} />
      </div>
      <p className="group-note">{all ? `All done · +${g.stars}★` : `${done} of ${steps.length} approved · a screenshot for each, the crew check`}</p>
      <div className="tasks">{steps.map((x) => <TaskCard key={x.id} task={x} status={me.tasks[x.id]} me={me} />)}</div>
    </section>
  );
}

// Single tasks (owner, 29 Nov; 0110): a "group" with one step, shown as one card with its stars, paid when approved.
function SingleTasks({ list, me }: { list: TaskGroup[]; me: Me }) {
  const total = list.reduce((n, g) => n + g.stars, 0);
  return (
    <section className="tasks-section">
      <div className="section-mini-head">
        <h2>Social tasks</h2>
        <span className="task-stars"><Star size={13} fill="currentColor" /> +{total}</span>
      </div>
      <TaskGuide story={list.every((g) => g.steps[0].actions?.length === 3)} />
      <div className="tasks">
        {list.map((g) => {
          const x = g.steps[0];
          const task: SocialTask = {
            id: x.id, title: g.title, body: x.body || g.note, stars: g.stars, platform: g.platform,
            href: x.href, cta: x.cta || "Open", verify: "review", proofLabel: "Your username", proofPlaceholder: "@username", actions: x.actions,
          };
          return <TaskCard key={g.id} task={task} status={me.tasks[x.id]} me={me} />;
        })}
      </div>
    </section>
  );
}

function StarsLive() {
  const { status, me } = useMe();
  const groups = useTaskGroups();
  if (status === "loading") return <PageSkeleton />;
  if (status === "out" || !me) return <AuthPanel title="Start earning stars" lead={`Sign up for your Passport and get ${DESK_STARS}★ straight away. Every session and social task adds up.`} />;

  const singles = groups.filter((g) => g.steps.length === 1);
  const multi = groups.filter((g) => g.steps.length > 1);

  return (
    <>
      <span className="eyebrow">Stars</span>
      <h1 className="app-h1">Earn stars.</h1>
      <RewardsHead balance={me.balance} />

      {singles.length > 0 && <SingleTasks list={singles} me={me} />}
      {multi.map((g) => <GroupTasks key={g.id} g={g} me={me} />)}

      <Invite me={me} />

      <section className="panel">
        <div className="panel-head"><h2>Recent activity</h2></div>
        {me.ledger.length === 0 ? (
          <p className="muted">Your stars show up here.</p>
        ) : (
          <div className="ledger">
            {me.ledger.slice(0, 10).map((e) => (
              <div key={e.id} className="ledger-row">
                <div><b>{e.reason}</b><span>{when(e.at)}</span></div>
                <span className={e.amount > 0 ? "plus" : "minus"}>{e.amount > 0 ? "+" : "−"}{Math.abs(e.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
