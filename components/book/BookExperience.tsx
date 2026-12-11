"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { projects as allProjectsData } from "@/data/projects";
import { profile, techStack } from "@/data/profile";
import { experience } from "@/data/experience";
import { education, certifications } from "@/data/education";
import { uiuxProjects, graphicDesignItems } from "@/data/uiux";
import { useMediaModal } from "@/lib/MediaModalContext";

// Projects with a live site come first (stable sort keeps the original order inside each group).
const projects = [...allProjectsData].sort((a, b) => Number(!!b.liveDemo) - Number(!!a.liveDemo));

/* ------------------------------------------------------------------ *
 * The Living Book.
 *   1. A dark room, a shelf of software books and a lamp. The books
 *      line up one by one, the light passes over them, and finally her
 *      own book arrives and the lamp lights it.
 *   2. Click / scroll / → : the cover swings open, the book centres as
 *      an open spread, blank pages riffle past, and it settles on page 1.
 *   3. Every turn after that is a real leaf rotating around the spine.
 * All words come from the existing portfolio data files.
 * Sizes inside pages use container units (cqw) so a page looks the same
 * at any book size. On phones the book shows one page at a time.
 * ------------------------------------------------------------------ */

type CSSVars = React.CSSProperties & { [key: `--${string}`]: string | number };

const LEAVES = 8; // 8 turnable leaves -> 9 spreads, 18 pages
const SPREADS = LEAVES + 1;
const DECOR = 4; // blank extra leaves that only exist for the opening riffle
const TOT = LEAVES + DECOR;
const FLIP_MS = 1150;

const initialsOf = (t: string) =>
  t
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/** Text whose letters rise one by one from behind a line. */
function Letters({ text, start = 0, step = 55 }: { text: string; start?: number; step?: number }) {
  return (
    <span className="bk-line" aria-label={text}>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="bk-rise" aria-hidden="true">
          <span style={{ "--d": `${start + i * step}ms` } as CSSVars}>{ch === " " ? " " : ch}</span>
        </span>
      ))}
    </span>
  );
}

const Folio = ({ n }: { n: number }) => <span className="bk-folio-n">{n}</span>;
const fade = (d: number) => ({ "--d": `${d}ms` }) as CSSVars;

/** Chapter heading: small kicker, big italic title (one or two lines), rule. */
function Head({ kicker, lines, size, rule = true }: { kicker: string; lines: string[]; size?: string; rule?: boolean }) {
  return (
    <>
      <p className="bk-kicker bk-fade" style={fade(200)}>
        {kicker}
      </p>
      <h2 className="bk-h" style={size ? { fontSize: size } : undefined}>
        {lines.map((l, i) => (
          <span key={l} style={{ display: "block" }}>
            <Letters text={l} start={300 + i * 280} step={60} />
          </span>
        ))}
      </h2>
      {rule && <div className="bk-draw bk-rule" style={fade(300 + lines.length * 300 + 300)} />}
    </>
  );
}

/* ------------------------------ pages ------------------------------ */

/** Plain SVG icons — the ↗ and ▶ characters turn into coloured emoji squares on some systems. */
function IcArrow() {
  return (
    <svg className="bk-ic" viewBox="0 0 12 12" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9L9 3M4.5 3H9v4.5" />
    </svg>
  );
}
function IcPlay() {
  return (
    <svg className="bk-ic" viewBox="0 0 12 12" width="0.9em" height="0.9em" fill="currentColor" aria-hidden="true">
      <path d="M3 1.8v8.4L10 6z" />
    </svg>
  );
}

function PageEndpaper() {
  const words = profile.name.split(/\s+/).filter(Boolean);
  return (
    <div className="bk-pc bk-center">
      <p className="bk-mono bk-fade" style={fade(150)}>
        Ex libris
      </p>
      <div className="bk-portrait bk-fade" style={fade(300)}>
        <span className="bk-portrait-line" aria-hidden="true" />
        <span className="bk-portrait-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/maria-cover.jpg" alt={profile.name} draggable={false} />
        </span>
      </div>
      <h2 className="bk-name">
        <Letters text={words.slice(0, 2).join(" ")} start={500} />
      </h2>
      {words.length > 2 && (
        <p className="bk-sur bk-fade" style={fade(900)}>
          {words.slice(2).join(" ")}
        </p>
      )}
      <div className="bk-draw bk-rule" style={fade(1000)} />
      <p className="bk-small bk-fade" style={fade(1200)}>
        {profile.role}
        {profile.roleLine ? ` — ${profile.roleLine}` : ""}
        <br />
        {profile.location}
      </p>
    </div>
  );
}

function PageForeword({ goSpread }: { goSpread: (n: number) => void }) {
  return (
    <div className="bk-pc">
      <Head kicker="Prologue" lines={["Foreword"]} />
      <p className="bk-text bk-dropcap bk-fw bk-fade" style={fade(900)}>
        {profile.summary}
      </p>
      <div className="bk-ctas bk-fade" style={fade(1300)}>
        <button type="button" className="bk-btn" onClick={() => goSpread(3)}>
          View my work →
        </button>
        <button type="button" className="bk-btn bk-btn-ghost" onClick={() => goSpread(8)}>
          Get in touch
        </button>
      </div>
      <Folio n={2} />
    </div>
  );
}

function PageContentsLeft() {
  return (
    <div className="bk-pc bk-center">
      <p className="bk-kicker bk-fade" style={fade(200)}>
        Chapter by chapter
      </p>
      <h2 className="bk-h bk-huge">
        <Letters text="Contents" start={300} step={65} />
      </h2>
      <div className="bk-draw bk-rule" style={fade(900)} />
      <p className="bk-small bk-fade" style={fade(1100)}>
        A book that keeps growing.
        <br />
        New chapters are added as the work is.
      </p>
      <Folio n={3} />
    </div>
  );
}

const CHAPTERS: { num: string; title: string; spread: number }[] = [
  { num: "—", title: "Foreword", spread: 0 },
  { num: "I", title: "About", spread: 2 },
  { num: "II", title: "Selected Works", spread: 3 },
  { num: "III", title: "Craft", spread: 4 },
  { num: "IV", title: "Path", spread: 5 },
  { num: "V", title: "Index of Tools", spread: 7 },
  { num: "—", title: "Epilogue", spread: 8 },
];

