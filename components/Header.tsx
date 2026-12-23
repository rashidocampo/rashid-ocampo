"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { NavItem } from "@/lib/site";
import { Search } from "./Icons";

export default function Header({ name, items, logoEnabled, logoImage }: { name: string; items: NavItem[]; logoEnabled: boolean; logoImage: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // On the home page the header floats, transparent, over the full-screen video hero,
  // and turns into a navy glass bar once the hero has scrolled away (as on almaqbaraproject.com).
  // Decided in the browser: the header is pre-rendered once for every page, so it
  // can't know on the server which page carries the hero.
  const [overlay, setOverlay] = useState(false);
  useLayoutEffect(() => setOverlay(!!document.querySelector("[data-main-hero]")), [pathname]);
  // Fade only on scroll; the first switch into the floating style happens at once.
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setAnimate(true)); });
    return () => cancelAnimationFrame(id);
  }, []);
  const [pastHero, setPastHero] = useState(false);
  // Read the path after hydration too, so the active link is right on pre-rendered pages.
  const [livePath, setLivePath] = useState("");
  useLayoutEffect(() => setLivePath(pathname), [pathname]);
  const section = livePath.startsWith("/tag") ? "/blog" : livePath;
  const isActive = (href: string) => (href === "/" ? section === "/" : section === href || section.startsWith(href + "/"));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      const hero = document.querySelector<HTMLElement>("[data-main-hero]");
      setPastHero(hero ? hero.getBoundingClientRect().bottom < 120 : true);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);
  const glass = overlay && (pastHero || open);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  // Simple text links with one thin bar that glides to whichever link is hovered,
  // and rests under the current page.
  const navRef = useRef<HTMLElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  const placeBar = (el: HTMLElement | null) => {
    const nav = navRef.current;
    if (!nav || !el) return setBar(null);
    const n = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    setBar({ left: r.left - n.left, width: r.width });
  };
  const restBar = () => placeBar(navRef.current?.querySelector<HTMLElement>('a[aria-current="page"]') ?? null);
  useEffect(() => {
    restBar();
    window.addEventListener("resize", restBar);
    return () => window.removeEventListener("resize", restBar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livePath, overlay]);

  // Home: invisible while the video plays; slides in once the hero has scrolled away.
  const hidden = overlay && !glass;
  const dark = overlay;

  return (
    <>
    <header
      inert={hidden || undefined}
      className={`top-0 z-50 ${animate ? "transition-[background-color,box-shadow,opacity,transform] duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]" : ""} ${
        overlay
          ? `fixed inset-x-0 bg-navy-950/85 text-paper shadow-[0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-md ${hidden ? "pointer-events-none -translate-y-full opacity-0" : "translate-y-0 opacity-100"}`
          : `sticky bg-paper/90 text-navy-950 backdrop-blur-md ${scrolled ? "shadow-[0_10px_30px_-20px_rgb(16_31_56/0.5)]" : ""}`
      }`}
    >
      <div className="wrap flex h-14 min-w-0 items-center justify-between gap-3 sm:h-16">
        <Link href="/" className="flex min-w-0 items-center gap-2 overflow-hidden">
          {logoEnabled && <Image
            src={logoImage || "/ro-mark.svg"}
            alt=""
            width={28}
            height={28}
            className="size-7 shrink-0"
            unoptimized
          />}
          <span dir="auto" className="block min-w-0 truncate whitespace-nowrap text-[0.95rem] font-semibold tracking-[-0.01em] sm:text-base">{name}</span>
        </Link>

        <nav ref={navRef} aria-label="Main" className="relative hidden items-center gap-7 md:flex" onMouseLeave={restBar}>
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              aria-current={isActive(it.href) ? "page" : undefined}
              onMouseEnter={(e) => placeBar(e.currentTarget)}
              onFocus={(e) => placeBar(e.currentTarget)}
              className={`py-2 text-[0.9375rem] transition-colors duration-300 ${
                isActive(it.href) ? (dark ? "text-paper" : "text-navy-950") : dark ? "text-paper/65 hover:text-paper" : "text-navy-950/60 hover:text-navy-950"
              }`}
            >
              {it.label}
            </Link>
          ))}
          <Link
            href="/blog"
            aria-label="Search posts"
            onMouseEnter={(e) => placeBar(e.currentTarget)}
            className={`py-2 transition-colors duration-300 ${dark ? "text-paper/65 hover:text-paper" : "text-navy-950/60 hover:text-navy-950"}`}
          >
            <Search className="h-[1.15rem] w-[1.15rem]" />
          </Link>
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-0 h-[2px] rounded-full bg-royal transition-[left,width,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ left: bar?.left ?? 0, width: bar?.width ?? 0, opacity: bar ? 1 : 0 }}
          />
        </nav>

        <button type="button" className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-sm md:hidden" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
          <span aria-hidden className="relative block h-3 w-5">
            <span className={`absolute inset-x-0 top-0 h-[1.5px] ${dark ? "bg-paper" : "bg-navy-900"} transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${open ? "translate-y-[5.5px] rotate-45" : ""}`} />
            <span className={`absolute inset-x-0 bottom-0 h-[1.5px] ${dark ? "bg-paper" : "bg-navy-900"} transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>

    </header>
      {open && (
        <nav id="site-menu" aria-label="Menu" className="fixed inset-x-0 bottom-0 top-14 sm:top-16 z-50 overflow-y-auto bg-paper md:hidden">
          <ul className="wrap py-4">
            {items.map((it, i) => (
              <li key={it.href} className="rise hairline border-b" style={{ "--i": i } as React.CSSProperties}>
                <Link href={it.href} onClick={() => setOpen(false)} aria-current={isActive(it.href) ? "page" : undefined} className={`flex min-h-14 items-center py-3 text-xl font-medium leading-none ${isActive(it.href) ? "text-royal" : ""}`}>
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
