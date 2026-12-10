"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { projects } from "@/data/projects";
import { profile } from "@/data/profile";
import { useMediaModal } from "@/lib/MediaModalContext";

/* ------------------------------------------------------------------ *
 * The Living Book.
 *   1. A closed hardcover with her portrait on it.
 *   2. Click / scroll / → : the cover swings open, the book centres as
 *      an open spread, a few pages riffle past, and it settles on page 1.
 *   3. Every turn after that is a real leaf rotating around the spine.
 * Page content is plain data-driven React (all words come from the
 * existing portfolio data). Sizes inside pages use container units (cqw)
 * so a page looks the same at any book size.
 * On phones the book shows one page at a time (no 3D spread).
 * ------------------------------------------------------------------ */

type CSSVars = React.CSSProperties & { [key: `--${string}`]: string | number };

const LEAVES = 3; // 3 turnable leaves -> 4 spreads, 8 pages (+ inside cover)
const DECOR = 6; // blank extra leaves that only exist for the opening riffle
const TOT = LEAVES + DECOR;
const SPREADS = LEAVES + 1;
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

/* ------------------------------ pages ------------------------------ */

/** P0 — inside of the front cover (ex libris) */
function PageEndpaper() {
  const words = profile.name.split(/\s+/).filter(Boolean);
  return (
    <div className="bk-pc bk-center">
      <p className="bk-mono bk-fade" style={{ "--d": "150ms" } as CSSVars}>
        Ex libris
      </p>
      <div className="bk-portrait bk-fade" style={{ "--d": "300ms" } as CSSVars}>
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
        <p className="bk-sur bk-fade" style={{ "--d": "900ms" } as CSSVars}>
          {words.slice(2).join(" ")}
        </p>
      )}
      <div className="bk-draw bk-rule" style={{ "--d": "1000ms" } as CSSVars} />
      <p className="bk-small bk-fade" style={{ "--d": "1200ms" } as CSSVars}>
        {profile.role}
        {profile.roleLine ? ` — ${profile.roleLine}` : ""}
        <br />
        {profile.location}
      </p>
    </div>
  );
}

/** P1 — Foreword */
function PageForeword() {
  return (
    <div className="bk-pc">
      <p className="bk-kicker bk-fade" style={{ "--d": "200ms" } as CSSVars}>
        Prologue
      </p>
      <h2 className="bk-h">
        <Letters text="Foreword" start={300} step={70} />
      </h2>
      <div className="bk-draw bk-rule" style={{ "--d": "800ms" } as CSSVars} />
      <p className="bk-text bk-dropcap bk-fade" style={{ "--d": "900ms" } as CSSVars}>
        {profile.summary}
      </p>
      <Folio n={2} />
    </div>
  );
}

/** P2 — Contents (left) */
function PageContentsLeft() {
  return (
    <div className="bk-pc bk-center">
      <p className="bk-kicker bk-fade" style={{ "--d": "200ms" } as CSSVars}>
        Chapter by chapter
      </p>
      <h2 className="bk-h bk-huge">
        <Letters text="Contents" start={300} step={65} />
      </h2>
      <div className="bk-draw bk-rule" style={{ "--d": "900ms" } as CSSVars} />
      <p className="bk-small bk-fade" style={{ "--d": "1100ms" } as CSSVars}>
        A book that keeps growing.
        <br />
        New chapters are added as the work is.
      </p>
      <Folio n={3} />
    </div>
  );
}

const CHAPTERS: { num: string; title: string; spread: number | null }[] = [
  { num: "—", title: "Foreword", spread: 0 },
  { num: "I", title: "About", spread: null },
  { num: "II", title: "Selected Works", spread: 2 },
  { num: "III", title: "Craft", spread: null },
  { num: "IV", title: "Path", spread: null },
  { num: "V", title: "Index of Tools", spread: null },
  { num: "—", title: "Epilogue", spread: null },
];

/** P3 — Contents list */
function PageContentsRight({ goSpread }: { goSpread: (n: number) => void }) {
  return (
    <div className="bk-pc bk-vcenter">
      {CHAPTERS.map((c, i) => (
        <div key={c.title} className="bk-fade" style={{ "--d": `${300 + i * 90}ms` } as CSSVars}>
          <button type="button" className="bk-toc" disabled={c.spread === null} onClick={() => c.spread !== null && goSpread(c.spread)}>
            <span className="num">{c.num}</span>
            <span className="ttl">{c.title}</span>
            <span className="pg">{c.spread === null ? "soon" : `p. ${c.spread * 2 + 1}`}</span>
          </button>
        </div>
      ))}
      <Folio n={4} />
    </div>
  );
}

