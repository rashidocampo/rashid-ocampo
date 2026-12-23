import Link from "next/link";
import HalftoneWordmarkFooter, { type FooterColumn } from "@/components/ui/halftone-wordmark-footer";
import { getPages, getSettings } from "@/lib/data";
import { buildNav, DEFAULT_THEME, siteFont } from "@/lib/site";
import { Arrow } from "./Icons";

export default async function Footer() {
  const [st, pages] = await Promise.all([getSettings(), getPages()]);
  const font = siteFont(st.headlineFont);
  const accent = /^#[0-9a-f]{6}$/i.test(st.themeColor ?? "") ? st.themeColor : DEFAULT_THEME;
  const socials = [
    ["YouTube", st.socialYoutube],
    ["Facebook", st.socialFacebook],
    ["Instagram", st.socialInstagram],
    ["TikTok", st.socialTiktok],
    ["LinkedIn", st.socialLinkedin],
    ["GitHub", st.socialGithub],
  ].filter(([, href]) => href?.trim()).map(([label, href]) => ({ label, href }));
  const columns: FooterColumn[] = [
    { title: "Explore", links: buildNav(st, pages).filter((n) => n.href !== "/contact").map((n) => ({ label: n.label, href: n.href })) },
    ...(socials.length ? [{ title: "Follow", links: socials }] : []),
    { title: "Contact", links: [{ label: st.footerButton2Label || "Get in Touch", href: st.footerButton2Link || "/contact" }] },
  ];
  return (
    <footer className="mt-auto shrink-0 bg-[var(--color-navy-950)]">
      {/* Stay connected, over a misty mountain range in the accent colour */}
      <section className="relative isolate -mt-10 overflow-hidden rounded-t-[50%_2.5rem] bg-gradient-to-b from-paper to-paper-2 sm:-mt-14 sm:rounded-t-[50%_3.5rem]">
        <div className="wrap relative z-10 flex flex-col gap-6 pb-[max(12rem,16vw)] pt-20 sm:pt-24 lg:flex-row lg:items-center lg:gap-9">
          <h2 dir="auto" className="font-display text-[2.5rem] italic leading-none sm:text-[2.75rem] lg:whitespace-nowrap" data-reveal>{st.footerHeading}</h2>
          <p dir="auto" className="max-w-sm leading-snug lg:border-s-2 lg:border-royal/60 lg:ps-7" data-reveal>{st.footerText}</p>
          <div className="flex flex-wrap gap-3 lg:ms-auto lg:flex-nowrap" data-reveal>
            {st.footerButton1Label && (
              <Link href={st.footerButton1Link || "/blog"} className="btn btn-line bg-paper/70">
                {st.footerButton1Label}
              </Link>
            )}
            {st.footerButton2Label && (
              <Link href={st.footerButton2Link || "/contact"} className="btn btn-accent" data-magnetic>
                {st.footerButton2Label} <Arrow className="arrow h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
        {/* Admin-uploaded footer image takes priority; original mountains are the fallback. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={st.footerImage?.trim() || "/footer-mountains-reference.svg"}
          alt=""
          loading="lazy"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[clamp(18rem,42vw,36rem)] w-full object-cover object-center [mask-image:linear-gradient(to_bottom,transparent_0%,transparent_18%,black_85%)]"
        />
      </section>

      {/* Bottom: the name printed huge in halftone dots that part around the pointer */}
      <div className="pb-[env(safe-area-inset-bottom)]">
        <HalftoneWordmarkFooter
          wordmark={(st.siteName || "Rashid Ocampo").toLowerCase()}
          label={st.siteName}
          meta={`© ${st.siteName}. ${st.copyright}`.trim()}
          columns={columns}
          palette={{ background: "#101f38", ink: "#fbf9f4", warm: accent }}
          fontFamily={font.family}
          fontWeight={800}
          monoFamily={font.family}
          dotGap={4}
          crop={0.12}
          grain={0.4}
          height="clamp(19rem, 30vw, 26rem)"
        />
      </div>
    </footer>
  );
}