function PageContentsRight({ goSpread }: { goSpread: (n: number) => void }) {
  return (
    <div className="bk-pc bk-vcenter">
      {CHAPTERS.map((c, i) => (
        <div key={c.title} className="bk-fade" style={fade(300 + i * 90)}>
          <button type="button" className="bk-toc" onClick={() => goSpread(c.spread)}>
            <span className="num">{c.num}</span>
            <span className="ttl">{c.title}</span>
            <span className="pg">p. {c.spread * 2 + 1}</span>
          </button>
        </div>
      ))}
      <Folio n={4} />
    </div>
  );
}

/** I — About (text taken word for word from the About section) */
function PageAboutLeft() {
  return (
    <div className="bk-pc">
      <Head kicker="Chapter I" lines={["About"]} />
      <p className="bk-sub bk-fade" style={fade(1000)}>
        A quick look at how I got here and how I like to build software.
      </p>
      <p className="bk-prose bk-fade" style={fade(1150)}>
        I&apos;m a Full Stack Developer based in Gaza, Palestine, working mainly with <strong>ASP.NET Core, C#, and SQL Server</strong> on the backend, paired with React.js and modern CSS tooling on the frontend. Most of my experience has come through freelance projects and team-based development, building complete applications rather than isolated pieces.
      </p>
      <p className="bk-prose bk-fade" style={fade(1300)}>
        I&apos;m currently a Full Stack Developer at <strong>Sham Stack</strong>, while also taking part in the McKinsey Forward Program and a software engineering internship at ByteBloom Academy. Before that, I trained as a Back-End Developer Intern at UNRWA, where I focused on building RESTful APIs and designing SQL Server databases.
      </p>
      <Folio n={5} />
    </div>
  );
}

function PageAboutRight() {
  return (
    <div className="bk-pc bk-vcenter">
      <p className="bk-prose bk-fade" style={fade(300)}>
        I care about clean architecture and code that&apos;s easy for a team to maintain, not just code that works. I also have a background in UI/UX design — Figma, Adobe XD, and Photoshop — which helps me turn designs into functional interfaces without losing the original intent, and gives me a practical sense of how backend decisions shape the experience on the frontend.
      </p>
      <p className="bk-prose bk-fade" style={fade(500)}>
        I&apos;m currently pursuing a Bachelor&apos;s in Intelligent Systems and Computer Engineering at Al-Aqsa University, after completing a Diploma in Software and Database Technology at the Gaza Training Center (UNRWA) with a GPA of 91.62/100.
      </p>
      <Folio n={6} />
    </div>
  );
}

