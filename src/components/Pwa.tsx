"use client";

import { useEffect, useState } from "react";
import { Share, SquarePlus, WifiOff, X } from "lucide-react";
import { registerServiceWorker, useInstall, useOnline } from "@/lib/pwa";
import { withBase } from "@/lib/base";

// Mounted once in the root layout.
export function PwaBoot() {
  useEffect(registerServiceWorker, []);
  useEffect(watchForNewBuild, []);
  return null;
}

// Owner, 1 Dec: after a fix shipped, phones that kept the app open (or installed) still ran the old code. When the app
// comes back to the front, or every 5 minutes while it sits open with nothing being typed, it asks which build is live
// and reloads once if it is newer than the one running.
function watchForNewBuild() {
  const mine = process.env.NEXT_PUBLIC_BUILD;
  if (process.env.NODE_ENV !== "production" || !mine || mine === "dev") return;
  let busy = false;
  const check = async (fromFront: boolean) => {
    if (busy || document.hidden) return;
    const typing = document.activeElement?.matches("input, textarea, select, [contenteditable]");
    if (!fromFront && typing) return;
    busy = true;
    try {
      const r = await fetch(withBase(`/build.json?t=${Date.now()}`), { cache: "no-store" });
      const live = r.ok ? ((await r.json()) as { id?: string }).id : null;
      const key = `ubbw.reloaded.${live}`;
      if (live && live !== mine && !sessionStorage.getItem(key)) {   // once per build, so a lagging CDN can't loop it
        sessionStorage.setItem(key, "1");
        location.reload();
      }
    } catch {} finally { busy = false; }
  };
  const onFront = () => { if (!document.hidden) check(true); };
  document.addEventListener("visibilitychange", onFront);
  window.addEventListener("pageshow", onFront);
  const every = setInterval(() => check(false), 5 * 60_000);
  return () => { document.removeEventListener("visibilitychange", onFront); window.removeEventListener("pageshow", onFront); clearInterval(every); };
}

const HIDE_DAYS = 14;

// "Add to home screen", in whatever form this browser supports.
export function InstallPrompt({ app }: { app: "attendee" | "crew" }) {
  const state = useInstall();
  const key = `ubbw.install.hidden.${app}`;
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try {
      const at = Number(localStorage.getItem(key) ?? 0);
      setHidden(Date.now() - at < HIDE_DAYS * 86_400_000);
    } catch {
      setHidden(false);
    }
  }, [key]);

  if (hidden || state.kind === "none") return null;
  const dismiss = () => {
    try { localStorage.setItem(key, String(Date.now())); } catch {}
    setHidden(true);
  };
  const what = app === "crew" ? "the crew app" : "the app";

  return (
    <aside className={`install ${app === "crew" ? "is-crew" : ""}`} aria-label="Install">
      <img src={withBase(app === "crew" ? "/icons/crew-192.png" : "/icons/app-192.png")} alt="" width={44} height={44} />
      {state.kind === "prompt" ? (
        <>
          <div>
            <b>Install {what}</b>
            <span>Works offline</span>
          </div>
          <button className="btn btn-primary install-get" onClick={state.install}>Get</button>
        </>
      ) : (
        <div>
          <b>Add {what} to your home screen</b>
          <span>
            Tap <Share size={15} aria-label="Share" className="inline-ico" /> Share in Safari, then{" "}
            <SquarePlus size={15} aria-hidden className="inline-ico" /> <b>Add to Home Screen</b>.
          </span>
        </div>
      )}
      <button className="install-x" onClick={dismiss} aria-label="Not now"><X size={16} /></button>
    </aside>
  );
}

export function OfflineBar({ children }: { children: React.ReactNode }) {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="offline-bar" role="status">
      <WifiOff size={15} /> {children}
    </div>
  );
}
