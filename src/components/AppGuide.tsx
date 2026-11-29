"use client";

// Home › How it works (owner, 20 Nov): what the app is for, in three tabs you tap. Owner, 30 Nov: rows only sent people
// to their sections without explaining, so a row now opens its steps in place, one at a time, with a button to the
// screen. Star amounts come from the same data the app uses; the ARDCoin numbers are the owner's (0074).
import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays, ChevronDown, Dices, Gift, Handshake, MapPin, MessageCircle, QrCode, Radio, Star, UsersRound,
  type LucideIcon,
} from "lucide-react";
import { DESK_STARS, FIRST_N, starsFor } from "@/data/rewards";
import { useOpen, type Open } from "@/lib/open";

type Row = { icon: LucideIcon; tile: string; title: string; line: string; steps: string[]; href?: string; go?: string; soon?: boolean };
type Tab = { id: string; label: string; rows: Row[] };

const TALK = starsFor({ kind: "Talk", title: "", day: "" });
const AMA = starsFor({ kind: "Talk", title: "AMA ", day: "" });
const WORKSHOP = starsFor({ kind: "Workshop", title: "", day: "" });
const HACK = starsFor({ kind: "Hack", title: "", day: "" });

const tabsFor = (open: Open): Tab[] => [
  {
    id: "take-part",
    label: "Take part",
    rows: [
      {
        icon: QrCode, tile: "t-klein", title: "Your Passport", line: "One QR for merch and contacts", href: "/app/profile", go: "Open your Passport",
        steps: [
          `Sign up and you get a Passport and +${DESK_STARS}★ right away.`,
          "Show its QR at the merch desk to collect your merch.",
          "Other attendees can scan it to see your card.",
        ],
      },
      {
        icon: CalendarDays, tile: "t-fushia", title: "Pick your sessions", line: "Bookmark them in the Agenda", href: "/app/agenda", go: "Open the Agenda",
        steps: [
          "Tap a session for its time, place, language and stars.",
          "Tap the bookmark to save it to My agenda on Home.",
          "Events are in different places, so check the place before you go.",
        ],
      },
      {
        icon: Star, tile: "t-citric", title: "Scan the session poster", line: "Stars for being in the room", href: "/app/scan", go: "Open Scan",
        steps: [
          "At the event, turn on location and scan the poster.",
          "Scanning opens 30 minutes before the start and closes 30 minutes after the end.",
          `Talks and panels +${TALK}★, hackathon +${HACK}★, AMAs +${AMA}★, workshops +${WORKSHOP}★.`,
          `AMA and workshop stars go to the first ${FIRST_N} people. Sat 5 Dec events pay no stars.`,
        ],
      },
    ],
  },
  {
    id: "stars",
    label: "Stars & games",
    rows: [
      {
        icon: Star, tile: "t-citric", title: "Earn stars", line: "Sign-up, session posters and tasks", href: "/app/stars", go: "See the tasks", soon: !open.stars,
        steps: [
          `+${DESK_STARS}★ for signing up, then more for session posters you scan.`,
          "Do a social task and upload a screenshot.",
          "Write your social username and send it for review.",
          "Stars arrive once the crew check it.",
        ],
      },
      {
        icon: Handshake, tile: "t-fushia", title: "Proof of Meet", line: "Meet someone new, earn together", href: "/app/games/meet", go: "Open Proof of Meet", soon: !open.games,
        steps: [
          "Scan the Proof of Meet code of someone you meet.",
          "Once they accept, you're connected and can chat.",
          "Your first meets pay stars. Each person counts once.",
        ],
      },
      {
        icon: Dices, tile: "t-klein", title: "Play games", line: "Shagai, Coin flip, Scratch, Devee", href: "/app/games", go: "Open Games", soon: !open.games,
        steps: [
          "Shagai and Coin flip: stake stars and try your luck.",
          "Scratch card: win stars or merch.",
          "Devee: fly through the pipes to win stars.",
          "If you lose, the stars you staked are gone.",
        ],
      },
      {
        icon: Gift, tile: "t-aqua", title: "Spend them", line: "ARDCoin and merch", href: "/app/merch", go: "Open Spend", soon: !open.merch,
        steps: [
          "ARDCoin: 1,000★ for 1,000 ARDCoin. Once per person, first 100.",
          "Enter your name and the phone number in your ARD app. ARD transfer it 7 days later.",
          "Merch: one swap per person, first come, first served.",
          "After the swap, show your Passport at the merch desk to collect.",
        ],
      },
    ],
  },
  {
    id: "from-us",
    label: "From us",
    rows: [
      {
        icon: MessageCircle, tile: "t-klein", title: "Ask the UBBW Team", line: "Your own thread in Messages", href: "/app/chat/?t=team", go: "Write to the team",
        steps: [
          "Open UBBW Team at the top of Messages.",
          "Write your question and the team answer there.",
        ],
      },
      {
        icon: MapPin, tile: "t-fushia", title: "Places on the map", line: "Directions from the Agenda", href: "/app/agenda", go: "Open the Agenda",
        steps: [
          "Tap a session to open its map.",
          "Tap How far am I? for the distance from you.",
          "Open the directions in your maps app.",
          "If a place isn't announced yet, it will be added.",
        ],
      },
      {
        icon: Radio, tile: "t-aqua", title: "Online sessions", line: "Marked in the Agenda", href: "/app/agenda", go: "Open the Agenda",
        steps: [
          "TenGer Panels and Inside UB Blockchain Week are online.",
          "There is no poster to scan for these.",
          "Their stars come through social tasks in Stars.",
        ],
      },
      {
        icon: UsersRound, tile: "t-gray", title: "Ask the crew", line: "Help with the app, Passport and merch",
        steps: [
          "Find the crew at the event and ask them.",
          "If a poster doesn't scan, tell them.",
        ],
      },
    ],
  },
];

export function AppGuide() {
  const [tab, setTab] = useState(0);
  const [shown, setShown] = useState<number | null>(0); // the row whose steps are open; the first shows how rows work
  const TABS = tabsFor(useOpen());
  const t = TABS[tab];
  return (
    <section className="panel app-guide" aria-labelledby="app-guide-h">
      <div className="panel-head"><h2 id="app-guide-h">How it works</h2></div>
      <div className="side-pick guide-switch" role="tablist" aria-label="How it works">
        {TABS.map((x, i) => (
          <button key={x.id} role="tab" id={`guide-tab-${x.id}`} aria-selected={i === tab} aria-controls="guide-rows" className={i === tab ? "is-on" : ""} onClick={() => { setTab(i); setShown(0); }}>
            {x.label}
          </button>
        ))}
      </div>
      <div className="settings-group guide-rows" id="guide-rows" role="tabpanel" aria-labelledby={`guide-tab-${t.id}`}>
        {t.rows.map((r, i) => {
          const on = i === shown;
          const id = `guide-${t.id}-${i}`;
          return (
            <div key={id} className="guide-item">
              <button type="button" className={`settings-row ${on ? "is-open" : ""}`} aria-expanded={on} aria-controls={id} onClick={() => setShown(on ? null : i)}>
                <i className={`tile ${r.tile}`}><r.icon size={18} /></i>
                <span>{r.title}{r.soon && <span className="soon-tag">Soon</span>}<small>{r.line}</small></span>
                <ChevronDown size={18} aria-hidden />
              </button>
              <div id={id} className="guide-more" hidden={!on}>
                <ol>{r.steps.map((x, n) => <li key={x}><span>{n + 1}</span>{x}</li>)}</ol>
                {r.href && <Link href={r.href} className="btn btn-tint">{r.go}</Link>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
