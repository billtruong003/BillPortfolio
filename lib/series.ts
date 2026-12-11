import { BlogPost } from '@/types';
import { localizePosts } from './post-localization';

export interface Series {
    id: string;
    code: string;
    name: string;
    description: string;
    nameEn?: string;
    descriptionEn?: string;
}

export const SERIES_CONFIG: Series[] = [
    {
        id: 'shader',
        code: 'URP · HLSL',
        nameEn: 'Shader & Rendering (URP)',
        descriptionEn: 'Production Unity 6 URP shaders written in HLSL from scratch: cel shading, stylized water, multi-shape dissolve, and live WebGL GLSL step previews.',
        name: 'Shader & Rendering (URP)',
        description: 'Viết shader URP thực chiến bằng HLSL: cel shading, nước stylized, dissolve đa hình và bản render GLSL chạy trực tiếp từng bước.',
    },
    {
        id: 'shmup',
        code: 'UNITY 6 · 2D',
        nameEn: 'Build a shoot ’em up with Unity 6',
        descriptionEn: 'Twelve build-along lessons from empty scene to playable WebGL: Input System, object pooling, ScriptableObject waves, pickups, and HLSL hit-flash.',
        name: 'Làm game bắn máy bay với Unity 6',
        description: '12 bài từ scene trống tới bản WebGL chơi được: Input System, Object Pool, ScriptableObject, HUD và shader hit-flash.',
    },
    {
        id: 'platformer',
        code: 'UNITY 6 · PIXEL',
        nameEn: 'Build a pixel-art platformer with Unity 6',
        descriptionEn: 'Seventeen lessons from one sprite to a playable Web build: Rule Tiles, math-driven jump feel, ScriptableObject enemies, a boss fight, and silent-bug auditing.',
        name: 'Làm game platformer pixel art với Unity 6',
        description: '17 bài từ một sprite tới build WebGL: Rule Tile, cú nhảy tính bằng công thức, ScriptableObject, boss và công cụ bắt lỗi ngầm.',
    },
];

export const getSeries = (id: string, lang = 'vi'): Series | undefined => {
    const series = SERIES_CONFIG.find(s => s.id === id);
    return series && lang === 'en'
        ? { ...series, name: series.nameEn ?? series.name, description: series.descriptionEn ?? series.description }
        : series;
};

export const getSeriesForPost = (post: BlogPost): Series | null =>
    post.series ? getSeries(post.series, post.lang) ?? null : null;

const byOrderThenDate = (a: BlogPost, b: BlogPost) =>
    (a.order ?? Infinity) - (b.order ?? Infinity) ||
    new Date(a.date).getTime() - new Date(b.date).getTime();

export function getSeriesPosts(posts: BlogPost[], seriesId: string, lang = 'vi'): BlogPost[] {
    return localizePosts(posts.filter(p => p.series === seriesId), lang).sort(byOrderThenDate);
}

export function getSeriesNav(posts: BlogPost[], currentSlug: string) {
    const current = posts.find(p => p.slug === currentSlug);
    const series = current ? getSeriesForPost(current) : null;
    if (!series) return null;

    const ordered = getSeriesPosts(posts, series.id, current!.lang);
    const idx = ordered.findIndex(p => p.slug === currentSlug);
    if (idx === -1) return null;

    return {
        series,
        posts: ordered,
        currentIndex: idx,
        prev: idx > 0 ? ordered[idx - 1] : null,
        next: idx < ordered.length - 1 ? ordered[idx + 1] : null,
        total: ordered.length,
        position: idx + 1,
    };
}
