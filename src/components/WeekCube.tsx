"use client";

// App Home, during the week (owner, 30 Nov): the venue screens' partner cube small, in the corner of the week card. It scrambles,
// solves and loops (12 s). A small video, not live 3D: Home ran iPhones out of graphics memory. It plays only while on
// screen; with reduced motion, data saver or Low Power Mode the still stays. Source: UBW/2026 print/14 Screen (12 s cube).
import { useEffect, useRef } from "react";
import { withBase } from "@/lib/base";

export function WeekCube() {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true; // React leaves the attribute out, and Safari won't start an unmuted video
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    let visible = false;
    const apply = () => {
      if (visible && !still.matches && !saver && !document.hidden) {
        if (!v.getAttribute("src")) v.src = withBase("/media/week-cube.mp4");
        v.play().catch(() => {});
      } else v.pause();
    };
    // a play() the browser drops (busy while loading, or Low Power Mode until a touch) is tried again
    v.addEventListener("canplay", apply);
    document.addEventListener("touchend", apply, { passive: true });
    const io = new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; apply(); });
    io.observe(v);
    still.addEventListener("change", apply);
    document.addEventListener("visibilitychange", apply);
    return () => { io.disconnect(); v.removeEventListener("canplay", apply); document.removeEventListener("touchend", apply); still.removeEventListener("change", apply); document.removeEventListener("visibilitychange", apply); };
  }, []);
  return (
    <div className="week-cube" role="img" aria-label="UB Blockchain Week partner cube">
      <img src={withBase("/media/week-cube.webp")} alt="" draggable={false} />
      <video ref={ref} muted loop playsInline preload="none" disablePictureInPicture aria-hidden="true" tabIndex={-1}
        onPlaying={(e) => e.currentTarget.classList.add("is-on")} />
    </div>
  );
}
