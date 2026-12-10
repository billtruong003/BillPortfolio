'use client';
import { useCallback, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Github, Linkedin, Mail, Facebook, Youtube, Twitter,
    LucideIcon, ExternalLink, ChevronDown, ArrowDownRight, Gamepad2,
} from 'lucide-react';
import { GlitchText } from '@/components/ui/GlitchText';
import { DownloadBtn } from '@/components/ui/DownloadBtn';
import { resumeData } from '@/data/resume';
import { cn, getAssetPath } from '@/lib/utils';
import { useLive3D } from '@/hooks/useLive3D';

const Hero3D = dynamic(() => import('@/components/canvas/Hero3D').then((mod) => mod.Hero3D), {
    ssr: false,
    loading: () => null,
});

const SOCIAL_ICONS: Record<string, LucideIcon> = {
    github: Github,
    linkedin: Linkedin,
    youtube: Youtube,
    facebook: Facebook,
    twitter: Twitter,
    email: Mail,
};

const TABS = [
    { id: 'profile', index: '01', label: 'Profile' },
    { id: 'craft', index: '02', label: 'What I Build' },
    { id: 'highlights', index: '03', label: 'Highlights' },
] as const;

type TabId = (typeof TABS)[number]['id'];

const CRAFT_PILLARS = [
    {
        index: '01',
        title: 'Shaders & Stylized Rendering',
        metric: '72–90 FPS · QUEST 2/3',
        detail: 'Cel shading, stencil see-through dissolve, GPU-instanced foliage, and URP Render Graph screen-space outlines built for mobile & standalone VR.',
    },
    {
        index: '02',
        title: 'IP-to-Game & Gameplay Systems',
        metric: 'MOBILE · VR · WEBGL',
        detail: 'Turning creator IPs into playable games from concept to release, alongside studio gameplay modules (Gameloft’s Applaydu), Photon Fusion VR multiplayer, and spatial UI like Shmackle Pad.',
    },
    {
        index: '03',
        title: 'Production Tools & Pipelines',
        metric: '30,000+ 3D SCANS',
        detail: 'Batch 3D cleanup tooling used by 10+ artists at FPT IS, NVIDIA Omniverse real-time data sync, plus custom Unity Editor & AI automation workflows.',
    },
] as const;

const CAREER_HIGHLIGHTS = [
    {
        title: 'Applaydu',
        org: 'Gameloft',
        metric: 'Gameplay Modules',
        summary: 'Built the Treasure Toss & Animalody minigame modules inside a mature studio codebase and international licensor QA cycles.',
    },
    {
        title: 'Shmackle VR',
        org: 'Curly Blue',
        metric: 'Promoted to Tech Artist',
        summary: 'Rebuilt stylized shaders & cut draw calls to hold 72 FPS on Quest 2 and 80–90 FPS on Quest 3.',
    },
    {
        title: 'Animal Push Royale',
        org: 'FPT IS (akaVerse)',
        metric: 'Top 6 GameVerse 2024',
        summary: 'Owned core gameplay, shaders, onboarding, and mobile performance through national finals.',
    },
    {
        title: 'akaVerse Digital Twin',
        org: 'NVIDIA AI Summit Tokyo',
        metric: 'Tried by Jensen Huang',
        summary: 'Built real-time data sync and VR controls for FPT Japan’s Omniverse showcase.',
    },
] as const;

const CORE_STACK = ['C#', 'HLSL', 'Unity URP', 'Meta Quest XR', 'Photon Fusion', 'WebGL', 'TypeScript', 'Python'];

