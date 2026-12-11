'use client';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLabStore } from '@/hooks/useLabStore';
import { PostCard } from './PostCard';
import { BlogPost } from '@/types';
import { Search, X, ChevronRight } from 'lucide-react';
import { SciFiLoadBtn } from '@/components/ui/SciFiLoadBtn';
import { SERIES_CONFIG, getSeries, getSeriesPosts } from '@/lib/series';
import { localizePosts } from '@/lib/post-localization';
import Link from 'next/link';

const INITIAL_COUNT = 6;
const LOAD_INCREMENT = 6;

const SeriesCard = ({
    index,
    series,
    posts,
    isActive,
    onClick,
    lang,
}: {
    index: number;
    series: (typeof SERIES_CONFIG)[0];
    posts: BlogPost[];
    isActive: boolean;
    onClick: () => void;
    lang: string;
}) => {
    const totalTime = posts.reduce((sum, p) => sum + p.readingTime, 0);
    return (
        <motion.button
            type="button"
            onClick={onClick}
            layout
            className={`text-left p-5 border transition-colors duration-200 group flex flex-col justify-between ${
                isActive
                    ? 'border-primary bg-primary/[0.06]'
                    : 'border-white/10 bg-[#0c0c0e] hover:border-primary/40'
            }`}
        >
            <div>
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider mb-3">
                    <span className={isActive ? 'text-primary' : 'text-primary/80'}>
                        {String(index + 1).padStart(2, '0')} · {series.code}
                    </span>
                    <span className="text-zinc-500">
                        {posts.length} {lang === 'vi' ? 'bài' : 'lessons'} · {totalTime}m
                    </span>
                </div>
                <div className="font-bold text-sm text-zinc-100 group-hover:text-primary transition-colors mb-2 leading-snug">
                    {series.name}
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                    {series.description}
                </p>
            </div>
        </motion.button>
    );
};

const SeriesList = ({ posts, series, lang }: { posts: BlogPost[]; series: (typeof SERIES_CONFIG)[0]; lang: string }) => (
    <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.25 }}
        className="overflow-hidden"
    >
        <div className="pt-5 pb-2">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                    <h3 className="text-sm font-bold text-zinc-100">{series.name}</h3>
                    <span className="text-[11px] font-mono text-zinc-500">
                        {lang === 'vi' ? 'Theo thứ tự học' : 'In learning order'}
                    </span>
                </div>
                <Link
                    href={`/lab/series/${series.id}${lang === 'en' && series.nameEn ? '-en' : ''}`}
                    className="text-xs font-mono text-primary hover:underline"
                >
                    {lang === 'vi' ? 'Trang series →' : 'Series page →'}
                </Link>
            </div>
            <div className="space-y-2">
                {posts.map((post, idx) => (
                    <Link
                        key={post.slug}
                        href={`/lab/${post.slug}`}
                        className="flex items-center gap-4 p-3.5 bg-[#0c0c0e] border border-white/10 hover:border-primary/45 transition-colors group"
                    >
                        <div className="w-8 h-8 border border-white/10 bg-black/50 flex items-center justify-center text-xs font-mono font-bold text-zinc-400 group-hover:text-primary group-hover:border-primary/40 transition-colors shrink-0">
                            {String(post.order ?? idx + 1).padStart(2, '0')}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-sm text-zinc-200 group-hover:text-primary transition-colors truncate">
                                {post.title}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono mt-0.5">
                                {post.readingTime} {lang === 'vi' ? 'phút đọc' : 'min read'}
                            </div>
                        </div>
                        <ChevronRight size={14} className="text-zinc-600 group-hover:text-primary shrink-0" />
                    </Link>
                ))}
            </div>
        </div>
    </motion.div>
);

