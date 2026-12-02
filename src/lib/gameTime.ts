"use client";

import { useEffect } from "react";
import { api } from "@/lib/me";

// Time spent in each game (owner, 2 Dec): while a game page is open and on screen, count the seconds and send them
// every 15 s (and when the page is hidden or left). app_game_time (0154) caps each report. Failures are ignored.
const GAME: Record<string, string> = {
  flip: "coin", shagai: "shagai", scratch: "scratch", predict: "predict", quiz: "quiz", meet: "meet", devee: "devee",
};

export function useGameTime(path: string, on: boolean) {
  const game = on ? GAME[path.split("/")[3] ?? ""] : undefined;
  useEffect(() => {
    if (!game) return;
    let since = document.visibilityState === "visible" ? Date.now() : 0;
    let held = 0; // seconds counted but not sent yet
    const take = () => {
      if (since) { const now = Date.now(); held += (now - since) / 1000; since = now; }
    };
    const send = () => {
      take();
      const s = Math.min(60, Math.floor(held));
      if (s < 1) return;
      held -= s;
      api("/api/rpc/app_game_time", { game, seconds: s }).catch(() => {});
    };
    const vis = () => {
      if (document.visibilityState === "visible") since = Date.now();
      else { send(); since = 0; }
    };
    const id = setInterval(send, 15_000);
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", vis); send(); };
  }, [game]);
}
