import Link from "next/link";
import { ArrowRight, Ticket } from "lucide-react";
import { site, days, faqs, hackHref, applyForm } from "@/data/site";
import { partners2026, partnerTypes } from "@/data/partners";
import { withBase } from "@/lib/base";
import { Carousel, type Slide } from "@/components/Carousel";
import { QuoteCard } from "@/components/QuoteCard";
import { BlockPress } from "@/components/iso/BlockPress";
import { ValidatorRack } from "@/components/iso/ValidatorRack";
import { recap, stats2025, reel2025, reel2025b } from "@/data/recap2025";
import { Marquee } from "@/components/report/Marquee";
import { PartnerCards } from "@/components/PartnerCards";
import { ProgramAgenda } from "@/components/ProgramAgenda";
import { ScrollFx } from "@/components/ScrollFx";
import { Faq } from "@/components/Faq";
import { PowerFx } from "@/components/PowerFx";
import { ResearchFinalists } from "@/components/ResearchFinalists";
import { FeaturedVideo } from "@/components/FeaturedVideo";
import { featuredVideo } from "@/data/videos";

// Landing page, laid out like token2049.com/dubai: full-bleed hero with a stats strip, a light
// centred carousel, a bento gallery, a dark "attended by" band, a partner wall, three CTA cards.
// The hero and the dark band carry isometric figures built with the anatomy kit.

const img = (name: string) => withBase(`/brand/${name}`);

// a paragraph that fills in word by word as it scrolls up (ScrollFx)
const words = (text: string) => text.split(" ").map((w, i) => <span key={i}>{w} </span>);

// three rooms from 2025 under the "many hands" text (16:9, shown whole)
const gallery = [
  { photo: "hack/07", title: "Web3 Hackathon", alt: "The Web3 Hackathon room, 2025" },
  { photo: "research/08", title: "Research conference", alt: "Research conference prize winners, 2025" },
  { photo: "roundtable/03", title: "Policy roundtable", alt: "The stablecoin roundtable, 2025" },
];

// the four calls from the 2025 posters (Get involved section); each opens the Google Form (applyForm) unless it has its own href
const involve: { poster: string; title: string; body: string; cta: string; href?: string }[] = [
  { poster: "call-for-partnership", title: "Partnership", body: "Help shape the program with your expertise, technology, facilities, or financial support.", cta: "Discuss a partnership" },
  { poster: "call-for-speakers", title: "Speakers", body: "Lead a workshop, join a panel, or suggest a topic. Nominations are welcome.", cta: "Apply to speak" },
  { poster: "call-for-exhibition", title: "Exhibition", body: "Present your project and meet potential users, contributors, and partners.", cta: "Present your project" },
  { poster: "looking-for-volunteers", title: "Volunteers", body: "Help run the week and build new connections with the community.", cta: "Join as a volunteer" },
];

const stats = [
  { n: "6", label: "days" },
  { n: "30–5", label: "Nov–Dec" },
  { n: "Free", label: "entry" },
  { n: "Agenda", label: "out now", href: "/program" },
];

const slides: Slide[] = [
  {
    eyebrow: "Free with advance registration",
    title: "Join the ",
    accent: "community",
    body: "Builders, researchers, students, companies and policymakers meet in Ulaanbaatar for six days of learning, collaboration and discussion. Every event is free to attend with advance registration.",
    cta: { label: "Get involved", href: applyForm },
    photo: withBase(recap("hack/07")), inset: withBase(recap("research/08", true)), alt: "A full room at UB Blockchain Week 2025",
  },
  {
    eyebrow: "Web3 Game Development Hackathon",
    title: "Build a ",
    accent: "Web3 game",
    body: "Students, young developers, designers and aspiring founders form teams of 2–4 to build a playable game with Web3 and a clear business model. Teams present their games to judges, industry and the community at Demo Day.",
    cta: { label: "Join the hackathon", href: hackHref },
    photo: withBase(recap("hack/09")), inset: withBase(recap("hack/14", true)), alt: "Teams at the 2025 Web3 Hackathon",
  },
  {
    eyebrow: "All week",
    title: "Host a ",
    accent: "side event",
    body: "Breakfasts, meetups, roundtables and evenings across the city: if it brings people together, it belongs in the week. Submit yours in the attendee app and we'll add it to the calendar.",
    cta: { label: "Submit an event", href: "/app/events" },
    photo: withBase(recap("roundtable/08")), inset: withBase(recap("roundtable/07", true)), alt: "A roundtable during UB Blockchain Week 2025",
  },
];

