"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { featuredVideo as v } from "@/data/videos";

// A YouTube video that loads only when tapped: the thumbnail and a play button first, then the player
// (youtube-nocookie, autoplay). Used on the landing and on the app's Home. Data: src/data/videos.ts.
export function FeaturedVideo({ label }: { label: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="fv-frame">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
          title={label}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button type="button" className="fv-play" onClick={() => setOn(true)} aria-label={label}>
          <img src={`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`} alt="" loading="lazy" />
          <span className="fv-btn" aria-hidden><Play size={26} fill="currentColor" /></span>
        </button>
      )}
    </div>
  );
}
