"use client";

import { usePolling } from "@/lib/usePolling";

// Crew → Games: seconds each person spent in each game, per day (staff_game_time, 0154). Counted while a game page is
// open and on screen in the app, from the day it went live; before that it is estimated from the play times.
export type TimeRow = { id: string; pass: string; game: string; day: string; seconds: number; est: boolean }; // est: estimated from play times
type Data = { rows: TimeRow[]; since: string | null; generatedAt: number };

export function useGameTimes() {
  const { data } = usePolling<Data>("/api/rpc/staff_game_time", 30_000);
  return data;
}

export const dur = (s: number) => {
  s = Math.round(s);
  return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
};

const EST = "plays less than 5 min apart count as one sitting, from the first play to the last plus a few seconds per play; Devee uses its run lengths";
export const sinceLabel = (d: string | null | undefined) =>
  d ? `Time before ${new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short" })} is estimated (${EST}); since then it is counted while a game is open on screen.`
    : `Time is estimated (${EST}) until the app starts counting it.`;
