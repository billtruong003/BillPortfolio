import { postManifest } from '@/data/posts';
import { PostHeader } from '@/components/lab/PostHeader';
import { PostBody } from '@/components/lab/PostBody';
import { TableOfContents } from '@/components/lab/TableOfContents';
import { ReadTracker } from '@/components/lab/ReadTracker';
import { SiteNav } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { getSeriesNav } from '@/lib/series';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/logic/JsonLd';
import { SITE, absoluteUrl } from '@/lib/site';
import { getTranslations, languageName } from '@/lib/post-localization';

export function generateStaticParams() {
    return postManifest.posts.map(post => ({ slug: post.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
    const post = postManifest.posts.find(p => p.slug === params.slug);
    if (!post) return { title: 'Post Not Found' };

    const url = absoluteUrl(`/lab/${post.slug}/`);
    const images = post.coverImage ? [{ url: absoluteUrl(post.coverImage), alt: post.title }] : undefined;

    return {
        title: `${post.title} | ${SITE.siteName} Lab`,
        description: post.excerpt,
        alternates: { canonical: url, languages: Object.fromEntries(getTranslations(postManifest.posts, post).map(p => [p.lang, absoluteUrl(`/lab/${p.slug}/`)])) },
        openGraph: {
            type: 'article',
            url,
            siteName: SITE.siteName,
            title: post.title,
            description: post.excerpt,
            locale: post.lang === 'vi' ? 'vi_VN' : 'en_US',
            publishedTime: post.date,
            modifiedTime: post.updated ?? post.date,
            authors: [SITE.author],
            tags: post.tags,
            images,
        },
        twitter: {
            card: 'summary_large_image',
            title: post.title,
            description: post.excerpt,
            images: images?.map(i => i.url),
        },
    };
}

const articleJsonLd = (post: (typeof postManifest.posts)[number]) => ({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: post.coverImage ? absoluteUrl(post.coverImage) : undefined,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    inLanguage: post.lang,
    keywords: post.tags.join(', '),
    author: { '@type': 'Person', name: SITE.author, url: SITE.url },
    publisher: { '@type': 'Person', name: SITE.author, url: SITE.url },
    mainEntityOfPage: absoluteUrl(`/lab/${post.slug}/`),
});

export default function PostPage({ params }: { params: { slug: string } }) {
    const postIndex = postManifest.posts.findIndex(p => p.slug === params.slug);
    const post = postManifest.posts[postIndex];

    if (!post) notFound();

    const seriesNav = getSeriesNav(postManifest.posts, params.slug);

    const prevPost = seriesNav ? seriesNav.prev
        : (postIndex < postManifest.posts.length - 1 ? postManifest.posts[postIndex + 1] : null);
    const nextPost = seriesNav ? seriesNav.next
        : (postIndex > 0 ? postManifest.posts[postIndex - 1] : null);
    const translations = getTranslations(postManifest.posts, post);
    const vi = post.lang === 'vi';
    const seriesHref = seriesNav
        ? `/lab/series/${seriesNav.series.id}${post.lang === 'en' && seriesNav.series.nameEn ? '-en' : ''}`
        : null;

    return (
        <main lang={post.lang} className="relative min-h-screen w-full bg-[#050505]">
            <JsonLd data={articleJsonLd(post)} />
            <SiteNav />

            <div className="relative z-10 pt-24 pb-20 px-6">
                <div className="container mx-auto max-w-5xl">
                    <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-white/10">
                        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-mono text-zinc-500">
                            <Link href="/lab" className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-primary transition-colors">
                                <ArrowLeft size={13} aria-hidden />
                                Dev Lab
                            </Link>
                            {seriesNav && seriesHref && (
                                <>
                                    <span className="text-zinc-700">/</span>
                                    <Link href={seriesHref} className="text-zinc-400 hover:text-primary transition-colors truncate max-w-[260px]">
                                        {seriesNav.series.name}
                                    </Link>
                                </>
                            )}
                        </nav>

                        {translations.length > 1 && (
                            <nav aria-label={vi ? 'Ngôn ngữ bài viết' : 'Article language'} className="inline-flex border border-white/10 bg-[#0c0c0e]">
                                {translations.map(p => (
                                    <Link
                                        key={p.slug}
                                        href={`/lab/${p.slug}`}
                                        hrefLang={p.lang}
                                        lang={p.lang}
                                        aria-current={p.slug === post.slug ? 'page' : undefined}
                                        className={`px-3 py-1.5 text-xs font-mono transition-colors ${
                                            p.slug === post.slug
                                                ? 'bg-primary text-black font-bold'
                                                : 'text-zinc-400 hover:text-zinc-100'
                                        }`}
                                    >
                                        {languageName(p.lang)}
                                    </Link>
                                ))}
                            </nav>
                        )}
                    </div>

                    <PostHeader post={post} />

                    {seriesNav && seriesHref && (
                        <div className="mb-10 p-4 bg-[#0c0c0e] border border-white/10">
                            <div className="flex items-center justify-between gap-4 mb-3">
                                <Link href={seriesHref} className="text-xs font-mono text-zinc-300 hover:text-primary transition-colors truncate">
                                    <span className="text-primary">{seriesNav.series.code}</span>
                                    <span className="mx-2 text-zinc-600">{'·'}</span>
                                    {seriesNav.series.name}
                                </Link>
                                <span className="text-[11px] font-mono text-zinc-500 shrink-0">
                                    {String(seriesNav.position).padStart(2, '0')} / {String(seriesNav.total).padStart(2, '0')}
                                </span>
                            </div>
                            <div className="flex gap-1">
                                {seriesNav.posts.map((p, i) => (
                                    <Link
                                        key={p.slug}
                                        href={`/lab/${p.slug}`}
                                        title={p.title}
                                        className={`h-1 flex-1 transition-colors ${
                                            i < seriesNav.currentIndex
                                                ? 'bg-primary/50'
                                                : i === seriesNav.currentIndex
                                                    ? 'bg-primary'
                                                    : 'bg-zinc-800 hover:bg-zinc-600'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="flex gap-12">
                        <div className="flex-1 min-w-0">
                            <PostBody html={post.body} lang={post.lang} />
                        </div>

                        <aside className="hidden lg:block w-56 shrink-0">
                            <TableOfContents headings={post.headings} lang={post.lang} />
                        </aside>
                    </div>

                    <nav className="mt-16 pt-8 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {prevPost ? (
                            <Link
                                href={`/lab/${prevPost.slug}`}
                                className="group flex items-center gap-3 p-4 bg-[#0c0c0e] border border-white/10 hover:border-primary/45 transition-colors"
                            >
                                <ArrowLeft size={16} className="text-zinc-500 group-hover:text-primary shrink-0" />
                                <div className="min-w-0">
                                    <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                                        {seriesNav ? `${vi ? 'Bài' : 'Lesson'} ${prevPost.order}` : (vi ? 'Bài trước' : 'Previous')}
                                    </div>
                                    <div className="text-sm text-zinc-200 group-hover:text-primary truncate mt-0.5">{prevPost.title}</div>
                                </div>
                            </Link>
                        ) : <div />}
                        {nextPost ? (
                            <Link
                                href={`/lab/${nextPost.slug}`}
                                className="group flex items-center justify-end gap-3 p-4 bg-[#0c0c0e] border border-white/10 hover:border-primary/45 transition-colors text-right"
                            >
                                <div className="min-w-0">
                                    <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                                        {seriesNav ? `${vi ? 'Bài' : 'Lesson'} ${nextPost.order}` : (vi ? 'Bài sau' : 'Next')}
                                    </div>
                                    <div className="text-sm text-zinc-200 group-hover:text-primary truncate mt-0.5">{nextPost.title}</div>
                                </div>
                                <ArrowRight size={16} className="text-zinc-500 group-hover:text-primary shrink-0" />
                            </Link>
                        ) : <div />}
                    </nav>
                </div>
            </div>

            <ReadTracker slug={post.slug} />
            <SiteFooter />
        </main>
    );
}
