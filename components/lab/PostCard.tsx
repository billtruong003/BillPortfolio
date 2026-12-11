'use client';
import { motion } from 'framer-motion';
import { BlogPost } from '@/types';
import Image from 'next/image';
import Link from 'next/link';
import { getAssetPath } from '@/lib/utils';
import { forwardRef } from 'react';

export const PostCard = forwardRef<HTMLAnchorElement, { post: BlogPost }>(({ post }, ref) => {
    const dateLabel = new Date(post.date).toLocaleDateString(post.lang === 'vi' ? 'vi-VN' : 'en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    });

    return (
        <Link ref={ref} href={`/lab/${post.slug}`} className="block h-full">
            <motion.article
                lang={post.lang}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="group cursor-pointer bg-[#0c0c0e] border border-white/10 hover:border-primary/45 overflow-hidden transition-colors duration-300 flex flex-col h-full"
            >
                <div className="relative aspect-[16/10] bg-zinc-950 overflow-hidden border-b border-white/5">
                    {post.coverImage ? (
                        <Image
                            src={getAssetPath(post.coverImage)}
                            alt={post.title}
                            fill
                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105 opacity-85 group-hover:opacity-100"
                            unoptimized
                        />
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-zinc-950 flex items-center justify-center">
                            <span className="text-2xl font-bold text-primary/30 font-mono">{'</>'}</span>
                        </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                    {post.featured && (
                        <div className="absolute top-3 left-3 px-2 py-0.5 bg-primary text-black text-[10px] font-mono font-bold uppercase tracking-wider">
                            {post.lang === 'vi' ? 'Nổi bật' : 'Featured'}
                        </div>
                    )}
                </div>

                <div className="p-5 flex flex-col flex-1 gap-3">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                        <span className="text-primary/90">{post.category.replace('-', ' ')}</span>
                        <span>{post.readingTime} {post.lang === 'vi' ? 'phút' : 'min'}</span>
                    </div>

                    <h3 className="text-base font-bold text-zinc-100 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                        {post.title}
                    </h3>

                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed flex-1">
                        {post.excerpt}
                    </p>

                    <div className="pt-3 border-t border-white/5 text-[11px] font-mono text-zinc-500">
                        {dateLabel}
                    </div>
                </div>
            </motion.article>
        </Link>
    );
});

PostCard.displayName = 'PostCard';