const HeroModel = () => {
    const live = useLive3D();
    const [modelReady, setModelReady] = useState(false);
    const handleReady = useCallback(() => setModelReady(true), []);

    return (
        <div className="relative w-full h-full flex items-center justify-center">
            {/* Poster paints immediately for fast LCP, then crossfades cleanly once raw Three.js GLB mounts. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={getAssetPath('/images/hero-model-poster.webp')}
                alt=""
                width={502}
                height={640}
                decoding="async"
                className={cn(
                    'w-full h-full object-contain transition-opacity duration-500 select-none pointer-events-none',
                    live && modelReady ? 'opacity-0' : 'opacity-100'
                )}
            />
            {live && (
                <div
                    className={cn(
                        'absolute inset-0 transition-opacity duration-500',
                        modelReady ? 'opacity-100' : 'opacity-0'
                    )}
                >
                    <Hero3D onReady={handleReady} />
                </div>
            )}
        </div>
    );
};

export const Hero = () => {
    const [activeTab, setActiveTab] = useState<TabId>('profile');

    return (
        <section className="relative min-h-screen flex items-center justify-center pt-16 pb-12 overflow-hidden">
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute top-1/4 right-0 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[120px] mix-blend-screen opacity-50" />
                <div className="absolute bottom-0 left-[-10%] w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[100px] opacity-30" />
            </div>

            <div className="container mx-auto px-6 relative z-10 h-full">
                <div className="flex flex-col lg:flex-row items-center justify-between gap-10 lg:gap-8 h-full">
                    <div className="w-full lg:w-[54%] flex flex-col justify-center order-1">
                        {/* Pixel-aligned horizontal tab bar — works identically on desktop & mobile */}
                        <div
                            role="tablist"
                            aria-label="Hero overview sections"
                            className="flex items-center gap-6 border-b border-white/10 mb-8"
                        >
                            {TABS.map((tab) => {
                                const active = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setActiveTab(tab.id)}
                                        className={cn(
                                            'relative pb-3 -mb-px font-mono text-[11px] uppercase tracking-[0.18em] transition-colors border-b-2 whitespace-nowrap',
                                            active
                                                ? 'border-primary text-primary'
                                                : 'border-transparent text-zinc-500 hover:text-zinc-200'
                                        )}
                                    >
                                        <span className={cn('mr-1.5', active ? 'text-primary/80' : 'text-zinc-600')}>
                                            {tab.index}
                                        </span>
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="min-h-[430px] flex flex-col justify-center">
                            <AnimatePresence mode="wait">
                                {activeTab === 'profile' && <ProfileTab key="profile" />}
                                {activeTab === 'craft' && <CraftTab key="craft" />}
                                {activeTab === 'highlights' && <HighlightsTab key="highlights" />}
                            </AnimatePresence>
                        </div>
                    </div>

                    <div className="w-full lg:w-[46%] h-[44vh] min-h-[300px] lg:h-[720px] relative order-2 flex items-center justify-center">
                        <div className="absolute inset-0 z-10 pointer-events-none select-none hidden sm:block">
                            <div className="absolute top-10 right-0 font-mono text-[9px] text-zinc-500/60 flex flex-col items-end gap-1">
                                <span>COORD: 10.7769° N, 106.7009° E</span>
                                <span>DRAG MODEL TO ORBIT</span>
                            </div>
                        </div>
                        <div className="w-full h-full relative z-0">
                            <HeroModel />
                        </div>
                    </div>
                </div>
            </div>

            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden md:flex flex-col items-center gap-2 text-zinc-500 z-10 opacity-50 mix-blend-screen pointer-events-none">
                <span className="text-[9px] font-mono tracking-[0.3em] uppercase">Scroll</span>
                <ChevronDown className="animate-bounce" size={16} strokeWidth={1} />
            </div>
        </section>
    );
};

const ProfileTab = () => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.22 }}
        className="flex flex-col justify-center"
    >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6 font-mono text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-2 text-zinc-400">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                HO CHI MINH CITY, VN
            </span>
            <span className="text-zinc-700">{'·'}</span>
            <a
                href="https://billthedevstudio.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-zinc-400 hover:text-primary transition-colors inline-flex items-center gap-1"
            >
                Founder @ Bill The Dev <ExternalLink size={11} aria-hidden />
            </a>
        </div>

        <p className="text-zinc-500 text-xl md:text-2xl font-light tracking-wide mb-2 font-mono">
            Hello, I am
        </p>
        <h1 className="text-5xl md:text-7xl lg:text-[84px] font-black tracking-tighter leading-[0.95] mb-6 text-zinc-100">
            <GlitchText text={resumeData.profile.name.toUpperCase()} />
        </h1>

        <div className="flex items-center gap-4 mb-7">
            <span className="text-primary font-mono text-base md:text-xl">
                {`// ${resumeData.profile.title}`}
            </span>
            <span className="h-px flex-1 bg-gradient-to-r from-white/10 to-transparent" />
        </div>

        <div className="mb-9 max-w-lg pl-5 border-l-2 border-primary/60">
            <p className="text-zinc-400 text-base leading-relaxed font-light">
                Founder of <span className="text-zinc-200 font-medium">Bill The Dev Studio</span>, passionate about
                building and{' '}
                <span className="text-zinc-200 font-medium">shipping games across mobile, VR, and WebGL</span> — with
                deep expertise in{' '}
                <span className="text-zinc-200 font-medium">adapting creator IPs into playable games</span>.
            </p>
        </div>

        <div className="flex flex-col gap-6">
            <div className="flex flex-wrap gap-4 items-center">
                <DownloadBtn href="/Bill_Resume.pdf" text="Download CV" />
                <Link
                    href="/arcade"
                    className="group relative inline-flex items-center gap-3 px-8 py-4 bg-primary overflow-hidden border border-primary hover:bg-white hover:border-white transition-colors duration-300"
                >
                    <span className="relative z-10 font-mono font-bold tracking-wider text-black uppercase flex items-center gap-2">
                        <Gamepad2 size={18} aria-hidden />
                        Play My Games
                    </span>
                </Link>
            </div>

            <div className="flex items-center gap-5">
                {resumeData.socials.map((social) => {
                    const Icon = SOCIAL_ICONS[social.platform] || ExternalLink;
                    return (
                        <a
                            key={social.platform}
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${social.platform} profile`}
                            className="text-zinc-500 hover:text-primary transition-colors duration-200"
                        >
                            <Icon size={20} strokeWidth={1.5} />
                        </a>
                    );
                })}
            </div>
        </div>
    </motion.div>
);

const CraftTab = () => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-xl"
    >
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-zinc-500 mb-5">
            Where engineering meets look-dev
        </p>

        <div className="divide-y divide-white/10 border-y border-white/10">
            {CRAFT_PILLARS.map((item) => (
                <div key={item.index} className="py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
                        <h3 className="text-base font-bold text-zinc-100">
                            <span className="font-mono text-xs text-primary mr-2.5">{item.index}</span>
                            {item.title}
                        </h3>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-primary/90">
                            {item.metric}
                        </span>
                    </div>
                    <p className="text-sm text-zinc-400 leading-relaxed pl-7">
                        {item.detail}
                    </p>
                </div>
            ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] text-zinc-500">
            {CORE_STACK.map((tech, idx) => (
                <span key={tech} className="inline-flex items-center gap-3">
                    <span className="text-zinc-300">{tech}</span>
                    {idx < CORE_STACK.length - 1 && <span className="text-zinc-700">{'·'}</span>}
                </span>
            ))}
        </div>
    </motion.div>
);

const HighlightsTab = () => (
    <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-xl"
    >
        <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-zinc-500 mb-5">
            Selected shipped milestones
        </p>

        <div className="divide-y divide-white/10 border-y border-white/10">
            {CAREER_HIGHLIGHTS.map((item) => (
                <div key={item.title} className="py-3.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                        <div className="flex items-baseline gap-2.5">
                            <h3 className="text-sm font-bold text-zinc-100">{item.title}</h3>
                            <span className="font-mono text-[11px] text-zinc-500">{item.org}</span>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-primary">
                            {item.metric}
                        </span>
                    </div>
                    <p className="text-xs text-zinc-400 leading-relaxed">
                        {item.summary}
                    </p>
                </div>
            ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-6 font-mono text-xs">
            <a href="#productions" className="inline-flex items-center gap-1.5 text-primary hover:text-white transition-colors">
                Inspect shipped work <ArrowDownRight size={14} aria-hidden />
            </a>
            <a href="#experience" className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors">
                Full timeline <ArrowDownRight size={14} aria-hidden />
            </a>
        </div>
    </motion.div>
);
