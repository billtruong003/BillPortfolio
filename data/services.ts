export interface Service {
    id: string;
    title: string;
    pitch: string;
    includes: string[];
    proof: { label: string; href: string }[];
}

export const SERVICES: Service[] = [
    {
        id: 'full-time',
        title: 'Senior Unity / Technical Artist role',
        pitch: 'Full-time or embedded contract roles shipping Unity gameplay systems, URP shaders, and standalone VR performance.',
        includes: ['Gameplay architecture in C#', 'Custom HLSL & URP Render Graph shaders', 'Meta Quest 2/3 & mobile optimization', 'Multiplayer systems with Photon Fusion'],
        proof: [
            { label: 'Shmackle VR', href: 'https://www.meta.com/experiences/shmackle-new-year/8557045787751880/' },
            { label: 'Game Arcade', href: '/arcade' },
        ],
    },
    {
        id: 'performance',
        title: 'Shaders & URP performance review',
        pitch: 'Frame drops on Meta Quest or mid-tier phones: profile CPU/GPU bottlenecks, cut draw calls, and tighten custom shaders.',
        includes: ['Frame Debugger & Profiler audits', 'Draw-call batching, instancing & atlasing', 'URP shaders: toon, outline, dissolve', 'Holding 72–90 FPS on standalone VR'],
        proof: [
            { label: 'Bill SSOutline', href: 'https://github.com/billtruong003/Bill-SSOutline' },
            { label: 'Bill Biome Shader', href: 'https://github.com/billtruong003/Bill-Biome-Shader' },
        ],
    },
    {
        id: 'tools',
        title: 'Unity tooling & 3D pipelines',
        pitch: 'Unity Editor extensions, Blender Python add-ons, and batch asset pipelines that cut repetitive hours off art and dev teams.',
        includes: ['Unity Editor extensions', 'Blender Python API add-ons', 'Batch 3D scan & texture pipelines', 'AI agent & workflow automation'],
        proof: [
            { label: 'Pro Origin Tools', href: 'https://superhivemarket.com/products/pro-origin-tools' },
            { label: 'Scene Switcher', href: 'https://github.com/billtruong003/SceneSwitcherToolUnity' },
        ],
    },
    {
        id: 'collaboration',
        title: 'Technical collaboration / speaking',
        pitch: 'Game jams, open-source shader tooling, Unity workshops, or technical writing collaborations.',
        includes: ['Open-source URP & Unity tooling', 'Game development workshops & mentoring', 'Technical breakdowns & devlogs', 'Studio referrals via billthedevstudio.com'],
        proof: [
            { label: 'Dev Lab', href: '/lab' },
            { label: 'Bill The Dev Studio', href: 'https://billthedevstudio.com/' },
        ],
    },
];

export const CONTACT_TOPICS = [
    ...SERVICES.map(({ id, title }) => ({ id, title })),
    { id: 'studio', title: 'Studio outsourcing (billthedevstudio.com)' },
    { id: 'other', title: 'Something else' },
];
