import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { postManifest } from '@/data/posts';
import { SiteNav } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SERIES_CONFIG, getSeries, getSeriesPosts } from '@/lib/series';
import { SITE, absoluteUrl } from '@/lib/site';

type Params = { params: { id: string } };

const hasEnglish = (id: string) =>
    !!SERIES_CONFIG.find(s => s.id === id)?.nameEn && postManifest.posts.some(p => p.series === id && p.lang === 'en');

export function generateStaticParams() {
    return SERIES_CONFIG
        .filter(s => getSeriesPosts(postManifest.posts, s.id).length > 0)
        .flatMap(s => [{ id: s.id }, ...(hasEnglish(s.id) ? [{ id: `${s.id}-en` }] : [])]);
}

export function generateMetadata({ params }: Params): Metadata {
    const lang = params.id.endsWith('-en') ? 'en' : 'vi';
    const series = getSeries(params.id.replace(/-en$/, ''), lang);
    if (!series) return { title: 'Series Not Found' };
    const url = absoluteUrl(`/lab/series/${params.id}/`);
    return {
        title: `${series.name} | ${SITE.siteName} Lab`,
        description: series.description,
        alternates: { canonical: url, ...(hasEnglish(series.id) ? { languages: { vi: absoluteUrl(`/lab/series/${series.id}/`), en: absoluteUrl(`/lab/series/${series.id}-en/`) } } : {}) },
        openGraph: { type: 'website', url, siteName: SITE.siteName, title: series.name, description: series.description },
    };
}

export default function SeriesPage({ params }: Params) {
    const lang = params.id.endsWith('-en') ? 'en' : 'vi';
    const series = getSeries(params.id.replace(/-en$/, ''), lang);
    if (!series) notFound();

    const posts = getSeriesPosts(postManifest.posts, series.id, lang);
    const totalTime = posts.reduce((sum, p) => sum + p.readingTime, 0);

    return (
        <main lang={lang} className="relative min-h-screen w-full bg-[#050505]">
            <SiteNav />

            <div className="relative z-10 pt-24 pb-24 px-6">
                <div className="container mx-auto max-w-3xl">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-white/10">
                        <Link href="/lab" className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-primary transition-colors">
                            <ArrowLeft size={13} aria-hidden />
                            Dev Lab
                        </Link>
                        {hasEnglish(series.id) && (
                            <nav aria-label={lang === 'vi' ? 'Ngôn ngữ series' : 'Series language'} className="inline-flex border border-white/10 bg-[#0c0c0e]">
                                <Link
                                    href={`/lab/series/${series.id}`}
                                    hrefLang="vi"
                                    lang="vi"
                                    aria-current={lang === 'vi' ? 'page' : undefined}
                                    className={`px-3 py-1.5 text-xs font-mono transition-colors ${lang === 'vi' ? 'bg-primary text-black font-bold' : 'text-zinc-400 hover:text-zinc-100'}`}
                                >
                                    Tiếng Việt
                                </Link>
                                <Link
                                    href={`/lab/series/${series.id}-en`}
                                    hrefLang="en"
                                    lang="en"
                                    aria-current={lang === 'en' ? 'page' : undefined}
                                    className={`px-3 py-1.5 text-xs font-mono transition-colors ${lang === 'en' ? 'bg-primary text-black font-bold' : 'text-zinc-400 hover:text-zinc-100'}`}
                                >
                                    English
                                </Link>
                            </nav>
                        )}
                    </div>

                    <p className="font-mono text-primary text-xs tracking-[0.3em] uppercase mb-3">
                        {series.code} {'//'} {lang === 'vi' ? 'LỘ TRÌNH HỌC' : 'LEARNING PATH'}
                    </p>
                    <h1 className="text-3xl md:text-5xl font-black text-zinc-100 tracking-tight mb-4">{series.name}</h1>
                    <p className="text-zinc-400 max-w-2xl leading-relaxed mb-6">{series.description}</p>
                    <div className="flex items-center gap-3 text-xs font-mono text-zinc-500 mb-10">
                        <span>{posts.length} {lang === 'vi' ? 'bài' : 'lessons'}</span>
                        <span className="text-zinc-700">{'·'}</span>
                        <span>{totalTime} {lang === 'vi' ? 'phút tổng' : 'min total'}</span>
                    </div>

                    <ol className="space-y-2.5">
                        {posts.map((post, idx) => (
                            <li key={post.slug}>
                                <Link
                                    href={`/lab/${post.slug}`}
                                    className="flex items-center gap-4 p-4 bg-[#0c0c0e] border border-white/10 hover:border-primary/45 transition-colors group"
                                >
                                    <div className="w-9 h-9 border border-white/10 bg-black/50 flex items-center justify-center text-xs font-mono font-bold text-zinc-400 group-hover:text-primary group-hover:border-primary/40 transition-colors shrink-0">
                                        {String(post.order ?? idx + 1).padStart(2, '0')}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-base font-medium text-zinc-100 group-hover:text-primary transition-colors">{post.title}</div>
                                        <p className="text-xs text-zinc-500 mt-1 line-clamp-2">{post.excerpt}</p>
                                        <div className="text-[11px] text-zinc-500 font-mono mt-2">
                                            {post.readingTime} {lang === 'vi' ? 'phút đọc' : 'min read'}
                                        </div>
                                    </div>
                                    <ChevronRight size={16} className="text-zinc-600 group-hover:text-primary shrink-0" />
                                </Link>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>

            <SiteFooter />
        </main>
    );
}
