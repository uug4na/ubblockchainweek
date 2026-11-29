"use client";

// Sessions you bookmarked in the Agenda (owner, 20 Nov): Home shows them as "My agenda". Kept on this phone,
// one list per signed-in person; Agenda and Home share one store, so a tap shows up everywhere at once.
// Saves are also kept in the database (0107, owner 29 Nov: "show how many people saved to make more hype"):
// the first open on a phone sends what it already had, every tap sends the change, and the Agenda shows the totals.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { api, useMe } from "@/lib/me";

const listeners = new Set<() => void>();
const lists = new Map<string, string[]>();
const KEY = (uid: string) => `ubbw.saved.${uid}`;
const EMPTY: string[] = [];
const synced = new Set<string>();          // people whose list was sent this visit
const counts = new Map<string, number>();  // fresh totals from the last tap on that session
let version = 0;                           // bumps when counts change, so the numbers redraw

function read(uid: string): string[] {
  if (!lists.has(uid)) {
    let v: unknown = [];
    try { v = JSON.parse(localStorage.getItem(KEY(uid)) || "[]"); } catch {}
    lists.set(uid, Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  }
  return lists.get(uid)!;
}

function write(uid: string, next: string[]) {
  lists.set(uid, next);
  try { localStorage.setItem(KEY(uid), JSON.stringify(next)); } catch {}
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function useSaved() {
  const { me } = useMe();
  const uid = me?.user.id ?? null;
  const ids = useSyncExternalStore(subscribe, () => (uid ? read(uid) : EMPTY), () => EMPTY);
  useEffect(() => {
    if (!uid || synced.has(uid)) return;
    synced.add(uid);
    api<{ ids: string[] }>("/api/rpc/app_saves_sync", { ids: read(uid) })
      .then((r) => { if (Array.isArray(r.ids)) write(uid, [...new Set([...read(uid), ...r.ids])]); })
      .catch(() => synced.delete(uid));
  }, [uid]);
  const toggle = useCallback((id: string) => {
    if (!uid) return;
    const cur = read(uid);
    const on = !cur.includes(id);
    write(uid, on ? [...cur, id] : cur.filter((x) => x !== id));
    api<{ count: number }>("/api/rpc/app_save", { session: id, saved: on })
      .then((r) => { if (typeof r.count === "number") { counts.set(id, r.count); version++; listeners.forEach((l) => l()); } })
      .catch(() => {});
  }, [uid]);
  return { ids, toggle, signedIn: !!uid };
}

// The Agenda re-read the totals (they grow over time, 0109): drop the per-tap numbers so the fresh ones show.
export function forgetSaveCounts() {
  if (!counts.size) return;
  counts.clear(); version++; listeners.forEach((l) => l());
}

// How many people saved a session: the fresh total after your tap, else the one the Agenda loaded.
export const SAVES_SHOWN_FROM = 3;  // fewer than this reads as empty, so the number stays hidden
export function useSaveCount() {
  useSyncExternalStore(subscribe, () => version, () => 0);
  return useCallback((id: string, loaded: number | undefined) => counts.get(id) ?? loaded ?? 0, []);
}
