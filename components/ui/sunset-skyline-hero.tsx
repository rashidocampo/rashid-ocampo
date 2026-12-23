"use client";

import { useEffect, useRef, useState } from "react";

// ─────────────────────────────────────────────────────────────
// SCROLL-SCRUB VIDEO HERO
// Adapted from "Sunset Skyline Hero" by @gughigug on 21st.dev
// (https://21st.dev/@gughigug/components/sunset-skyline-hero).
//
// Scrolling plays the footage forward and back. When the clip reaches
// its last frame, the name composes in and a cutout of the coastline
// (pixel-aligned with that frame) fades in on top, so the land and
// palms sit in front of the lettering. Then the page carries on.
//
// Unlike the original, this pins with position: sticky instead of
// freezing <body>, so the page never gets stuck, keyboard and touch
// scrolling work natively, and the site's header stays in place.
// ─────────────────────────────────────────────────────────────

export interface HeroLine {
  eyebrow?: string;
  text: string | string[];
}

export interface ScrollVideoHeroProps {
  videoSrc: string;
  /** Smaller encode for phones; falls back to videoSrc. */
  mobileVideoSrc?: string;
  poster?: string;
  /** Transparent PNG/WebP of the foreground, cropped identically to the video's last frame. */
  cutoutSrc?: string;
  /** Centered lines that take turns over the footage as it plays. A list of words is shown as "a · b · c". */
  lines?: HeroLine[];
  /** Name that composes in behind the cutout at the end. */
  brandMark: string;
  /** Small line under the name. */
  subline?: string;
  scrollHint?: string;
  /** Scroll distance (px) needed to play the whole clip. */
  scrubDistance?: number;
  /** Horizontal anchor (%) when the frame is cropped, as on phones. */
  objectX?: number;
  /** Anchor the frame pans to over the clip's last stretch, so the landing shot stays in view on phones. */
  landingX?: number;
  /** Full clip with sound, opened from a "Watch" button that appears with the name. */
  watchSrc?: string;
  watchPoster?: string;
  watchLabel?: string;
}