/** P4 — Works (left): chapter title + preview of the hovered project */
function PageWorksLeft({ hover }: { hover: number | null }) {
  const [broken, setBroken] = useState<string | null>(null);
  const p = hover !== null ? projects[hover] : null;
  const cover = p ? p.images?.[0] ?? p.videos[0]?.poster : undefined;
  const showImg = !!cover && broken !== cover;
  return (
    <div className="bk-pc">
      <p className="bk-kicker bk-fade" style={{ "--d": "200ms", fontStyle: "italic" } as CSSVars}>
        Chapter II
      </p>
      <h2 className="bk-h">
        <Letters text="Selected" start={300} step={60} />
        <br />
        <Letters text="Works" start={620} step={60} />
      </h2>
      <p className="bk-small bk-fade" style={{ "--d": "1000ms", textAlign: "left" } as CSSVars}>
        {projects.length} projects, each its own short chapter. Hover a title to leaf through it, click to open.
      </p>
      <div className="bk-plate bk-fade" style={{ "--d": "1200ms" } as CSSVars} data-on={hover !== null}>
        {p ? (
          <>
            {showImg ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={cover} src={cover} alt="" onError={() => setBroken(cover ?? null)} />
            ) : (
              <span className="bk-plate-i">{initialsOf(p.title)}</span>
            )}
            {p.technologies.length > 0 && <span className="bk-plate-tag">{p.technologies.slice(0, 3).join(" · ")}</span>}
          </>
        ) : (
          <span className="bk-plate-empty">Plate</span>
        )}
      </div>
      <Folio n={5} />
    </div>
  );
}

/** P5 — Works list */
function PageWorksRight({ onHover }: { onHover: (i: number | null) => void }) {
  const { open } = useMediaModal();
  const act = (i: number) => {
    const p = projects[i];
    if (p.videos.length) {
      open(
        p.videos.map((v) => ({ type: "video" as const, title: v.title, src: v.src, poster: v.poster })),
        0,
        p.title
      );
    } else if (p.liveDemo) {
      window.open(p.liveDemo, "_blank", "noopener,noreferrer");
    } else if (p.github) {
      window.open(p.github, "_blank", "noopener,noreferrer");
    }
  };
  return (
    <div className="bk-pc bk-vcenter">
      <div className="bk-works" onMouseLeave={() => onHover(null)}>
        {projects.map((p, i) => (
          <div key={p.id} className="bk-fade" style={{ "--d": `${250 + i * 60}ms` } as CSSVars}>
            <button
              type="button"
              className="bk-row"
              onMouseEnter={() => onHover(i)}
              onFocus={() => onHover(i)}
              onBlur={() => onHover(null)}
              onClick={() => act(i)}
            >
              <span className="i">{String(i + 1).padStart(2, "0")}</span>
              <span className="t">{p.title}</span>
              <span className="c">{p.category}</span>
            </button>
          </div>
        ))}
      </div>
      <Folio n={6} />
    </div>
  );
}

/** P6 — what is still being written (honest placeholder, no invented content) */
function PageNext() {
  return (
    <div className="bk-pc bk-center">
      <p className="bk-kicker bk-fade" style={{ "--d": "200ms" } as CSSVars}>
        In the writing
      </p>
      <h2 className="bk-h">
        <Letters text="Next chapters" start={300} step={50} />
      </h2>
      <div className="bk-draw bk-rule" style={{ "--d": "900ms" } as CSSVars} />
      <p className="bk-list bk-fade" style={{ "--d": "1100ms" } as CSSVars}>
        About
        <br />
        Craft
        <br />
        Path
        <br />
        Index of Tools
        <br />
        Epilogue
      </p>
      <Folio n={7} />
    </div>
  );
}

