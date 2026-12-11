'use client';
import { useState, useEffect } from 'react';
import { PostHeading } from '@/types';

export const TableOfContents = ({ headings, lang = 'en' }: { headings: PostHeading[]; lang?: string }) => {
    const [activeId, setActiveId] = useState<string>('');

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        setActiveId(entry.target.id);
                    }
                }
            },
            { rootMargin: '-80px 0px -60% 0px', threshold: 0.1 }
        );

        for (const heading of headings) {
            const el = document.getElementById(heading.id);
            if (el) observer.observe(el);
        }

        return () => observer.disconnect();
    }, [headings]);

    if (headings.length === 0) return null;

    return (
        <nav className="sticky top-24">
            <div className="mb-3 pb-2.5 border-b border-white/10">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-[0.2em]">
                    {lang === 'vi' ? 'Trong bài này' : 'On this page'}
                </span>
            </div>
            <div className="border-l border-white/10 space-y-0.5">
                {headings.map((h) => (
                    <a
                        key={h.id}
                        href={`#${h.id}`}
                        className={`block text-xs transition-colors duration-200 py-1.5 -ml-px border-l ${
                            h.level === 3 ? 'pl-5' : 'pl-3'
                        } ${
                            activeId === h.id
                                ? 'border-primary text-primary font-medium'
                                : 'border-transparent text-zinc-500 hover:text-zinc-200 hover:border-zinc-500'
                        }`}
                    >
                        {h.text}
                    </a>
                ))}
            </div>
        </nav>
    );
};