// Progress breakpoints: the clip plays over the first 78% of the scroll,
// the last part is spent on the reveal.
const VIDEO_END = 0.78;
const LINES_END = 0.74;
const TEXT_START = 0.8;
const TEXT_END = 0.93;
const CUTOUT_START = 0.85;
const CUTOUT_END = 0.96;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export default function ScrollVideoHero({
  videoSrc,
  mobileVideoSrc,
  poster,
  cutoutSrc,
  lines = [],
  brandMark,
  subline,
  scrollHint = "SCROLL",
  scrubDistance = 3200,
  objectX = 50,
  landingX = 50,
  watchSrc,
  watchPoster,
  watchLabel = "Watch with sound",
}: ScrollVideoHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hintRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const cutoutRef = useRef<HTMLImageElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const footScrimRef = useRef<HTMLDivElement>(null);
  const watchRef = useRef<HTMLButtonElement>(null);
  const [watching, setWatching] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!video || !section || !sticky) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(reduceMotion);

    // Pick one file so phones never download the big one.
    const small = window.matchMedia("(max-width: 768px)").matches;
    const src = small && mobileVideoSrc ? mobileVideoSrc : videoSrc;
    if (video.getAttribute("src") !== src) video.src = src;

    let duration = 0;
    let raf = 0;
    let running = false;
    let target = 0;
    let current = 0;
    let seeking = false;
    let pending: number | null = null;

    const apply = (p: number) => {
      if (duration > 0) {
        const t = clamp(p / VIDEO_END, 0, 1) * duration;
        // Seek one step at a time; keep only the latest request while a seek is in flight.
        if (seeking) pending = t;
        else if (Math.abs(video.currentTime - t) > 0.01) {
          seeking = true;
          video.currentTime = t;
        }
      }
      // The landing shot sits off-centre: on cropped (portrait) screens, pan to keep it in view.
      const vt = clamp(p / VIDEO_END, 0, 1);
      const k = clamp((vt - 0.86) / 0.12, 0, 1);
      video.style.objectPosition = `${objectX + (landingX - objectX) * k}% 50%`;
      // Lines share the video's span of the scroll: each blurs in, holds, then blurs out
      // as the next arrives. The first is already showing when the page opens.
      const n = lineRefs.current.length;
      lineRefs.current.forEach((el, i) => {
        if (!el) return;
        const slot = LINES_END / n;
        const a = i * slot;
        const b = a + slot;
        const fade = slot * 0.28;
        const fadeIn = i === 0 ? 1 : clamp((p - a) / fade, 0, 1);
        const fadeOut = 1 - clamp((p - (b - fade)) / fade, 0, 1);
        const t = Math.min(fadeIn, fadeOut);
        const leaving = p > b - fade;
        el.style.opacity = String(t);
        el.style.visibility = t < 0.01 ? "hidden" : "visible";
        el.style.transform = `translateY(${(1 - t) * (leaving ? -28 : 28)}px) scale(${0.97 + t * 0.03})`;
        el.style.filter = `blur(${(1 - t) * 12}px)`;
        el.style.letterSpacing = `${(1 - t) * 0.12}em`;
      });
      // A soft shade behind the centre keeps the lines readable; it hands over to a shade along the
      // bottom where the name lands, so the face in the final shot stays clear.
      if (scrimRef.current) scrimRef.current.style.opacity = String(1 - clamp((p - (LINES_END - 0.02)) / 0.06, 0, 1));
      if (footScrimRef.current) footScrimRef.current.style.opacity = String(clamp((p - (TEXT_START - 0.04)) / 0.1, 0, 1));
      if (hintRef.current) hintRef.current.style.opacity = p > 0.01 ? "0" : "1";
      if (brandRef.current) {
        const t = clamp((p - TEXT_START) / (TEXT_END - TEXT_START), 0, 1);
        const s = brandRef.current.style;
        s.opacity = String(t);
        s.transform = `translateY(${(1 - t) * 16}px) scale(${0.98 + t * 0.02})`;
        s.filter = `blur(${(1 - t) * 6}px)`;
        s.letterSpacing = `${(1 - t) * 0.25}em`;
        if (watchRef.current) watchRef.current.style.visibility = t > 0.6 ? "visible" : "hidden";
      }
      if (cutoutRef.current) {
        cutoutRef.current.style.opacity = String(clamp((p - CUTOUT_START) / (CUTOUT_END - CUTOUT_START), 0, 1));
      }
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };

    const onLoaded = () => {
      duration = video.duration || 0;
      setReady(true);
      apply(reduceMotion ? 1 : current);
    };
    const onSeeked = () => {
      seeking = false;
      if (pending !== null) {
        const t = pending;
        pending = null;
        seeking = true;
        video.currentTime = t;
      }
    };
    video.addEventListener("loadeddata", onLoaded);
    video.addEventListener("seeked", onSeeked);
    if (video.readyState >= 2) onLoaded();

    if (reduceMotion) {
      apply(1);
      return () => {
        video.removeEventListener("loadeddata", onLoaded);
        video.removeEventListener("seeked", onSeeked);
      };
    }

    // iOS Safari only buffers a video after a play() call.
    const unlock = () => {
      video.play().then(() => video.pause()).catch(() => {});
    };
    window.addEventListener("touchstart", unlock, { once: true, passive: true });

    const measure = () => {
      const rect = section.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const span = section.offsetHeight - sticky.offsetHeight;
      target = span > 0 ? clamp((top - rect.top) / span, 0, 1) : 0;
    };

    const frame = () => {
      current += (target - current) * 0.18;
      if (Math.abs(target - current) < 0.0005) current = target;
      apply(current);
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // Only animate while the hero is on screen.
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(section);

    measure();
    current = target;
    apply(current);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      io.disconnect();
      stop();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
      window.removeEventListener("touchstart", unlock);
      video.removeEventListener("loadeddata", onLoaded);
      video.removeEventListener("seeked", onSeeked);
    };
  }, [videoSrc, mobileVideoSrc, objectX, landingX]);

  useEffect(() => {
    if (!watching) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setWatching(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [watching]);

  const fill: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: `${objectX}% 50%` };

  // Sized to the large viewport (lvh): on phones the address bar collapses while scrolling,
  // and a small-viewport height would leave a strip of page showing under the video.
  return (
    <section
      ref={sectionRef}
      aria-label={brandMark}
      data-main-hero
      className="relative bg-navy-950"
      style={{ height: reduced ? undefined : `calc(100lvh + ${scrubDistance}px)` }}
    >
      <div
        ref={stickyRef}
        className="sticky top-0 h-lvh overflow-hidden bg-navy-950"
      >
        <video
          ref={videoRef}
          poster={poster}
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          style={fill}
          data-ready={ready || undefined}
        />

        {/* The name: above the video, below the cutout, so the coast sits in front of it. */}
        <div
          ref={brandRef}
          className="pointer-events-none absolute inset-0 z-[4] flex flex-col items-center justify-end px-[6%] pb-[14svh] text-center"
          style={{ opacity: 0 }}
        >
          <h1
            dir="auto"
            className="font-display block max-w-[22ch] text-balance text-paper text-[clamp(1.9rem,6.4vw,2.6rem)] leading-[1.08] sm:max-w-[26ch] sm:text-[clamp(2.4rem,4.4vw,4.4rem)]"
            style={{
              fontWeight: "var(--display-weight, 700)" as React.CSSProperties["fontWeight"],
              letterSpacing: "-0.015em",
              textShadow: "0 2px 6px rgb(16 31 56 / 0.55), 0 8px 40px rgb(16 31 56 / 0.6)",
            }}
          >
            {brandMark}
          </h1>
          {subline && (
            <span dir="auto" className="font-display mt-3 block text-paper/90 text-[clamp(1.9rem,6.4vw,2.6rem)] leading-[1.08] sm:text-[clamp(2.4rem,4.4vw,4.4rem)]" style={{ fontWeight: "var(--display-weight, 700)" as React.CSSProperties["fontWeight"], letterSpacing: "-0.015em", textShadow: "0 2px 6px rgb(16 31 56 / 0.55), 0 8px 40px rgb(16 31 56 / 0.6)" }}>
              {subline}
            </span>
          )}
          {watchSrc && (
            <button
              ref={watchRef}
              type="button"
              onClick={() => setWatching(true)}
              className="pointer-events-auto mt-7 inline-flex items-center gap-3 rounded-full bg-paper/95 py-2.5 pe-6 ps-2.5 text-[0.95rem] font-semibold text-navy-950 shadow-[0_10px_40px_-12px_rgb(16_31_56/0.6)] transition-transform duration-300 hover:scale-[1.04] active:scale-[0.98]"
              style={{ visibility: "hidden" }}
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-royal text-white">
                <svg viewBox="0 0 16 16" className="ms-0.5 size-3.5" fill="currentColor" aria-hidden><path d="M4 2.5v11l9-5.5z" /></svg>
              </span>
              {watchLabel}
            </button>
          )}
        </div>

        {cutoutSrc && (
          // eslint-disable-next-line @next/next/no-img-element
          <img ref={cutoutRef} src={cutoutSrc} alt="" aria-hidden="true" className="pointer-events-none z-[2]" style={{ ...fill, opacity: 0 }} />
        )}

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[3]"
          style={{ background: "linear-gradient(180deg, rgb(16 31 56 / 0.35), rgb(16 31 56 / 0) 30%, rgb(16 31 56 / 0.1) 70%, rgb(16 31 56 / 0.5))" }}
        />

        <div
          ref={footScrimRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[3]"
          style={{ opacity: 0, background: "linear-gradient(180deg, transparent 40%, rgb(16 31 56 / 0.35) 62%, rgb(16 31 56 / 0.8) 100%)" }}
        />

        <div
          ref={scrimRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[3]"
          style={{ background: "radial-gradient(ellipse 70% 42% at 50% 52%, rgb(16 31 56 / 0.62), rgb(16 31 56 / 0.28) 55%, transparent 80%)" }}
        />

        {lines.map((line, i) => (
          <div
            key={i}
            ref={(el) => { lineRefs.current[i] = el; }}
            className="pointer-events-none absolute inset-0 z-[3] flex flex-col items-center justify-center px-[7%] text-center"
            style={{ opacity: i === 0 ? 1 : 0, visibility: i === 0 ? "visible" : "hidden" }}
            aria-hidden={i > 0 || undefined}
          >
            {line.eyebrow && (
              <span dir="auto" className="caps mb-5 block text-paper/85" style={{ letterSpacing: "0.38em", textShadow: "0 2px 18px rgb(16 31 56 / 0.6)" }}>
                {line.eyebrow}
              </span>
            )}
            <span
              dir="auto"
              className={`font-display block ${Array.isArray(line.text) ? "lg:max-w-none" : ""} max-w-[22ch] text-balance text-paper text-[clamp(1.9rem,6.4vw,2.6rem)] leading-[1.08] sm:max-w-[26ch] sm:text-[clamp(2.4rem,4.4vw,4.4rem)]`}
              style={{ fontWeight: "var(--display-weight, 700)" as React.CSSProperties["fontWeight"], letterSpacing: "-0.015em", textShadow: "0 2px 6px rgb(16 31 56 / 0.55), 0 8px 40px rgb(16 31 56 / 0.6)" }}
            >
              {Array.isArray(line.text) ? (
                // Phones stack the words; wider screens set them in one line with dots between.
                <span className="flex flex-col items-center gap-y-1 lg:flex-row lg:flex-nowrap lg:justify-center lg:gap-x-[0.45em] lg:text-[clamp(2rem,3.1vw,3.4rem)]">
                  {line.text.map((w, j) => (
                    <span key={j} className="inline-flex items-center gap-x-[0.45em] whitespace-nowrap">
                      {j > 0 && <span aria-hidden className="hidden h-[0.16em] w-[0.16em] rounded-full bg-paper/70 lg:inline-block" />}
                      {w}
                    </span>
                  ))}
                </span>
              ) : (
                line.text
              )}
            </span>
          </div>
        ))}

        {!reduced && (
          <div
            ref={hintRef}
            aria-hidden
            className="pointer-events-none absolute bottom-[calc(100lvh-100svh+clamp(20px,5svh,44px))] left-1/2 z-[4] flex -translate-x-1/2 flex-col items-center gap-2 text-paper/75 transition-opacity duration-500"
            style={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.3em" }}
          >
            <span>{scrollHint}</span>
            <svg width="14" height="18" viewBox="0 0 14 18" className="svh-bounce">
              <path d="M7 1 L7 17 M2 12 L7 17 L12 12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}

        <div aria-hidden className="absolute inset-x-0 bottom-0 z-[4] h-0.5 bg-paper/15">
          <div ref={barRef} className="h-full w-full origin-left bg-paper/90" style={{ transform: "scaleX(0)" }} />
        </div>

        <style>{`
          @keyframes svh-bounce { 0%,100% { transform: translateY(0); opacity: .5 } 50% { transform: translateY(5px); opacity: 1 } }
          .svh-bounce { animation: svh-bounce 1.6s ease-in-out infinite }
        `}</style>
      </div>
      {watching && watchSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={watchLabel}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-950/92 p-4 backdrop-blur-sm sm:p-10"
          onClick={(e) => e.target === e.currentTarget && setWatching(false)}
        >
          <button
            type="button"
            onClick={() => setWatching(false)}
            className="absolute end-4 top-4 rounded-full px-4 py-2 text-sm font-semibold text-paper/85 transition-colors hover:bg-white/10 hover:text-paper"
            autoFocus
          >
            Close ✕
          </button>
          <video src={watchSrc} poster={watchPoster} controls autoPlay playsInline className="max-h-full w-full max-w-5xl rounded-xl bg-black shadow-2xl" />
        </div>
      )}
    </section>
  );
}
