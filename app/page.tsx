import Link from "next/link";
import type { Metadata } from "next";
import { Gamepad2, BookOpen, FileCode2 } from "lucide-react";
import { LiveBackground } from "@/components/canvas/LiveBackground";
import { Hero } from "@/components/sections/Hero";
import { ImpactNumbers } from "@/components/sections/ImpactNumbers";
import { TrustedBy } from "@/components/sections/TrustedBy";
import { BigProductions } from "@/components/sections/BigProductions";
import { YouTubeChannels } from "@/components/sections/YouTubeChannels";
import { Experience } from "@/components/sections/Experience";
import { Portfolio } from "@/components/sections/Portfolio";
import { Testimonials } from "@/components/sections/Testimonials";
import { Certifications } from "@/components/sections/Certifications";
import { Contact } from "@/components/sections/Contact";
import { SiteNav } from "@/components/layout/SiteNav";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProjectModal } from "@/components/overlay/ProjectModal";
import { Lucy } from "@/components/overlay/Lucy";
import { JsonLd } from "@/components/logic/JsonLd";
import { graph, person, website } from "@/lib/schema";
import registry from "@/public/webgl-games/registry.json";
import { postManifest } from "@/data/posts";
import { DOC_TRACKS } from "@/lib/docs-tracks";
import { getDocPages } from "@/data/docs";

const gameCount = registry.games.length;
const labPostCount = new Set(postManifest.posts.map((p) => p.translationKey || p.slug)).size;
const docCount = DOC_TRACKS.reduce((sum, t) => sum + getDocPages(t.id).length, 0);

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <JsonLd data={graph(website, person)} />
      <main className="relative min-h-screen w-full bg-[#050505] overflow-hidden">
        <div className="fixed inset-0 z-0 pointer-events-none">
          <LiveBackground />
        </div>

        <SiteNav />
        <div className="relative z-10">
          <Hero />
          <ImpactNumbers gameCount={gameCount} docCount={docCount} />

          <div className="flex flex-col">
            <TrustedBy />
            <Experience />
            <BigProductions />
          </div>

          <Testimonials />
          <YouTubeChannels />
          <Portfolio />

          <section id="labs" className="py-20 px-6 border-y border-white/5 bg-[#080808] relative z-20 scroll-mt-20">
            <div className="container mx-auto max-w-4xl flex flex-col items-center text-center gap-6">
              <span className="font-mono text-primary text-xs tracking-[0.4em] uppercase">
                Interactive Lab
              </span>
              <h2 className="text-3xl md:text-4xl font-bold text-zinc-100 tracking-tight">
                Play the builds. Read the shaders.
              </h2>
              <p className="text-zinc-500 text-sm max-w-xl leading-relaxed">
                {gameCount} playable Unity WebGL games in the browser, {labPostCount} Unity 6 &amp; URP shader breakdowns, and hands-on Vietnamese engineering docs.
              </p>
              <div className="flex flex-wrap justify-center gap-4 pt-2">
                <Link
                  href="/arcade"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-primary/10 hover:bg-primary text-primary hover:text-black font-mono text-xs font-bold uppercase tracking-widest border border-primary/40 hover:border-primary transition-colors duration-200"
                >
                  <Gamepad2 size={16} aria-hidden />
                  Enter Game Arcade ({gameCount})
                </Link>
                <Link
                  href="/lab"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-white/[0.03] hover:bg-white/10 text-zinc-300 hover:text-white font-mono text-xs font-bold uppercase tracking-widest border border-white/10 hover:border-primary/50 transition-colors duration-200"
                >
                  <BookOpen size={16} aria-hidden />
                  Read Dev Lab ({labPostCount})
                </Link>
                <Link
                  href="/docs"
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-white/[0.03] hover:bg-white/10 text-zinc-400 hover:text-white font-mono text-xs font-bold uppercase tracking-widest border border-white/10 hover:border-primary/50 transition-colors duration-200"
                >
                  <FileCode2 size={16} aria-hidden />
                  Browse Docs ({docCount})
                </Link>
              </div>
            </div>
          </section>

          <Certifications />
          <Contact />
        </div>

        <ProjectModal />
        <Lucy />
        <SiteFooter />
      </main>
    </>
  );
}
