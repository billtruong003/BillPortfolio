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
        id: 'shmup',
        code: 'UNITY 6 · 2D',
        nameEn: 'Build a shoot ’em up with Unity 6',
        descriptionEn: 'Twelve complete lessons: from a 2D scene to movement, combat, waves, pickups, feedback, and a playable Web build.',
        name: 'Làm game bắn máy bay với Unity 6',
        description: 'Dựng một game shoot \'em up từ scene trống tới build WebGL: Input System, pool, ScriptableObject, HUD, shader.',
    },
    {
        id: 'platformer',
        code: 'UNITY 6 · PIXEL',
        nameEn: 'Build a pixel-art platformer with Unity 6',
        descriptionEn: 'Seventeen lessons from a single sprite to a playable Web build: tilemaps, jump feel measured rather than guessed, ScriptableObject characters, enemies, a boss, juice, and debugging.',
        name: 'Làm game platformer pixel art với Unity 6',
        description: 'Mười bảy bài từ một sprite tới build WebGL: tilemap, cú nhảy tính bằng công thức, ScriptableObject, địch, boss, juice và debug.',
    },
    {
        id: 'shader',
        code: 'URP · HLSL',
        name: 'Shader & Rendering',
        description: 'HLSL, URP và các kỹ thuật shader dùng trong game thật.',
    },
    {
        id: 'csharp',
        code: 'C# CORE',
        name: 'C# cho người mới làm game',
        description: 'Nền tảng C# trước khi vào Unity: biến, vòng lặp, collection, hàm, OOP, LINQ và delegate.',
    },
    {
        id: 'unity',
        code: 'UNITY BASICS',
        name: 'Unity Cho Người Mới',
        description: 'GameObject, Scripting, Physics, UI và Design Patterns.',
    },
    {
        id: 'swift',
        code: 'IOS · SWIFTUI',
        name: 'Swift & SwiftUI',
        description: 'Lập trình iOS với Swift và SwiftUI framework.',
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