export const PostGrid = ({ posts: allPosts }: { posts: BlogPost[] }) => {
    const [lang, setLang] = useState<'vi' | 'en'>('vi');
    const posts = useMemo(() => localizePosts(allPosts, lang), [allPosts, lang]);
    const { activeCategory, activeTags, activeSeries, searchQuery, setCategory, setSeries, setSearch, clearFilters } = useLabStore();
    const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT);

    const seriesData = useMemo(() =>
        SERIES_CONFIG.map(s => ({
            ...getSeries(s.id, lang)!,
            posts: getSeriesPosts(posts, s.id),
        })).filter(s => s.posts.length > 0),
    [posts, lang]);

    const categories = useMemo(() => {
        const map: Record<string, number> = {};
        for (const p of posts) map[p.category] = (map[p.category] || 0) + 1;
        return Object.entries(map).map(([name, count]) => ({ name, count }));
    }, [posts]);

    const filtered = useMemo(() => {
        if (activeSeries) return getSeriesPosts(posts, activeSeries);

        let result = posts;
        if (activeCategory !== 'all') {
            result = result.filter(p => p.category === activeCategory);
        }
        if (activeTags.length > 0) {
            result = result.filter(p => activeTags.some(t => p.tags.includes(t)));
        }
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(p =>
                p.title.toLowerCase().includes(q) ||
                p.excerpt.toLowerCase().includes(q) ||
                p.tags.some(t => t.toLowerCase().includes(q))
            );
        }
        return result;
    }, [posts, activeCategory, activeTags, activeSeries, searchQuery]);

    const visible = activeSeries ? filtered : filtered.slice(0, visibleCount);
    const hasMore = !activeSeries && visibleCount < filtered.length;
    const hasFilters = activeCategory !== 'all' || activeTags.length > 0 || searchQuery !== '' || activeSeries !== null;

    return (
        <div lang={lang} className="space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex border border-white/10 bg-[#0c0c0e]" role="group" aria-label="Article language / Ngôn ngữ bài viết">
                    {(['vi', 'en'] as const).map(value => (
                        <button
                            key={value}
                            type="button"
                            lang={value}
                            aria-pressed={lang === value}
                            onClick={() => { setLang(value); setVisibleCount(INITIAL_COUNT); }}
                            className={`px-4 py-2 text-xs font-mono transition-colors ${
                                lang === value
                                    ? 'bg-primary text-black font-bold'
                                    : 'text-zinc-400 hover:text-zinc-100'
                            }`}
                        >
                            {value === 'vi' ? 'Tiếng Việt' : 'English'}
                        </button>
                    ))}
                </div>
                <span className="text-xs font-mono text-zinc-500">
                    {lang === 'vi' ? 'Bài chưa dịch giữ ngôn ngữ gốc.' : 'Untranslated posts keep their original language.'}
                </span>
            </div>

            {seriesData.length > 0 && (
                <div>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xs font-mono text-zinc-400 uppercase tracking-[0.25em]">
                            {lang === 'vi' ? 'Lộ trình học' : 'Learning Paths'}
                        </h2>
                        {activeSeries && (
                            <button
                                type="button"
                                onClick={() => setSeries(activeSeries)}
                                className="text-xs font-mono text-primary hover:underline"
                            >
                                {lang === 'vi' ? 'Đóng lộ trình' : 'Close path'}
                            </button>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {seriesData.map((s, idx) => (
                            <SeriesCard
                                key={s.id}
                                index={idx}
                                lang={lang}
                                series={s}
                                posts={s.posts}
                                isActive={activeSeries === s.id}
                                onClick={() => setSeries(s.id)}
                            />
                        ))}
                    </div>

                    <AnimatePresence>
                        {activeSeries && (() => {
                            const s = seriesData.find(item => item.id === activeSeries);
                            return s ? <SeriesList posts={s.posts} series={s} lang={lang} /> : null;
                        })()}
                    </AnimatePresence>
                </div>
            )}

            {!activeSeries && (
                <>
                    <div className="pt-4 border-t border-white/10 space-y-4">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCategory('all')}
                                    className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors border ${
                                        activeCategory === 'all'
                                            ? 'border-primary text-primary bg-primary/10'
                                            : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                                    }`}
                                >
                                    {lang === 'vi' ? 'Tất cả' : 'All'} ({posts.length})
                                </button>
                                {categories.map(cat => (
                                    <button
                                        key={cat.name}
                                        type="button"
                                        onClick={() => setCategory(cat.name as any)}
                                        className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors border ${
                                            activeCategory === cat.name
                                                ? 'border-primary text-primary bg-primary/10'
                                                : 'border-white/10 text-zinc-400 hover:border-white/25 hover:text-zinc-200'
                                        }`}
                                    >
                                        {cat.name.replace('-', ' ')} ({cat.count})
                                    </button>
                                ))}
                            </div>

                            <div className="relative w-full md:w-64 shrink-0">
                                <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                                <input
                                    type="text"
                                    placeholder={lang === 'vi' ? 'Tìm bài viết...' : 'Search posts...'}
                                    value={searchQuery}
                                    onChange={e => setSearch(e.target.value)}
                                    className="w-full pl-9 pr-8 py-2 bg-[#0c0c0e] border border-white/10 text-xs text-zinc-200 placeholder:text-zinc-600 font-mono focus:border-primary/50 focus:outline-none transition-colors"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch('')}
                                        aria-label="Clear search"
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
                                    >
                                        <X size={13} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {hasFilters && (
                            <div className="flex items-center gap-3 text-xs font-mono">
                                <span className="text-zinc-400">
                                    {lang === 'vi' ? `${filtered.length} bài viết` : `${filtered.length} posts`}
                                </span>
                                <button type="button" onClick={clearFilters} className="text-primary hover:underline">
                                    {lang === 'vi' ? 'Xóa bộ lọc' : 'Clear filters'}
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        <AnimatePresence mode="popLayout">
                            {visible.map(post => (
                                <PostCard key={post.slug} post={post} />
                            ))}
                        </AnimatePresence>
                    </div>

                    {filtered.length === 0 && (
                        <div className="text-center py-16 border border-white/10 bg-[#0c0c0e]">
                            <p className="text-zinc-400 font-mono text-sm">
                                {lang === 'vi' ? 'Không có bài viết phù hợp.' : 'No posts match your filters.'}
                            </p>
                        </div>
                    )}

                    {hasMore && (
                        <SciFiLoadBtn
                            onClick={() => setVisibleCount(prev => Math.min(prev + LOAD_INCREMENT, filtered.length))}
                            label={lang === 'vi' ? 'XEM_THÊM_BÀI' : 'LOAD_MORE_POSTS'}
                        />
                    )}
                </>
            )}
        </div>
    );
};
