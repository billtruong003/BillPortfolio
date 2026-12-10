import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteNav } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { DocsTabs } from '@/components/docs/DocsTabs';
import { DOC_TRACKS } from '@/lib/docs-tracks';
import { getDocPages } from '@/data/docs';
import { SITE, absoluteUrl } from '@/lib/site';

export const metadata: Metadata = {
    title: `Docs C# & HLSL tiếng Việt | ${SITE.siteName}`,
    description: 'Sổ tay kỹ thuật tiếng Việt cho lập trình viên game Unity: C# thực dụng và HLSL cho Unity 6 URP.',
    alternates: { canonical: absoluteUrl('/docs/') },
};

export default function DocsIndex() {
    const tracks = DOC_TRACKS.map((t) => ({ ...t, count: getDocPages(t.id).length })).filter((t) => t.count > 0);

    return (
        <>
            <SiteNav />
            <DocsTabs />
            <main lang="vi" className="min-h-screen bg-[#050505] pt-32 pb-24">
                <div className="container mx-auto px-6 max-w-5xl">
                    <p className="font-mono text-primary text-xs uppercase tracking-[0.3em]">{'01 // DOCS'}</p>
                    <h1 className="mt-3 text-4xl md:text-5xl font-black tracking-tight text-zinc-100">
                        Sổ tay C# &amp; HLSL cho Unity
                    </h1>
                    <p className="mt-4 max-w-2xl text-base md:text-lg text-zinc-400 leading-relaxed">
                        Tài liệu tra cứu gọn bằng tiếng Việt tập trung vào hai ngôn ngữ dùng hằng ngày khi làm game Unity 6: C# cho gameplay/tool và HLSL cho shader URP.
                    </p>

                    <div className="mt-12 grid gap-5 sm:grid-cols-2">
                        {tracks.map((t, idx) => (
                            <Link
                                key={t.id}
                                href={`/docs/${t.id}`}
                                className="group border border-white/10 bg-[#0c0c0e] p-6 hover:border-primary/45 transition-colors flex flex-col justify-between"
                                style={{ borderTopColor: t.color, borderTopWidth: 2 }}
                            >
                                <div>
                                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500 mb-3">
                                        <span>{String(idx + 1).padStart(2, '0')} · {t.short}</span>
                                        <span>{t.count} bài</span>
                                    </div>
                                    <h2 className="text-xl font-bold text-zinc-100 group-hover:text-primary transition-colors">{t.name}</h2>
                                    <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{t.description}</p>
                                </div>
                                <p className="mt-5 font-mono text-xs text-primary/80 group-hover:text-primary transition-colors">
                                    Mở lộ trình →
                                </p>
                            </Link>
                        ))}
                    </div>
                </div>
            </main>
            <SiteFooter />
        </>
    );
}