export default function Home() {
  return (
    <>
      {/* ── Hero ── */}
      <section className="t-hero">
        <div className="t-wrap t-hero-grid">
          <div className="t-hero-copy">
            <Link href="/app" className="t-pill"><Ticket size={15} /> Free to attend · register on the web app</Link>
            <h1 className="t-display"><span>The blockchain</span><span>week of</span><span>Mongolia</span></h1>
            <p className="t-hero-meta">{site.dates} • {site.city}</p>
            <div className="t-hero-actions">
              <Link href="/app" className="t-btn t-btn-white">Attendee web app</Link>
              <Link href="/program" className="t-btn t-btn-line">See the program</Link>
            </div>
            <p className="t-powered">
              <span>Powered by</span>
              <span className="t-powered-row">
              <a href="https://globalmpc.tech" target="_blank" rel="noopener noreferrer" className="t-powered-mpc">
                <img src={img("partners/icons/globalmpc.svg")} alt="" width={22} height={22} />
                Global MPC
              </a>
              <a href="https://tether.to" target="_blank" rel="noopener noreferrer" className="t-powered-mpc t-powered-tether">
                <img src={img("partners/svg/tether.svg")} alt="" width={27} height={22} />
                Tether
              </a>
              <a href="https://ardcoin.com" target="_blank" rel="noopener noreferrer" className="t-powered-mpc t-powered-ard" aria-label="Ardcoin">
                <img src={img("partners/ardcoin-white.png")} alt="" width={97} height={20} />
              </a>
              </span>
            </p>
          </div>
          <div className="t-hero-art">
            <BlockPress />
          </div>
        </div>
        <div className="t-wrap">
          <ul className="t-stats" aria-label="The week in numbers">
            {stats.map((s: { n: string; label: string; href?: string }) => (
              <li key={s.label}>{s.href ? <Link href={s.href} className="t-stat-link"><b>{s.n}</b><span>{s.label}</span></Link> : <><b>{s.n}</b><span>{s.label}</span></>}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Carousel ── */}
      <section className="t-band band-light t-dotted has-minis">
        <div className="t-wrap">
          <div data-reveal><Carousel slides={slides} /></div>
          {/* Featured video: the Bank of Mongolia Governor's De Facto interview (owner, 4 Dec; src/data/videos.ts).
              Inside the carousel band, not a band of its own (owner: its own band was too much white space). */}
          <div className="fv-grid" id="interview" data-reveal>
            <FeaturedVideo label={`Play: ${featuredVideo.en.title}`} />
            <div className="fv-copy">
              <p className="t-eyebrow">{featuredVideo.en.eyebrow}</p>
              <h2 className="t-title t-title-sm">{featuredVideo.en.title}</h2>
              <p>{featuredVideo.en.body}</p>
              <a href={`https://youtu.be/${featuredVideo.id}`} target="_blank" rel="noopener noreferrer" className="fom-link">Watch on YouTube <ArrowRight size={16} /></a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Gallery: text, a speaker, a quote; three 2025 rooms below ── */}
      <section className="t-band band-light t-band-tight has-minis">
        <div className="t-wrap">
          {/* every picture at its own shape — nothing is cropped (posters and photos carry text) */}
          <div className="t-gal">
            <div className="t-gal-text" data-reveal>
              <h2 className="t-title t-title-sm"><span>What is</span>UBBW 2026?</h2>
              <p data-words>
                {words("UB Blockchain Week is Mongolia's blockchain and crypto community gathering, initiated by TenGer TV for builders, developers, researchers, students, companies and policymakers. Over six days in Ulaanbaatar, it brings the ecosystem together through a Web3 hackathon, developer workshops, project AMAs, industry panels, an academic conference and a policy roundtable.")}
              </p>
            </div>
            <figure className="t-gal-portrait" data-reveal>
              <img src={img("2026/hackathon-rwm-poster.webp")} alt="Real World Mining Hackathon poster: блокчэйнд суурилсан уул уурхайн шийдэл. Шагналын сан: I байр ₮3,000,000, II байр ₮2,000,000. Hosted by TenGer TV, powered by Global MPC." loading="lazy" />
              <figcaption><small>2026</small><b>Real World Mining Hackathon</b><span>₮5,000,000 prize pool</span></figcaption>
            </figure>
            <QuoteCard
              by="UB Blockchain Week 2026"
              lines={[
                "Academic research, product development, business experience and policy discussions in one shared conversation.",
                "Exploring blockchain for the first time, or already working in the industry? Come to learn, contribute and meet potential collaborators.",
              ]}
            />
            <div className="t-gal-row" data-reveal="group">
              {gallery.map((g) => (
                <Link key={g.photo} href="/reports/2025" className="t-gal-photo">
                  <img src={withBase(recap(g.photo))} alt={g.alt} loading="lazy" />
                  <span><b>{g.title}</b>2025</span>
                  <ArrowRight className="t-gal-go" size={18} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Attended by builders ── */}
      <section className="t-band t-dark has-minis">
        <div className="t-wrap t-net">
          <div className="t-net-copy" data-reveal>
            <p className="t-eyebrow">Built for builders</p>
            <h2 className="t-title">Six days<span>one city</span></h2>
            <p className="t-net-lede">Explore emerging projects, meet the people building them, develop new ideas, and take part in conversations about the future of blockchain and crypto in Mongolia.</p>
            <dl className="t-net-stats">
              <div><dt>30 November – 5 December 2026</dt><dd>6 days</dd></div>
              <div><dt>Free with advance registration</dt><dd>Free entry</dd></div>
              <div><dt>Venues and speakers to be announced</dt><dd>36 sessions</dd></div>
            </dl>
            <Link href="/app" className="t-btn t-btn-fill">Get your pass</Link>
          </div>
          <div className="t-net-art" data-reveal>
            <ValidatorRack />
          </div>
          <ol className="t-week" data-reveal="group">
            {days.map((d) => (
              <li key={d.date}>
                <Link href={`/program#${d.date}`}>
                  <span className="t-week-day">{d.weekday} {d.short} {d.month}</span>
                  <b>{d.label}</b>
                  <small>{d.blurb}</small>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── The full agenda, every session with its description (same component and data as /program) ── */}
      <ProgramAgenda id="agenda" eyebrow={site.dates} title="The program" tabbed />

      {/* ── Top 9 research papers, shortlisted for the Future of Money final (src/data/researchFinalists.ts) ── */}
      <ResearchFinalists />

      {/* ── Partners 2026: centred title + line, one grid of partner cards (host first, tagged), one button ── */}
      <section className="t-band t-partners" id="partners">
        <div className="t-wrap">
          <div className="t-partners-head" data-reveal>
            <p className="t-eyebrow">Partners 2026</p>
            <h2 className="t-title t-title-sm">Our partners</h2>
            <p>The people making the week possible. Announced as they sign.</p>
          </div>
          <div data-reveal><PartnerCards types={["partner", "supporter"].map((id) => partnerTypes.find((t) => t.id === id)!)} partners={partners2026} /></div>
          <div className="t-partners-cta">
            <Link href="/get-involved#partner" className="t-btn t-btn-fill">Become a partner</Link>
          </div>
        </div>
      </section>

      {/* ── 2025 report teaser, asymmetrical grid: copy (wide, top-left), the feature column of photos
             drifting up (tall, right), a column drifting down (tall, left), the figures (middle) and a
             photo row drifting right to left (wide, bottom). The photos carry the section. ── */}
      <section className="t-band band-light r-teaser-band" id="2025">
        <div className="t-wrap r-asym">
          <div className="r-asym-copy" data-reveal>
            <p className="t-eyebrow">2025 report</p>
            <h2 className="t-title">Relive<span>UBBW 2025</span></h2>
            <p>A hackathon, a research conference, a policy roundtable and a campus tour.</p>
            <Link href="/reports/2025" className="t-btn t-btn-fill">Read the report <ArrowRight size={16} /></Link>
          </div>
          <Link href="/reports/2025" className="r-asym-cell r-asym-feature" aria-label="Read the 2025 report">
            <Marquee axis="y" speed={22} className="r-asym-col">
              {reel2025.slice(0, 6).map((p) => <img key={p} src={withBase(recap(p))} alt="" loading="lazy" />)}
            </Marquee>
          </Link>
          <Link href="/reports/2025" className="r-asym-cell r-asym-left" aria-label="Read the 2025 report">
            <Marquee axis="y" speed={-18} className="r-asym-col">
              {reel2025b.slice(0, 6).map((p) => <img key={p} src={withBase(recap(p, true))} alt="" loading="lazy" />)}
            </Marquee>
          </Link>
          <dl className="r-asym-stats">
            {stats2025.slice(0, 4).map((s) => <div key={s.label}><dd>{s.n}</dd><dt>{s.label.replace("hackathon ", "")}</dt></div>)}
          </dl>
          <Link href="/reports/2025" className="r-asym-cell r-asym-bottom" aria-label="Read the 2025 report">
            <Marquee speed={30} className="r-reel">
              {[...reel2025.slice(6), ...reel2025b.slice(6)].map((p) => <img key={p} src={withBase(recap(p, true))} alt="" loading="lazy" />)}
            </Marquee>
          </Link>
        </div>
      </section>

      {/* ── Get involved: the four 2025 calls, each poster whole on a card with one line and its button ── */}
      <section className="t-band t-dark r-involve" id="get-involved">
        <div className="t-wrap">
          <div className="r-involve-head" data-reveal>
            <div>
              <p className="t-eyebrow">Join us on 30 November – 5 December 2026</p>
              <h2 className="t-title">Get involved</h2>
              <p className="r-involve-mn">Технологийг дэмжигч та бүхнийг хамтран ажиллахыг урьж байна</p>
            </div>
          </div>
          <ul className="r-involve-cards" data-reveal="group">
            {involve.map((c, i) => (
              <li key={c.title}>
                <a href={c.href ?? applyForm} target="_blank" rel="noopener noreferrer" className="r-involve-card">
                  <span className="r-involve-poster"><img src={img(`2025/${c.poster}.jpg`)} alt={`${c.title} poster, 2025`} loading="lazy" /></span>
                  <span className="r-involve-body">
                    <small>{String(i + 1).padStart(2, "0")}</small>
                    <b>{c.title}</b>
                    <span>{c.body}</span>
                    <em className={i === 0 ? "is-fill" : undefined}>{c.cta} <ArrowRight size={16} /></em>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="t-band band-light t-band-tight has-minis" id="faq">
        <div className="t-wrap t-faq-wrap">
          <h2 className="t-title t-title-sm" data-reveal><span>Good questions</span>Answered.</h2>
          <Faq items={faqs} />
        </div>
      </section>

      <ScrollFx />
      <PowerFx />
    </>
  );
}