/** II — Selected Works */
function PageWorksLeft({ hover }: { hover: number | null }) {
  const [broken, setBroken] = useState<string | null>(null);
  const p = hover !== null ? projects[hover] : null;
  const cover = p ? p.images?.[0] ?? p.videos[0]?.poster : undefined;
  const showImg = !!cover && broken !== cover;
  return (
    <div className="bk-pc">
      <Head kicker={`Chapter II · ${projects.length} projects`} lines={["Selected", "Works"]} size="11.5cqw" rule={false} />
      <div className="bk-plate bk-fade" style={fade(1100)} data-on={hover !== null}>
        {p ? (
          <>
            {showImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={cover} src={cover} alt="" onError={() => setBroken(cover ?? null)} />
            ) : (
              <span className="bk-plate-i">{initialsOf(p.title)}</span>
            )}
          </>
        ) : (
          <span className="bk-plate-empty">Hover a title</span>
        )}
      </div>
      <div className="bk-detail bk-fade" style={fade(1250)}>
        {p ? (
          <>
            <h3>{p.title}</h3>
            <p>{p.shortDescription}</p>
            {p.technologies.length > 0 && (
              <ul className="bk-chips">
                {p.technologies.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="bk-small" style={{ margin: 0, textAlign: "left" }}>
            Hover a title to leaf through it, click to read its case study — or use Live / Code to visit it.
          </p>
        )}
      </div>
      <Folio n={7} />
    </div>
  );
}

function PageWorksRight({ onHover, onStudy }: { onHover: (i: number | null) => void; onStudy: (i: number) => void }) {
  const act = (i: number) => onStudy(i);
  return (
    <div className="bk-pc bk-vcenter">
      <div className="bk-works" onMouseLeave={() => onHover(null)}>
        {projects.map((p, i) => (
          <div key={p.id} className="bk-fade bk-rowwrap" style={fade(250 + i * 60)}>
            <button type="button" className="bk-row" onMouseEnter={() => onHover(i)} onFocus={() => onHover(i)} onBlur={() => onHover(null)} onClick={() => act(i)}>
              <span className="i">{String(i + 1).padStart(2, "0")}</span>
              <span className="t">{p.title}</span>
              <span className="c">{p.category}</span>
            </button>
            {(p.liveDemo || p.github) && (
              <span className="bk-rowlinks" onMouseEnter={() => onHover(i)}>
                {p.liveDemo && (
                  <a href={p.liveDemo} target="_blank" rel="noopener noreferrer" title="Open live site">
                    Live <IcArrow />
                  </a>
                )}
                {p.github && (
                  <a href={p.github} target="_blank" rel="noopener noreferrer" title="Open on GitHub">
                    Code <IcArrow />
                  </a>
                )}
              </span>
            )}
          </div>
        ))}
      </div>
      <Folio n={8} />
    </div>
  );
}

/** III — Craft: UI/UX walkthroughs + graphic design */
function UICover({ id, title }: { id: string; title: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="bk-uithumb">
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/images/uiux/${id}/cover.jpg`} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <i>{initialsOf(title)}</i>
      )}
      <b><IcPlay /></b>
    </span>
  );
}

function PageCraftLeft() {
  const { open } = useMediaModal();
  return (
    <div className="bk-pc">
      <Head kicker="Chapter III" lines={["Craft"]} />
      <p className="bk-sub bk-fade" style={fade(900)}>
        Interface and prototype work that supports my development — designed in Figma and Adobe XD, with a focus on user-centered, accessible design.
      </p>
      <p className="bk-label bk-fade" style={fade(1000)}>
        UI/UX Design
      </p>
      <div className="bk-uilist">
        {uiuxProjects.map((p, i) => (
          <div key={p.id} className="bk-fade" style={fade(1100 + i * 120)}>
            <button
              type="button"
              className="bk-uirow"
              onClick={() => open(p.videos.map((v) => ({ type: "video" as const, title: v.title, src: v.src })), 0, p.title)}
            >
              <UICover id={p.id} title={p.title} />
              <span className="tx">
                <span className="t">{p.title}</span>
                <span className="s">Watch walkthrough</span>
              </span>
            </button>
          </div>
        ))}
      </div>
      <Folio n={9} />
    </div>
  );
}

function PageCraftRight({ onPick }: { onPick: (src: string) => void }) {
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  return (
    <div className="bk-pc bk-vcenter">
      <p className="bk-label bk-fade" style={fade(300)}>
        Graphic Design
      </p>
      <div className="bk-grid3">
        {graphicDesignItems.map((g, i) => (
          <div key={g.id} className="bk-fade" style={fade(400 + i * 70)}>
            <button type="button" className="bk-gthumb" aria-label={`Open design ${g.title}`} onClick={() => onPick(g.image)}>
              {!broken[g.id] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={g.image} alt="" loading="lazy" onError={() => setBroken((b) => ({ ...b, [g.id]: true }))} />
              ) : (
                <i>{g.title}</i>
              )}
            </button>
          </div>
        ))}
      </div>
      <Folio n={10} />
    </div>
  );
}

/** IV — Path: experience, then studies and certifications */
function ExpItem({ i }: { i: number }) {
  const e = experience[i];
  if (!e) return null;
  return (
    <article className="bk-exp">
      <h3>{e.role}</h3>
      <p className="m">
        {e.org} · {e.date}
        {e.current ? <em> · now</em> : null}
      </p>
      <p className="l">{e.location}</p>
      <ul>
        {e.points.map((pt) => (
          <li key={pt}>{pt}</li>
        ))}
      </ul>
    </article>
  );
}

function PagePathLeft() {
  return (
    <div className="bk-pc">
      <Head kicker="Chapter IV" lines={["Path"]} />
      {[0, 1].map((i) => (
        <div key={i} className="bk-fade" style={fade(900 + i * 200)}>
          <ExpItem i={i} />
        </div>
      ))}
      <Folio n={11} />
    </div>
  );
}

function PagePathRight() {
  return (
    <div className="bk-pc bk-vcenter bk-tight">
      {[2, 3, 4].map((i, k) => (
        <div key={i} className="bk-fade" style={fade(300 + k * 200)}>
          <ExpItem i={i} />
        </div>
      ))}
      <Folio n={12} />
    </div>
  );
}

function PageStudies() {
  return (
    <div className="bk-pc">
      <Head kicker="Chapter IV · continued" lines={["Studies"]} />
      {education.map((e, i) => (
        <div key={e.id} className="bk-fade" style={fade(900 + i * 200)}>
          <article className="bk-edu">
            <h3>{e.degree}</h3>
            <p className="m">{e.institution}</p>
            <p className="l">
              {e.date}
              {e.detail ? ` · ${e.detail}` : ""}
            </p>
          </article>
        </div>
      ))}
      {profile.languages?.length ? (
        <div className="bk-fade" style={fade(1400)}>
          <p className="bk-label" style={{ marginTop: "6cqh" }}>
            Languages
          </p>
          <p className="bk-prose" style={{ marginTop: "1cqh" }}>
            {profile.languages.map((l) => `${l.name} — ${l.level}`).join("  ·  ")}
          </p>
        </div>
      ) : null}
      <Folio n={13} />
    </div>
  );
}

function PageCerts() {
  return (
    <div className="bk-pc bk-vcenter">
      <p className="bk-label bk-fade" style={fade(300)}>
        Certifications
      </p>
      <ul className="bk-certs">
        {certifications.map((c, i) => (
          <li key={c.id} className="bk-fade" style={fade(400 + i * 80)}>
            <span className="n">{c.name}</span>
            <span className="o">{[c.org, c.date].filter(Boolean).join(" · ")}</span>
          </li>
        ))}
      </ul>
      <Folio n={14} />
    </div>
  );
}

/** V — Index of Tools: real products get a logo tile, ideas and practices stay as small chips.
 *  Logos come from the Simple Icons CDN (cdn.simpleicons.org) in their original brand colours.
 *  If a logo is missing or the network is off, the tile falls back to a monogram, so nothing breaks. */
const ICONS: Record<string, string> = {
  "ASP.NET Core": "dotnet",
  SupaBase: "supabase",
  JSON: "json",
  HTML: "html5",
  JavaScript: "javascript",
  "React.js": "react",
  "Tailwind CSS": "tailwindcss",
  Bootstrap: "bootstrap",
  "Next.js": "nextdotjs",
  TypeScript: "typescript",
  Flutter: "flutter",
  Kotlin: "kotlin",
  Git: "git",
  GitHub: "github",
  "GitHub Actions": "githubactions",
};

/** Logos that the CDN does not carry: small hand-drawn SVG badges, no network needed. */
const LOCAL_ICONS: Record<string, React.ReactNode> = {
  "C#": (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <polygon points="24,3 43,14 43,34 24,45 5,34 5,14" fill="#68217A" />
      <polygon points="24,3 43,14 43,34 24,45 24,24" fill="#9B4F96" opacity="0.55" />
      <text x="24" y="30" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="17" fill="#fff">
        C#
      </text>
    </svg>
  ),
  CSS: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M7 4h34l-3 33-14 7-14-7z" fill="#1572B6" />
      <path d="M24 7h14l-2.4 29.6L24 40.6z" fill="#33A9DC" />
      <text x="24" y="27" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="12.5" fill="#fff">
        CSS
      </text>
    </svg>
  ),
  "Adobe XD": (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="3" y="3" width="42" height="42" rx="9" fill="#470137" />
      <rect x="4.5" y="4.5" width="39" height="39" rx="7.5" fill="none" stroke="#FF61F6" strokeWidth="2" />
      <text x="24" y="31" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="19" fill="#FF61F6">
        Xd
      </text>
    </svg>
  ),
  Photoshop: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="3" y="3" width="42" height="42" rx="9" fill="#001E36" />
      <rect x="4.5" y="4.5" width="39" height="39" rx="7.5" fill="none" stroke="#31A8FF" strokeWidth="2" />
      <text x="24" y="31" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="19" fill="#31A8FF">
        Ps
      </text>
    </svg>
  ),
  Figma: (
    <svg viewBox="0 0 38 57" aria-hidden="true">
      <path d="M19 28.5a9.5 9.5 0 1 1 19 0 9.5 9.5 0 0 1-19 0z" fill="#1ABCFE" />
      <path d="M0 47.5A9.5 9.5 0 0 1 9.5 38H19v9.5a9.5 9.5 0 1 1-19 0z" fill="#0ACF83" />
      <path d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z" fill="#FF7262" />
      <path d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z" fill="#F24E1E" />
      <path d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z" fill="#A259FF" />
    </svg>
  ),
  Excel: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="14" y="6" width="31" height="36" rx="3" fill="#33C481" />
      <rect x="28" y="6" width="17" height="12" fill="#21A366" />
      <rect x="28" y="30" width="17" height="12" fill="#107C41" />
      <rect x="3" y="11" width="26" height="26" rx="3" fill="#185C37" />
      <path d="M9.5 18l5.6 12M15.1 18L9.5 30" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
  "SQL Server": (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M7 10v28c0 3.6 7.6 6 17 6s17-2.4 17-6V10z" fill="#A91D22" />
      <path d="M7 10v28c0 3.6 7.6 6 17 6V10z" fill="#CC2927" />
      <path d="M7 19c0 3.6 7.6 6 17 6s17-2.4 17-6M7 29c0 3.6 7.6 6 17 6s17-2.4 17-6" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" />
      <ellipse cx="24" cy="10" rx="17" ry="6" fill="#E4605E" />
      <circle cx="35" cy="37" r="2" fill="#fff" />
    </svg>
  ),
  SQL: (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 11v26c0 3.3 7.2 6 16 6s16-2.7 16-6V11z" fill="#46717A" />
      <path d="M8 24c0 3.3 7.2 6 16 6s16-2.7 16-6" fill="none" stroke="#9FC1C7" strokeWidth="1.5" />
      <path d="M8 17c0 3.3 7.2 6 16 6s16-2.7 16-6" fill="none" stroke="#9FC1C7" strokeWidth="1.5" />
      <ellipse cx="24" cy="11" rx="16" ry="6" fill="#7FB0B8" />
    </svg>
  ),
};
const hasLogo = (name: string) => !!ICONS[name] || !!LOCAL_ICONS[name];

const GROUPS: { label: string; items: string[]; note?: string }[] = [
  { label: "Backend", items: techStack.backend, note: "primary focus" },
  { label: "Frontend", items: techStack.frontend },
  { label: "Database", items: techStack.database },
  { label: "Mobile", items: techStack.mobile },
  { label: "Tools & Practices", items: techStack.tools },
  { label: "UI/UX", items: techStack.uiux },
  { label: "Data & Reporting", items: techStack.data },
];

function ToolTile({ name, d }: { name: string; d: number }) {
  const slug = ICONS[name];
  const local = LOCAL_ICONS[name];
  const [failed, setFailed] = useState(false);
  const src = `https://cdn.simpleicons.org/${slug}`; // original brand colours
  return (
    <li className="bk-tile bk-stamp" style={fade(d)}>
      <span className="g">
        {local ? (
          local
        ) : !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" draggable={false} onError={() => setFailed(true)} />
        ) : (
          <i>{initialsOf(name)}</i>
        )}
      </span>
      <span className="n">{name}</span>
    </li>
  );
}

function Group({ g, d }: { g: (typeof GROUPS)[number]; d: number }) {
  const withLogo = g.items.filter(hasLogo);
  const rest = g.items.filter((t) => !hasLogo(t));
  return (
    <div className="bk-group bk-fade" style={fade(d)}>
      <h3>
        {g.label}
        {g.note ? <em>{g.note}</em> : null}
      </h3>
      {withLogo.length > 0 && (
        <ul className="bk-tiles">
          {withLogo.map((t, i) => (
            <ToolTile key={t} name={t} d={d + 250 + i * 70} />
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <ul className="bk-chips">
          {rest.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function PageToolsLeft() {
  return (
    <div className="bk-pc bk-tight">
      <Head kicker="Chapter V" lines={["Index of Tools"]} size="9.5cqw" />
      <p className="bk-sub bk-fade" style={fade(1000)}>
        The languages, frameworks, and tools I actually build with — grouped by where they sit in the stack.
      </p>
      {GROUPS.slice(0, 2).map((g, i) => (
        <Group key={g.label} g={g} d={1100 + i * 250} />
      ))}
      <Folio n={15} />
    </div>
  );
}

function PageToolsRight() {
  const by = (l: string) => GROUPS.find((g) => g.label === l)!;
  return (
    <div className="bk-pc bk-vcenter bk-tight">
      <Group g={by("Database")} d={300} />
      <div className="bk-pair">
        <Group g={by("Mobile")} d={500} />
        <Group g={by("UI/UX")} d={650} />
      </div>
      <Group g={by("Tools & Practices")} d={800} />
      <Group g={by("Data & Reporting")} d={950} />
      <Folio n={16} />
    </div>
  );
}

/** Epilogue — contact */
function PageEpilogueLeft() {
  return (
    <div className="bk-pc">
      <p className="bk-kicker bk-fade" style={fade(200)}>
        Epilogue
      </p>
      <h2 className="bk-h" style={{ fontSize: "9.5cqw" }}>
        <Letters text="Let's build" start={300} step={55} />
        <br />
        <Letters text="something" start={700} step={55} />
        <br />
        <Letters text="together." start={1050} step={55} />
      </h2>
      <div className="bk-draw bk-rule" style={fade(1500)} />
      <p className="bk-prose bk-fade" style={fade(1650)}>
        I&apos;m always open to discussing new projects, freelance work, or full-time opportunities. Reach out through any of the channels on the next page.
      </p>
      <div className="bk-actions bk-fade" style={fade(1800)}>
        <a className="bk-btn" href={`mailto:${profile.email}`}>
          Email Me
        </a>
        <a className="bk-cv" href={profile.cv} download>
          Download my CV ↓
        </a>
      </div>
      <Folio n={17} />
    </div>
  );
}

function PageEpilogueRight() {
  const [copied, setCopied] = useState(false);
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — the mailto link still works */
    }
  };
  const rows: { label: string; value: string; href: string; ext?: boolean }[] = [
    { label: "Email", value: profile.email, href: `mailto:${profile.email}` },
    { label: "Phone", value: profile.phone, href: `tel:${profile.phone.replace(/\s|-/g, "")}` },
    { label: "LinkedIn", value: "linkedin.com/in/maria-zourob", href: profile.linkedin, ext: true },
    { label: "GitHub", value: "github.com/Maria-Zourob", href: profile.github, ext: true },
  ];
  return (
    <div className="bk-pc bk-vcenter">
      {rows.map((r, i) => (
        <div key={r.label} className="bk-fade bk-crow" style={fade(300 + i * 150)}>
          <a className="bk-contact" href={r.href} target={r.ext ? "_blank" : undefined} rel="noopener noreferrer">
            <span className="l">{r.label}</span>
            <span className="v">{r.value}</span>
          </a>
          {r.label === "Email" && (
            <button type="button" className="bk-copy" onClick={copyEmail} aria-label="Copy email address">
              {copied ? "Copied ✓" : "Copy"}
            </button>
          )}
        </div>
      ))}
      <div className="bk-postmark bk-stamp" style={fade(1000)} aria-hidden="true">
        <svg viewBox="0 0 120 120">
          <defs>
            <path id="bkPmArc" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0" />
          </defs>
          <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth="1" />
          <text fontSize="11" letterSpacing="3.2" fill="currentColor" fontFamily="monospace">
            <textPath href="#bkPmArc" startOffset="2%">
              {(profile.location || "").toUpperCase()} · {(profile.location || "").toUpperCase()} ·
            </textPath>
          </text>
          <text x="60" y="68" textAnchor="middle" fontSize="22" fontStyle="italic" fill="currentColor" fontFamily="Georgia, serif">
            MZ
          </text>
          <path d="M96 22l18-6M98 30l18-6M100 38l18-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
      <p className="bk-ornament bk-fade" style={{ ...fade(1000), textAlign: "center", marginTop: "2cqh" }}>
        ✦
      </p>
      <p className="bk-small bk-fade" style={{ ...fade(1100), textAlign: "center", marginTop: "1cqh" }}>
        Thank you for reading
      </p>
      <Folio n={18} />
    </div>
  );
}

/* --------------------------- closed book --------------------------- */

/** The shelf behind the closed book: well-known software books (titles only).
 *  Edit these two lists freely — they are decoration, not data. */
const SHELF_LEFT = ["Grokking Algorithms", "Clean Architecture", "Clean Code", "The Pragmatic Programmer", "Refactoring", "Design Patterns"];
const SHELF_RIGHT = ["Designing Data-Intensive Applications", "Introduction to Algorithms", "Code Complete", "Domain-Driven Design", "C# in Depth"];

const SPINE_TONES = ["#7fa2a7", "#dde8e9", "#14263a", "#b59a63", "#9fbcc0", "#f1ece0", "#587a80", "#c9d6d8"];
const DARK_TONES = new Set(["#14263a", "#587a80", "#7fa2a7", "#b59a63"]);

function Shelf({ side }: { side: "l" | "r" }) {
  const list = side === "l" ? SHELF_LEFT : SHELF_RIGHT;
  return (
    <div className="bk-shelf" data-side={side} aria-hidden="true">
      {list.map((title, k) => {
        const i = k * 2 + (side === "l" ? 0 : 1);
        const tone = SPINE_TONES[(i * 3 + (side === "l" ? 0 : 2)) % SPINE_TONES.length];
        const h = 46 + ((i * 37) % 30);
        const w = 34 + ((i * 13) % 16);
        const lean = k === list.length - 1 ? (side === "l" ? 7 : -7) : 0;
        const step = side === "l" ? k : list.length - 1 - k;
        return (
          <span
            key={title}
            className="bk-spine-b"
            style={
              {
                "--h": `${h}%`,
                "--w": `${w}px`,
                "--bg": tone,
                "--fg": DARK_TONES.has(tone) ? "#f6f4ee" : "#14263a",
                "--lean": `${lean}deg`,
                marginLeft: lean ? (side === "l" ? 6 : 14) : 0,
                marginRight: lean ? (side === "l" ? 14 : 6) : 0,
                "--d": `${350 + step * 340 + (side === "r" ? 170 : 0)}ms`,
              } as CSSVars
            }
          >
            <b>{title}</b>
          </span>
        );
      })}
    </div>
  );
}

function ClosedBook({ state, onOpen }: { state: "closed" | "opening" | "gone"; onOpen: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el || state !== "closed") return;
    el.style.setProperty("--ry", `${-16 + (e.clientX / window.innerWidth - 0.5) * 12}deg`);
    el.style.setProperty("--rx", `${4 - (e.clientY / window.innerHeight - 0.5) * 8}deg`);
  };
  const words = profile.name.split(/\s+/).filter(Boolean);
  const first = words.slice(0, 2).join(" ");
  const rest = words.slice(2).join(" ");
  return (
    <div className="bk-scene" data-state={state} onMouseMove={onMove}>
      <Shelf side="l" />
      <Shelf side="r" />
      <div className="bk-dim" aria-hidden="true" />
      <div className="bk-cone" aria-hidden="true" />
      <div className="bk-lamp" aria-hidden="true">
        <span className="bk-cord" />
        <svg className="bk-shade" viewBox="0 0 140 70" width="140" height="70">
          <defs>
            <linearGradient id="bkShade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#8d7442" />
              <stop offset="0.35" stopColor="#d8bf88" />
              <stop offset="0.6" stopColor="#b59a63" />
              <stop offset="1" stopColor="#7a6336" />
            </linearGradient>
          </defs>
          <rect x="64" y="0" width="12" height="9" rx="2" fill="#6f5a30" />
          <path d="M8 62 C8 28 36 10 70 10 C104 10 132 28 132 62 Z" fill="url(#bkShade)" />
          <ellipse className="bk-bulb" cx="70" cy="62" rx="46" ry="6" fill="#fff3cf" />
          <path d="M8 62 H132" stroke="#5e4b27" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="bk-book" ref={ref}>
        <div className="bk-bshadow" />
        <div className="bk-bpages" />
        <div className="bk-inside" />
        <button type="button" className="bk-cover" onClick={onOpen} aria-label="Open the book" tabIndex={state === "closed" ? 0 : -1}>
          <span className="bk-ct">Portfolio</span>
          <span className="bk-carch">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/maria-cover.jpg" alt={profile.name} draggable={false} />
          </span>
          <span className="bk-cname">{first}</span>
          {rest && <span className="bk-csur">{rest}</span>}
          <span className="bk-cs">{profile.role}</span>
        </button>
      </div>
      <p className="bk-hint bk-mono">Click the book, scroll or press → to open</p>
    </div>
  );
}

/* ----------------------------- helpers ----------------------------- */

function canScrollInside(start: EventTarget | null, dir: 1 | -1, stopAt: HTMLElement | null) {
  let el = start as HTMLElement | null;
  while (el && el !== stopAt && el !== document.body) {
    const oy = getComputedStyle(el).overflowY;
    if ((oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 2) {
      if (dir > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 2) return true;
      if (dir < 0 && el.scrollTop > 2) return true;
    }
    el = el.parentElement;
  }
  return false;
}

const TABS: { label: string; spread: number; to?: number }[] = [
  { label: "Foreword", spread: 0 },
  { label: "Contents", spread: 1 },
  { label: "About", spread: 2 },
  { label: "Works", spread: 3 },
  { label: "Craft", spread: 4 },
  { label: "Path", spread: 5, to: 6 },
  { label: "Tools", spread: 7 },
  { label: "Epilogue", spread: 8 },
];
const TAB_COLORS = ["#6e97a0", "#8aa89e", "#9fb6bd", "#b59a63", "#7fa2a7", "#587a80", "#9aa7b4", "#c0a572"];

type Stage = "closed" | "opening" | "flurry" | "ready";

/* ----------------------------- the book ----------------------------- */

/** Case study sheet for one project (opens over the book). */
function StudySheet({ i, onClose }: { i: number; onClose: () => void }) {
  const p = projects[i];
  const { open } = useMediaModal();
  const [broken, setBroken] = useState(false);
  const cover = p.images?.[0] ?? p.videos[0]?.poster;
  const placeholder =
    /to be added/i.test(p.shortDescription) ||
    (!!p.overview && p.overview.startsWith(p.shortDescription.slice(0, 40))); // avoid repeating the same sentence
  const watch = () =>
    open(
      p.videos.map((v) => ({ type: "video" as const, title: v.title, src: v.src, poster: v.poster })),
      0,
      p.title
    );
  const block = (label: string, text?: string) =>
    text ? (
      <section>
        <h4>{label}</h4>
        <p>{text}</p>
      </section>
    ) : null;
  return (
    <div className="bk-study-back" role="dialog" aria-label={`${p.title} — case study`} onClick={onClose}>
      <article className="bk-study" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="bk-study-x" aria-label="Close" onClick={onClose}>
          ✕
        </button>
        <div className="bk-study-l">
          <div className="bk-study-img">
            {cover && !broken ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" onError={() => setBroken(true)} />
            ) : (
              <span>{initialsOf(p.title)}</span>
            )}
          </div>
          <p className="bk-study-meta bk-mono">
            {String(i + 1).padStart(2, "0")} · {p.category}
          </p>
          {p.technologies.length > 0 && (
            <ul className="bk-chips">
              {p.technologies.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          <div className="bk-study-actions">
            {p.videos.length > 0 && (
              <button type="button" className="bk-btn" onClick={watch}>
                <IcPlay /> Watch walkthrough
              </button>
            )}
            {p.liveDemo && (
              <a className="bk-btn bk-btn-ghost" href={p.liveDemo} target="_blank" rel="noopener noreferrer">
                Live site <IcArrow />
              </a>
            )}
            {p.github && (
              <a className="bk-btn bk-btn-ghost" href={p.github} target="_blank" rel="noopener noreferrer">
                Code <IcArrow />
              </a>
            )}
          </div>
        </div>
        <div className="bk-study-r">
          <h3>{p.title}</h3>
          {!placeholder && <p className="lead">{p.shortDescription}</p>}
          {block("Overview", p.overview)}
          {block("The problem", p.problem)}
          {block("The solution", p.solution)}
          {p.features && p.features.length > 0 && (
            <section>
              <h4>Key features</h4>
              <ul>
                {p.features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </section>
          )}
          {block("My role", p.contribution)}
          {!p.overview && !p.problem && !p.solution && !p.contribution && !(p.features && p.features.length) && placeholder && (
            <p className="lead">More details about this project are coming soon — meanwhile, watch the walkthrough or visit the live site.</p>
          )}
        </div>
      </article>
    </div>
  );
}

export default function BookExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("closed");
  const [spread, setSpread] = useState(0);
  const [prev, setPrev] = useState(0);
  const [fl, setFl] = useState<boolean[]>(() => Array(TOT).fill(false));
  const [s0, setS0] = useState(0.8);
  const [mobile, setMobile] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [light, setLight] = useState<string | null>(null);
  const [sound, setSound] = useState(false);
  const soundRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);
  const [study, setStudy] = useState<number | null>(null);
  const studyRef = useRef<number | null>(null);
  const [skip, setSkip] = useState(false); // intro fast-forwarded (button, or already seen this session)

  const stageRef = useRef<Stage>("closed");
  const spreadRef = useRef(0);
  const lockUntil = useRef(0);
  const lightRef = useRef<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const setStageBoth = (s: Stage) => {
    stageRef.current = s;
    setStage(s);
  };
  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const openStudy = (i: number | null) => {
    studyRef.current = i;
    setStudy(i);
  };
  const openLight = (src: string | null) => {
    lightRef.current = src;
    setLight(src);
  };

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const upd = () => setMobile(mq.matches);
    upd();
    mq.addEventListener("change", upd);
    return () => mq.removeEventListener("change", upd);
  }, []);

  const skipIntro = () => setSkip(true);

  const pageCount = mobile ? SPREADS * 2 : SPREADS; // phones step page by page
  const maxIdx = pageCount - 1;

  /** Paper sounds, synthesised (no audio files). Off unless the visitor switches them on.
   *  "flip" = one page turn; "tick" = one page in a fast riffle (many pages falling over each other). */
  const ensureAudio = useCallback(() => {
    if (!soundRef.current) return;
    if (!audioRef.current) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) audioRef.current = new AC();
    }
    audioRef.current?.resume?.();
  }, []);
  const playPaper = useCallback((kind: "flip" | "tick") => {
    const ctx = audioRef.current;
    if (!soundRef.current || !ctx) return;
    try {
      const dur = kind === "flip" ? 0.26 : 0.11;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        // rustle: noise with a fast attack and a rough, flickering decay
        const flutter = 0.65 + 0.35 * Math.sin(t * (kind === "flip" ? 38 : 22) + Math.random());
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, kind === "flip" ? 2.2 : 1.6) * (t < 0.05 ? t / 0.05 : 1) * flutter;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = "bandpass";
      const hi = (kind === "flip" ? 3200 : 4200) * (0.85 + Math.random() * 0.3);
      f.frequency.setValueAtTime(hi, ctx.currentTime);
      f.frequency.exponentialRampToValueAtTime(kind === "flip" ? 900 : 1700, ctx.currentTime + dur);
      f.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.value = kind === "flip" ? 0.22 : 0.11 * (0.7 + Math.random() * 0.6);
      src.connect(f).connect(g).connect(ctx.destination);
      src.start();
    } catch {
      /* ignore */
    }
  }, []);
  const playFlip = useCallback(() => playPaper("flip"), [playPaper]);
  const toggleSound = () => {
    const next = !soundRef.current;
    soundRef.current = next;
    setSound(next);
    try {
      localStorage.setItem("bk-sound", next ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (next) {
      ensureAudio();
      playPaper("flip");
    }
  };
  useEffect(() => {
    try {
      if (localStorage.getItem("bk-sound") === "1") {
        soundRef.current = true;
        setSound(true);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    setFl(Array(TOT).fill(false));
    setStageBoth("ready");
  }, []);

  /** closed -> opening -> (blank-page riffle) -> ready on the first page */
  const openBook = useCallback(() => {
    if (stageRef.current !== "closed") return;
    const vh = window.innerHeight;
    const bh = Math.min(vh * 0.68, 700);
    const ph = Math.min(vh * 0.84, 780);
    setS0(bh / ph);
    ensureAudio(); // the click that opens the book is the gesture browsers need to allow sound
    playPaper("flip");
    setStageBoth("opening");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    later(() => {
      if (mobile || reduce) {
        finish();
        return;
      }
      setStageBoth("flurry");
      for (let j = 0; j < TOT; j++)
        later(() => {
          setFl((f) => f.map((v, k) => (k === j ? true : v)));
          playPaper("tick");
        }, 650 + j * 100);
      const back = 650 + TOT * 100 + 350;
      for (let j = TOT - 1; j >= 0; j--)
        later(() => {
          setFl((f) => f.map((v, k) => (k === j ? false : v)));
          playPaper("tick");
        }, back + (TOT - 1 - j) * 100);
      later(finish, back + TOT * 100 + FLIP_MS);
    }, 1500);
  }, [finish, mobile, ensureAudio, playPaper]);

  const goTo = useCallback(
    (n: number) => {
      if (stageRef.current === "closed") {
        if (n > 0) openBook();
        return;
      }
      if (stageRef.current === "opening" || stageRef.current === "flurry") {
        if (stageRef.current === "flurry") finish();
        return;
      }
      const next = Math.max(0, Math.min(maxIdx, n));
      const cur = spreadRef.current;
      if (next === cur) return;
      setPrev(cur);
      spreadRef.current = next;
      setSpread(next);
      playFlip();
      lockUntil.current = performance.now() + FLIP_MS + 150 * Math.max(0, Math.abs(next - cur) - 1);
      try {
        history.replaceState(null, "", `#p${next + 1}`);
      } catch {
        /* ignore */
      }
    },
    [finish, maxIdx, openBook, playFlip]
  );

  // deep link (#p1 … ) opens straight to that spread
  useEffect(() => {
    const m = /^#p(\d+)$/.exec(window.location.hash);
    if (!m) return;
    const n = Math.max(0, Math.min(SPREADS - 1, parseInt(m[1], 10) - 1));
    spreadRef.current = n;
    setSpread(n);
    setPrev(n);
    setStageBoth("ready");
  }, []);

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (spreadRef.current > maxIdx) {
      spreadRef.current = maxIdx;
      setSpread(maxIdx);
    }
  }, [maxIdx]);

  useEffect(() => {
    const blocked = () => document.body.classList.contains("modal-open") || lightRef.current !== null || studyRef.current !== null;

    const onWheel = (e: WheelEvent) => {
      if (blocked() || Math.abs(e.deltaY) < 14) return;
      if (performance.now() < lockUntil.current) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      if (canScrollInside(e.target, dir, rootRef.current)) return;
      if (stageRef.current === "closed") {
        if (dir > 0) openBook();
        return;
      }
      goTo(spreadRef.current + dir);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && lightRef.current !== null) {
        openLight(null);
        return;
      }
      if (e.key === "Escape" && studyRef.current !== null && !document.body.classList.contains("modal-open")) {
        openStudy(null);
        return;
      }
      if (blocked()) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (performance.now() < lockUntil.current && stageRef.current === "ready") return;
      const cur = spreadRef.current;
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !e.shiftKey && t?.tagName !== "BUTTON")) {
        e.preventDefault();
        stageRef.current === "closed" ? openBook() : goTo(cur + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp" || (e.key === " " && e.shiftKey)) {
        e.preventDefault();
        goTo(cur - 1);
      } else if (e.key === "Home") {
        goTo(0);
      } else if (e.key === "End") {
        goTo(maxIdx);
      }
    };

    let sx = 0;
    let sy = 0;
    let st: EventTarget | null = null;
    const onTouchStart = (e: TouchEvent) => {
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      st = e.target;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (blocked() || performance.now() < lockUntil.current) return;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      let dir = 0;
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) dir = dx < 0 ? 1 : -1;
      else if (Math.abs(dy) > 60) {
        const d = dy < 0 ? 1 : -1;
        if (!canScrollInside(st, d as 1 | -1, rootRef.current)) dir = d;
      }
      if (!dir) return;
      if (stageRef.current === "closed") {
        if (dir > 0) openBook();
      } else goTo(spreadRef.current + dir);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [goTo, maxIdx, openBook]);

  /** page-corner peel: hover to lift the corner, click or drag across to turn */
  const peelRef = useRef<{ x: number; dir: 1 | -1; moved: boolean } | null>(null);
  const peelAct = (dir: 1 | -1) => {
    if (performance.now() < lockUntil.current) return;
    goTo(spreadRef.current + dir);
  };
  const peelDown = (dir: 1 | -1) => (e: React.PointerEvent) => {
    peelRef.current = { x: e.clientX, dir, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const peelMove = (e: React.PointerEvent) => {
    const st = peelRef.current;
    if (!st || st.moved) return;
    const dx = e.clientX - st.x;
    if ((st.dir === 1 && dx < -40) || (st.dir === -1 && dx > 40)) {
      st.moved = true;
      peelAct(st.dir);
    }
  };
  const peelUp = (e: React.PointerEvent) => {
    const st = peelRef.current;
    peelRef.current = null;
    if (st && !st.moved && Math.abs(e.clientX - st.x) < 6) peelAct(st.dir);
  };

  const goSpread = useCallback((n: number) => goTo(mobile ? n * 2 : n), [goTo, mobile]);

  const pages: React.ReactNode[] = [
    <PageEndpaper key="p0" />,
    <PageForeword key="p1" goSpread={goSpread} />,
    <PageContentsLeft key="p2" />,
    <PageContentsRight key="p3" goSpread={goSpread} />,
    <PageAboutLeft key="p4" />,
    <PageAboutRight key="p5" />,
    <PageWorksLeft key="p6" hover={hover} />,
    <PageWorksRight key="p7" onHover={setHover} onStudy={openStudy} />,
    <PageCraftLeft key="p8" />,
    <PageCraftRight key="p9" onPick={openLight} />,
    <PagePathLeft key="p10" />,
    <PagePathRight key="p11" />,
    <PageStudies key="p12" />,
    <PageCerts key="p13" />,
    <PageToolsLeft key="p14" />,
    <PageToolsRight key="p15" />,
    <PageEpilogueLeft key="p16" />,
    <PageEpilogueRight key="p17" />,
  ];
  const LAST = pages.length - 1;

  const ready = stage === "ready";
  const sceneState = stage === "closed" ? "closed" : stage === "opening" ? "opening" : "gone";

  /** is page i on the settled spread? (drives the writing-in animation) */
  const faceOn = (i: number) => {
    if (stage === "flurry") return "blank";
    if (!ready) return "false";
    return mobile ? (i === spread ? "true" : "false") : i === spread * 2 || i === spread * 2 + 1 ? "true" : "false";
  };

  const flipped = (j: number) => (ready ? j < spread : fl[j]);
  const delayFor = (j: number) => {
    if (!ready) return 0;
    if (spread > prev) return Math.max(0, j - prev) * 150;
    return Math.max(0, prev - 1 - j) * 150;
  };

  const folioText = mobile
    ? `${String(spread + 1).padStart(2, "0")} / ${String(pageCount).padStart(2, "0")}`
    : `${String(spread * 2 + 1).padStart(2, "0")}–${String(spread * 2 + 2).padStart(2, "0")}`;

  return (
    <div ref={rootRef} className="bk-root" data-skip={skip}>
      <ClosedBook state={sceneState} onOpen={openBook} />
      {stage === "closed" && !skip && !mobile && (
        <button type="button" className="bk-skip bk-mono" onClick={skipIntro}>
          Skip intro ›
        </button>
      )}

      {/* open book (desktop) */}
      {!mobile && (
        <div className="bk-ob" data-show={stage === "flurry" || ready}>
          <div className="bk-obook" style={{ "--s": stage === "opening" ? s0 : 1 } as CSSVars}>
            <div className="bk-board" />
            <div className="bk-spine" />
            <div className="bk-base bk-left" data-side="l">
              <div className="bk-face" data-on={faceOn(0)} data-side="l">
                {pages[0]}
              </div>
            </div>
            <div className="bk-base bk-right" data-side="r">
              <div className="bk-face" data-on={faceOn(LAST)} data-side="r">
                {pages[LAST]}
              </div>
            </div>
            {Array.from({ length: stage === "flurry" ? TOT : LEAVES }).map((_, j) => {
              const f = flipped(j);
              const decor = j >= LEAVES;
              return (
                <div
                  key={j}
                  className="bk-leaf"
                  data-flipped={f}
                  style={{
                    transform: `translateZ(${f ? (j + 1) * 0.8 : (TOT - j) * 0.8}px) rotateY(${f ? -180 : 0}deg)`,
                    transitionDelay: `${delayFor(j)}ms`,
                  }}
                >
                  <div className="bk-face bk-front" data-on={decor ? "blank" : faceOn(2 * j + 1)} data-side="r">
                    {decor ? null : pages[2 * j + 1]}
                  </div>
                  <div className="bk-face bk-back" data-on={decor ? "blank" : faceOn(2 * j + 2)} data-side="l">
                    {decor ? null : pages[2 * j + 2]}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bk-tabs" data-show={ready}>
            {TABS.map((t, i) => (
              <button
                key={t.label}
                type="button"
                className="bk-tab"
                data-on={spread >= t.spread && spread <= (t.to ?? t.spread)}
                style={{ background: TAB_COLORS[i % TAB_COLORS.length] }}
                onClick={() => goTo(t.spread)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* phones: one page at a time */}
      {mobile && (
        <div className="bk-mob" data-show={ready}>
          {pages.map((pg, i) => (
            <div key={i} className="bk-mpage" data-state={i < spread ? "past" : i === spread ? "active" : "future"}>
              <div className="bk-face" data-on={faceOn(i)} data-side={i % 2 === 0 ? "l" : "r"}>
                {pg}
              </div>
            </div>
          ))}
        </div>
      )}

      <button type="button" className="bk-sound" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? "Turn page sounds off" : "Turn page sounds on"} title={sound ? "Sound on" : "Sound off"}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity="0.18" />
          {sound ? (
            <>
              <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
              <path d="M18 6.8a7.4 7.4 0 0 1 0 10.4" />
            </>
          ) : (
            <path d="M16 9.5l5 5M21 9.5l-5 5" />
          )}
        </svg>
      </button>

      {ready && !mobile && study === null && light === null && (
        <>
          {spread < maxIdx && (
            <button type="button" className="bk-peel" data-side="r" aria-label="Turn page forward" onPointerDown={peelDown(1)} onPointerMove={peelMove} onPointerUp={peelUp} onPointerCancel={() => (peelRef.current = null)} />
          )}
          {spread > 0 && (
            <button type="button" className="bk-peel" data-side="l" aria-label="Turn page back" onPointerDown={peelDown(-1)} onPointerMove={peelMove} onPointerUp={peelUp} onPointerCancel={() => (peelRef.current = null)} />
          )}
        </>
      )}

      <div className="bk-hud" data-open={ready}>
        <div className="top bk-mono">
          <span className="brand">Maria Zourob · Full Stack Developer</span>
          <span className="links">
            <button type="button" onClick={() => goSpread(1)}>
              Contents
            </button>
            <a href="/classic">
              Classic site <IcArrow />
            </a>
            <a href={profile.cv} download>
              CV ↓
            </a>
          </span>
        </div>

        <div className="folio">
          <b>{folioText}</b>
          <span className="bk-mono" style={{ color: "var(--mute)" }}>
            {mobile ? "" : `· ${spread + 1} / ${SPREADS}`}
          </span>
        </div>

        <div className="nav">
          <button type="button" aria-label="Previous" disabled={!ready || spread === 0} onClick={() => goTo(spread - 1)}>
            ←
          </button>
          <button type="button" aria-label="Next" disabled={!ready || spread === maxIdx} onClick={() => goTo(spread + 1)}>
            →
          </button>
        </div>
      </div>

      {study !== null && <StudySheet i={study} onClose={() => openStudy(null)} />}

      {light && (
        <div className="bk-lightbox" role="dialog" aria-label="Design preview" onClick={() => openLight(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={light} alt="" />
          <button type="button" aria-label="Close" onClick={() => openLight(null)}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}