/** P7 — last page */
function PageEnd() {
  return (
    <div className="bk-pc bk-center">
      <p className="bk-ornament bk-fade" style={{ "--d": "300ms" } as CSSVars}>
        ✦
      </p>
      <p className="bk-small bk-fade" style={{ "--d": "600ms" } as CSSVars}>
        Vol. I — to be continued.
      </p>
      <a className="bk-cv bk-fade" style={{ "--d": "900ms" } as CSSVars} href={profile.cv} download>
        Download my CV ↓
      </a>
      <Folio n={8} />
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
        const i = k * 2 + (side === "l" ? 0 : 1); // global index, deterministic
        const tone = SPINE_TONES[(i * 3 + (side === "l" ? 0 : 2)) % SPINE_TONES.length];
        const h = 46 + ((i * 37) % 30);
        const w = 34 + ((i * 13) % 16);
        const lean = k === list.length - 1 ? (side === "l" ? 7 : -7) : 0;
        // books arrive from the outside in, left and right taking turns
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
        <button type="button" className="bk-cover" onClick={onOpen} aria-label="Open the book" tabIndex={state === "closed" ? 0 : -1}>
          <span className="bk-ct">The Living Book · Vol. I</span>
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

const TABS: { label: string; spread: number }[] = [
  { label: "Foreword", spread: 0 },
  { label: "Contents", spread: 1 },
  { label: "Works", spread: 2 },
  { label: "Next", spread: 3 },
];

type Stage = "closed" | "opening" | "flurry" | "ready";

/* ----------------------------- the book ----------------------------- */

export default function BookExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>("closed");
  const [spread, setSpread] = useState(0);
  const [prev, setPrev] = useState(0);
  const [fl, setFl] = useState<boolean[]>(() => Array(TOT).fill(false)); // flipped state during the riffle
  const [s0, setS0] = useState(0.8);
  const [mobile, setMobile] = useState(false);
  const [hover, setHover] = useState<number | null>(null);

  const stageRef = useRef<Stage>("closed");
  const spreadRef = useRef(0);
  const lockUntil = useRef(0);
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

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const upd = () => setMobile(mq.matches);
    upd();
    mq.addEventListener("change", upd);
    return () => mq.removeEventListener("change", upd);
  }, []);

  const pageCount = mobile ? SPREADS * 2 : SPREADS; // phones step page by page
  const maxIdx = pageCount - 1;

  const finish = useCallback(() => {
    clearTimers();
    setFl(Array(TOT).fill(false));
    setStageBoth("ready");
  }, []);

  /** closed -> opening -> (riffle) -> ready on the first page */
  const openBook = useCallback(() => {
    if (stageRef.current !== "closed") return;
    const vh = window.innerHeight;
    const bh = Math.min(vh * 0.68, 700);
    const ph = Math.min(vh * 0.84, 780);
    setS0(bh / ph);
    setStageBoth("opening");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    later(() => {
      if (mobile || reduce) {
        finish();
        return;
      }
      setStageBoth("flurry");
      // a run of blank pages turns one after another…
      for (let j = 0; j < TOT; j++) later(() => setFl((f) => f.map((v, k) => (k === j ? true : v))), 650 + j * 120);
      // …then the whole stack turns back to the first page
      const back = 650 + TOT * 120 + 350;
      for (let j = TOT - 1; j >= 0; j--) later(() => setFl((f) => f.map((v, k) => (k === j ? false : v))), back + (TOT - 1 - j) * 120);
      later(finish, back + TOT * 120 + FLIP_MS);
    }, 1500);
  }, [finish, mobile]);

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
      lockUntil.current = performance.now() + FLIP_MS + 150 * Math.max(0, Math.abs(next - cur) - 1);
      try {
        history.replaceState(null, "", `#p${next + 1}`);
      } catch {
        /* ignore */
      }
    },
    [finish, maxIdx, openBook]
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

  // phones: spread counter is a page counter, so clamp when the layout changes
  useEffect(() => {
    if (spreadRef.current > maxIdx) {
      spreadRef.current = maxIdx;
      setSpread(maxIdx);
    }
  }, [maxIdx]);

  useEffect(() => {
    const modalOpen = () => document.body.classList.contains("modal-open");

    const onWheel = (e: WheelEvent) => {
      if (modalOpen() || Math.abs(e.deltaY) < 14) return;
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
      if (modalOpen()) return;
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
      if (modalOpen() || performance.now() < lockUntil.current) return;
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

  const goSpread = useCallback((n: number) => goTo(mobile ? n * 2 : n), [goTo, mobile]);

  const pages: React.ReactNode[] = [
    <PageEndpaper key="p0" />,
    <PageForeword key="p1" />,
    <PageContentsLeft key="p2" />,
    <PageContentsRight key="p3" goSpread={goSpread} />,
    <PageWorksLeft key="p4" hover={hover} />,
    <PageWorksRight key="p5" onHover={setHover} />,
    <PageNext key="p6" />,
    <PageEnd key="p7" />,
  ];

  const ready = stage === "ready";
  const sceneState = stage === "closed" ? "closed" : stage === "opening" ? "opening" : "gone";

  /** is page i on the settled spread? (drives the writing-in animation) */
  const faceOn = (i: number) => {
    if (stage === "flurry") return "blank";
    if (!ready) return "false";
    return mobile ? (i === spread ? "true" : "false") : i === spread * 2 || i === spread * 2 + 1 ? "true" : "false";
  };

  const flipped = (j: number) => (ready ? j < spread : fl[j]);
  // turns that cross several leaves ripple one after another
  const delayFor = (j: number) => {
    if (!ready) return 0;
    if (spread > prev) return Math.max(0, j - prev) * 150;
    return Math.max(0, prev - 1 - j) * 150;
  };

  const folioText = mobile
    ? `${String(spread + 1).padStart(2, "0")} / ${String(pageCount).padStart(2, "0")}`
    : `${String(spread * 2 + 1).padStart(2, "0")}–${String(spread * 2 + 2).padStart(2, "0")}`;

  return (
    <div ref={rootRef} className="bk-root">
      <ClosedBook state={sceneState} onOpen={openBook} />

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
              <div className="bk-face" data-on={faceOn(7)} data-side="r">
                {pages[7]}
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
            {TABS.map((t) => (
              <button key={t.label} type="button" className="bk-tab" data-on={spread === t.spread} data-i={TABS.indexOf(t)} onClick={() => goTo(t.spread)}>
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

      <div className="bk-hud" data-open={ready}>
        <div className="top bk-mono">
          <span className="brand">The Living Book · Vol. I</span>
          <span className="links">
            <button type="button" onClick={() => goSpread(1)}>
              Contents
            </button>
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
    </div>
  );
}