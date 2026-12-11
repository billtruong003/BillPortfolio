'use client';
import { useEffect, useRef } from 'react';
import { hydrateGlslDemos } from '@/components/shader/hydrateGlslDemos';

export const PostBody = ({ html, lang }: { html: string; lang?: string }) => {
    const ref = useRef<HTMLElement>(null);

    useEffect(() => {
        if (!ref.current) return;
        return hydrateGlslDemos(ref.current);
    }, [html]);

    return (
        <article
            ref={ref}
            lang={lang}
            className="lab-prose"
            dangerouslySetInnerHTML={{ __html: html }}
        />
    );
};
