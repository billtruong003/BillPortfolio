import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight, Download } from 'lucide-react';
import { SiteNav } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Lucy } from '@/components/overlay/Lucy';
import { Experience } from '@/components/sections/Experience';
import { JsonLd } from '@/components/logic/JsonLd';
import { SITE, absoluteUrl } from '@/lib/site';
import { graph, person, PERSON_ID, PORTFOLIO_SITE_ID, STUDIO_URL } from '@/lib/schema';
import resume from '@/data/resume.json';

const TITLE = `About ${resume.profile.name} (Trương Ngọc Châu)`;
const DESCRIPTION = `${resume.profile.name} (Trương Ngọc Châu) — Founder of Bill The Dev Studio, Unity Engineer & Technical Artist passionate about shipping games and adapting creator IPs into playable experiences.`;

export const metadata: Metadata = {
    title: `${TITLE} | ${SITE.siteName}`,
    description: DESCRIPTION,
    alternates: { canonical: absoluteUrl('/about/') },
    openGraph: {
        type: 'profile',
        url: absoluteUrl('/about/'),
        siteName: SITE.siteName,
        title: TITLE,
        description: DESCRIPTION,
    },
};

const profilePage = {
    '@type': 'ProfilePage',
    '@id': `${absoluteUrl('/about/')}#page`,
    url: absoluteUrl('/about/'),
    name: TITLE,
    isPartOf: { '@id': PORTFOLIO_SITE_ID },
    mainEntity: { '@id': PERSON_ID },
};

export default function AboutPage() {
    return (
        <main className="relative min-h-screen w-full bg-[#050505]">
            <JsonLd data={graph(profilePage, person)} />
            <SiteNav />

            <section className="pt-28 pb-16 px-6 border-b border-white/10">
                <div className="container mx-auto max-w-4xl flex flex-col gap-6">
                    <span className="font-mono text-primary text-xs tracking-[0.35em] uppercase">
                        {'About // Bill Truong'}
                    </span>
                    <h1 className="text-4xl md:text-5xl font-black text-zinc-100 tracking-tight leading-tight">
                        {resume.profile.name}{' '}
                        <span className="text-zinc-500 font-normal">(Trương Ngọc Châu)</span>
                    </h1>

                    <div className="space-y-4 text-zinc-300 text-base md:text-lg leading-relaxed max-w-3xl">
                        <p>{resume.profile.about}</p>
                        <p className="text-zinc-400">
                            My background spans both indie shipping and studio production: building gameplay modules on Gameloft&apos;s{' '}
                            <span className="text-zinc-200">Applaydu</span>, automating 30,000+ 3D heritage scans and an NVIDIA Omniverse digital twin at{' '}
                            <span className="text-zinc-200">FPT IS (akaVerse)</span>, rebuilding stylized shaders to hold 72–90 FPS on Quest 2/3 as Technical Artist at{' '}
                            <span className="text-zinc-200">Curly Blue</span>, and currently architecting real-time data synchronization with{' '}
                            <span className="text-zinc-200">GEM Corporation</span>.
                        </p>
                        <p className="text-zinc-400">
                            I lead{' '}
                            <a href={STUDIO_URL} target="_blank" rel="noopener noreferrer" className="text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary">
                                Bill The Dev
                            </a>
                            {' '}— an indie game studio in {resume.profile.location} focused on shipping original games and adapting creator IPs into playable mobile and browser experiences like{' '}
                            <a href="https://play.billthedevstudio.com/slam-cards/" target="_blank" rel="noopener noreferrer" className="text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary">
                                Flip Flop Slam
                            </a>
                            . I also publish open-source URP shaders and write hands-on Unity 6 &amp; Vietnamese programming guides in{' '}
                            <Link href="/lab" className="text-zinc-200 underline decoration-white/30 underline-offset-4 hover:text-primary">
                                Dev Lab
                            </Link>{' '}
                            and{' '}
                            <Link href="/docs" className="text-zinc-200 underline decoration-white/30 underline-offset-4 hover:text-primary">
                                Docs
                            </Link>.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-3">
                        <a
                            href="/Bill_Resume.pdf"
                            download
                            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-black font-mono text-xs font-bold uppercase tracking-wider hover:bg-white transition-colors"
                        >
                            <Download size={14} aria-hidden /> Download CV
                        </a>
                        <a
                            href={STUDIO_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-primary/40 bg-primary/10 text-primary font-mono text-xs uppercase tracking-wider hover:bg-primary hover:text-black transition-colors"
                        >
                            Bill The Dev Studio <ArrowUpRight size={14} aria-hidden />
                        </a>
                        <Link
                            href="/#contact"
                            className="inline-flex items-center px-5 py-2.5 border border-white/15 bg-[#0c0c0e] text-zinc-200 font-mono text-xs uppercase tracking-wider hover:border-primary/50 hover:text-primary transition-colors"
                        >
                            Contact
                        </Link>
                    </div>
                </div>
            </section>

            <Experience />
            <SiteFooter />
            <Lucy />
        </main>
    );
}
