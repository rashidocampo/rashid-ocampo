import type { Metadata } from "next";
import Link from "next/link";
import Carousel from "@/components/Carousel";
import FeaturedVideos from "@/components/FeaturedVideos";
import { Arrow, TagIcon } from "@/components/Icons";
import JsonLd from "@/components/JsonLd";
import HomeEditorialPost from "@/components/HomeEditorialPost";
import SplitText from "@/components/SplitText";
import ScrollVideoHero from "@/components/ui/sunset-skyline-hero";
import { getPosts, getSettings, getTags } from "@/lib/data";
import { defaultSettings, SITE_URL, youtubeId } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const st = await getSettings();
  const title = st.ogTitle?.trim() || defaultSettings.ogTitle;
  const description = st.ogDescription?.trim() || defaultSettings.ogDescription;
  const url = st.ogImage || defaultSettings.ogImage;
  const image = { url, alt: `${title} — ${description}` };
  return {
    alternates: { canonical: "/" },
    openGraph: { type: "website", siteName: st.siteName, locale: "en_US", title, description, url: "/", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function Home() {
  const [st, tags, allPosts] = await Promise.all([getSettings(), getTags(), getPosts()]);
  const topics = tags.filter((t) => t.show_on_home);
  const videos = [
    { id: youtubeId(st.youtubeUrl), title: st.videoTitle, blurb: st.videoBlurb },
    { id: youtubeId(st.youtubeUrl2), title: st.videoTitle2, blurb: st.videoBlurb2 },
    { id: youtubeId(st.youtubeUrl3), title: st.videoTitle3, blurb: st.videoBlurb3 },
    { id: youtubeId(st.youtubeUrl4), title: st.videoTitle4, blurb: st.videoBlurb4 },
  ].filter((v) => v.id);
  const posts = allPosts.filter((p) => p.show_on_home !== false).slice(0, 12);

  return (
    <>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "WebSite", name: st.siteName, url: SITE_URL, description: st.description, inLanguage: "en" },
          { "@context": "https://schema.org", "@type": "Person", name: st.siteName, url: SITE_URL, description: st.description, image: new URL(st.heroImage, SITE_URL).href },
        ]}
      />
      {/* Opening: scrolling plays the Blue Lagoon flyover, which lands on Rashid on the beach; then his name and a Watch button */}
      <ScrollVideoHero
        videoSrc="/videos/blue-lagoon-hero.mp4"
        mobileVideoSrc="/videos/blue-lagoon-hero-mobile.mp4"
        poster="/images/blue-lagoon-poster.webp"
        landingX={74}
        watchSrc="/videos/rashid-blue-lagoon-talk.mp4"
        watchPoster="/images/rashid-blue-lagoon-talk.webp"
        lines={[
          { text: "What are you really searching for?" },
          { text: "I asked the same question. Islam answered." },
          { text: ["Dā‘ī", "Writer", "Motivational Speaker", "Traveler"] },
        ]}
        brandMark={st.heroTitle || st.siteName}
        subline={st.tagline}
      />

      {/* Featured video */}
      <section className="pt-14 sm:pt-20">
        <div className="wrap">
          <FeaturedVideos label={st.featuredLabel} videos={videos.length ? videos : [{ id: "", title: st.videoTitle, blurb: st.videoBlurb }]} />
        </div>
      </section>

      {/* Topics */}
      {topics.length > 0 && (
        <section className="pt-7">
          <div className="wrap">
            <ul className="panel grid grid-cols-2 gap-y-2 px-3 py-5 lg:flex lg:px-6" data-reveal>
              {topics.map((t, i) => (
                <li key={t.id} className={`lg:flex-1 ${i > 0 ? "lg:border-s lg:border-navy-800/25" : ""}`}>
                  <Link href={`/tag/${t.slug}`} className="topic flex min-h-16 items-center justify-center gap-4 px-3 py-2">
                    <TagIcon name={t.icon} className="topic-icon h-11 w-11 shrink-0 text-royal sm:h-12 sm:w-12" />
                    <span dir="auto" className="max-w-[9rem] text-[1.0625rem] leading-tight">{t.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Latest posts */}
      {posts.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="mb-7 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
              <div>
                <h2 dir="auto" className="caps-title"><SplitText text={st.homeBlogTitle} /></h2>
                <div className="rule mt-4" data-reveal />
              </div>
              <Link href="/blog" className="link inline-flex min-h-11 items-center gap-3" data-reveal>
                {st.homeBlogLinkLabel} <Arrow className="arrow h-4 w-4" />
              </Link>
            </div>
            <Carousel label={st.homeBlogTitle}>
              {posts.map((p) => (
                <div key={p.slug} className="w-[78%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]" data-reveal>
                  <HomeEditorialPost post={p} />
                </div>
              ))}
            </Carousel>
          </div>
        </section>
      )}
    </>
  );
}
