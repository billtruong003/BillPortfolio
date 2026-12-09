'use client';
import { BlogPost } from '@/types';
import Image from 'next/image';
import { getAssetPath } from '@/lib/utils';

export const PostHeader = ({ post }: { post: BlogPost }) => {
    const locale = post.lang === 'vi' ? 'vi-VN' : 'en-US';
    const formattedDate = new Date(post.date).toLocaleDateString(locale, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    });

    return (
        <header className="mb-10">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-mono text-zinc-400 mb-4">
                <span className="text-primary uppercase tracking-wider font-semibold">
                    {post.category.replace('-', ' ')}
                </span>
                <span className="text-zinc-700">{'·'}</span>
                <span>{formattedDate}</span>
                {post.updated && post.updated !== post.date && (
                    <>
                        <span className="text-zinc-700">{'·'}</span>
                        <span className="text-zinc-500">
                            {post.lang === 'vi' ? 'Cập nhật' : 'Updated'}{' '}
                            {new Date(post.updated).toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })}
                        </span>
                    </>
                )}
                <span className="text-zinc-700">{'·'}</span>
                <span>
                    {post.readingTime} {post.lang === 'vi' ? 'phút đọc' : 'min read'}
                </span>
                {post.featured && (
                    <>
                        <span className="text-zinc-700">{'·'}</span>
                        <span className="text-primary uppercase tracking-wider">
                            {post.lang === 'vi' ? 'Nổi bật' : 'Featured'}
                        </span>
                    </>
                )}
            </div>

            <h1 className="text-3xl md:text-4xl lg:text-[42px] font-black text-zinc-100 leading-[1.15] tracking-tight mb-4">
                {post.title}
            </h1>

            {post.excerpt && (
                <p className="text-base md:text-lg text-zinc-400 leading-relaxed max-w-3xl mb-5">
                    {post.excerpt}
                </p>
            )}

            {post.tags.length > 0 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono text-zinc-500 mb-8">
                    {post.tags.map(tag => (
                        <span key={tag}>#{tag}</span>
                    ))}
                </div>
            )}

            {post.coverImage && (
                <div className="relative aspect-[21/9] overflow-hidden border border-white/10 bg-[#0c0c0e]">
                    <Image
                        src={getAssetPath(post.coverImage)}
                        alt={post.title}
                        fill
                        className="object-cover"
                        priority
                        unoptimized
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/70 via-transparent to-transparent" />
                </div>
            )}
        </header>
    );
};
