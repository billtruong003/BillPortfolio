import { postManifest } from '@/data/posts';
import { PostGrid } from '@/components/lab/PostGrid';
import { SiteNav } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { LiveBackground } from '@/components/canvas/LiveBackground';
import type { Metadata } from 'next';
import { SITE, absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
    title: `Dev Lab | ${SITE.siteName}`,
    description: 'Unity 6 build-along series and URP HLSL shader breakdowns by Bill Truong — complete scripts, measurable math, and playable WebGL builds.',
    alternates: { canonical: absoluteUrl('/lab/'), types: { 'application/rss+xml': absoluteUrl('/lab/feed.xml') } },
    openGraph: {
        type: 'website',
        url: absoluteUrl('/lab/'),
        siteName: SITE.siteName,
        title: `Dev Lab | ${SITE.siteName}`,
        description: 'Unity 6 build-along series and URP HLSL shader breakdowns by Bill Truong — complete scripts, measurable math, and playable WebGL builds.',
    },
};

export default function LabPage() {
    return (
        <main className="relative min-h-screen w-full bg-[#050505]">
            <LiveBackground />
            <SiteNav />

            <div className="relative z-10">
                <section className="pt-28 pb-10 px-6">
                    <div className="container mx-auto max-w-5xl border-b border-white/10 pb-10">
                        <p className="font-mono text-primary text-xs tracking-[0.35em] uppercase mb-4">
                            {'01 // DEV LAB'}
                        </p>
                        <h1 className="text-4xl md:text-5xl font-black text-zinc-100 tracking-tight mb-4">
                            Shaders, Systems &amp; <span className="text-primary">Unity 6</span>
                        </h1>
                        <p className="text-zinc-400 max-w-2xl text-base leading-relaxed">
                            Practical URP shader breakdowns and full build-along Unity 6 series in Vietnamese and English — real math, runnable scripts, and finished games playable in Game Arcade.
                        </p>
                    </div>
                </section>

                <section className="pb-28 px-6">
                    <div className="container mx-auto max-w-5xl">
                        <PostGrid posts={postManifest.posts} />
                    </div>
                </section>
            </div>

            <SiteFooter />
        </main>
    );
}
