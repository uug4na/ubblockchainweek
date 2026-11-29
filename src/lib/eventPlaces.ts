"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/me";
import { lastSeen, remember } from "@/lib/lastSeen";
import { forgetSaveCounts } from "@/lib/saved";

// Where each event happens (set by crew in staff Posters). Loaded once per page visit and shared.
export type EventPlace = { mode: "in_person" | "online" | "both"; name: string | null; lat: number | null; lng: number | null; stars?: number; firstN?: number | null; saves?: number };  // stars: 0071, firstN: 0072, saves: 0107
export type EventPlaces = Record<string, EventPlace>;

let cache: Promise<EventPlaces> | null = null;
let got: EventPlaces | null = null; // the answer once it's in, so screens opened later draw with it at once
const load = () => (cache ??= api<EventPlaces>("/api/rpc/app_event_places")
  .then((p) => { got = p; remember("eventplaces", p); return p; })
  .catch((e) => { cache = null; throw e; }));

// refreshMs: read again every so often while the page is open (Agenda, so the save counts climb: 0109)
export function useEventPlaces(refreshMs?: number) {
  // this visit's answer, else the last one this phone saw (places rarely move), while the fresh one loads
  // (read after the first render, not in it: the page is pre-rendered without them, and reading this phone's
  // copy during hydration made React throw #418)
  const [places, setPlaces] = useState<EventPlaces | null>(null);
  useEffect(() => {
    let on = true;
    const known = got ?? lastSeen<EventPlaces>("eventplaces");
    if (known) setPlaces(known);
    load().then((p) => on && setPlaces(p)).catch(() => on && setPlaces({}));
    const timer = refreshMs ? setInterval(() => {
      if (document.hidden) return;
      cache = null;
      load().then((p) => { if (!on) return; forgetSaveCounts(); setPlaces(p); }).catch(() => {});
    }, refreshMs) : undefined;
    return () => { on = false; clearInterval(timer); };
  }, [refreshMs]);
  return places;
}

// Directions in the phone's map app. Google Maps everywhere; Apple Maps offered too on Apple devices.
export const googleDirections = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const appleDirections = (lat: number, lng: number, name?: string | null) =>
  `https://maps.apple.com/?daddr=${lat},${lng}${name ? `&q=${encodeURIComponent(name)}` : ""}`;
export const isApple = () => typeof navigator !== "undefined" && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);

export function metres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const x = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(x));
}
export const farText = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`);
