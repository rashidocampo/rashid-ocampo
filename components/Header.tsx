"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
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
  const clear = overlay && !glass;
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

  return (
    <>
    <header
      className={`top-0 z-50 ${animate ? "transition-[background-color,box-shadow,backdrop-filter,color] duration-500" : ""} ${
        overlay
          ? `fixed inset-x-0 text-paper ${glass ? "bg-navy-950/85 shadow-[0_1px_0_rgb(255_255_255/0.06)] backdrop-blur-md" : "bg-transparent"}`
          : `sticky bg-paper/90 backdrop-blur-md ${scrolled ? "shadow-[0_10px_30px_-20px_rgb(16_31_56/0.5)]" : ""}`
      }`}
      style={clear ? { textShadow: "0 1px 12px rgb(16 31 56 / 0.45)" } : undefined}
    >
      <div className="wrap flex h-16 min-w-0 items-center justify-between gap-2 sm:h-[4.75rem] sm:gap-4">
        <Link href="/" className="group flex min-w-0 flex-1 items-center gap-2 overflow-hidden sm:gap-2.5">
          {logoEnabled && <Image
            src={logoImage || "/ro-mark.svg"}
            alt=""
            width={36}
            height={36}
            className="size-8 shrink-0 sm:size-9"
            unoptimized
          />}
          <span className="flex min-w-0 flex-1 items-center">
            <span dir="auto" className="font-display block min-w-0 truncate whitespace-nowrap text-[clamp(0.95rem,4.1vw,1.25rem)] font-semibold leading-tight sm:text-[1.875rem]">{name}</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {items.map((it) => (
            <Link
              key={it.href}
              href={it.href}
              aria-current={isActive(it.href) ? "page" : undefined}
              className={`flex min-h-9 items-center rounded-full px-4 text-base transition-colors duration-300 ${
                isActive(it.href) ? "bg-royal text-white" : overlay ? "text-paper/85 hover:bg-white/12 hover:text-white" : "hover:bg-royal/12 hover:text-royal"
              }`}
            >
              {it.label}
            </Link>
          ))}
          <Link href="/blog" aria-label="Search posts" className={`ms-3 flex h-10 w-10 items-center justify-center rounded-full transition duration-300 ${overlay ? "hover:bg-white/12" : "hover:bg-royal/12 hover:text-royal"}`}>
            <Search className="h-6 w-6" />
          </Link>
        </nav>

        <button type="button" className="flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-sm md:hidden" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}
          <span aria-hidden className="relative block h-3 w-5">
            <span className={`absolute inset-x-0 top-0 h-[1.5px] ${overlay ? "bg-paper" : "bg-navy-900"} transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${open ? "translate-y-[5.5px] rotate-45" : ""}`} />
            <span className={`absolute inset-x-0 bottom-0 h-[1.5px] ${overlay ? "bg-paper" : "bg-navy-900"} transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${open ? "-translate-y-[5px] -rotate-45" : ""}`} />
          </span>
        </button>
      </div>

    </header>
      {open && (
        <nav id="site-menu" aria-label="Menu" className="fixed inset-x-0 bottom-0 top-16 sm:top-[4.75rem] z-50 overflow-y-auto bg-paper md:hidden">
          <ul className="wrap py-4">
            {items.map((it, i) => (
              <li key={it.href} className="rise hairline border-b" style={{ "--i": i } as React.CSSProperties}>
                <Link href={it.href} onClick={() => setOpen(false)} aria-current={isActive(it.href) ? "page" : undefined} className={`font-display flex min-h-14 items-center py-3 text-[1.65rem] sm:min-h-16 sm:text-[2.25rem] leading-none ${isActive(it.href) ? "text-royal" : ""}`}>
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
