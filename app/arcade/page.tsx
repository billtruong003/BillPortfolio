'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { GameArcade } from '@/components/sections/GameArcade';
import { SiteNav } from '@/components/layout/SiteNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { LiveBackground } from '@/components/canvas/LiveBackground';
import { WebGLGame, WebGLGameRegistry } from '@/types';
import { ArrowUpRight, Gamepad2, Loader2 } from 'lucide-react';
import { getAssetPath } from '@/lib/utils';

export default function ArcadePage() {
    const [games, setGames] = useState<WebGLGame[]>([]);
    const [loading, setLoading] = useState(true);
    const [autoPlayGameId, setAutoPlayGameId] = useState<string | null>(null);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const gameParam = params.get('game');
        if (gameParam) setAutoPlayGameId(gameParam);

        fetch(getAssetPath('/webgl-games/registry.json'))
            .then(res => {
                if (!res.ok) throw new Error('Registry not found');
                return res.json();
            })
            .then((data: WebGLGameRegistry) => {
                setGames(data.games || []);
                setLoading(false);
            })
            .catch(() => {
                setGames([]);
                setLoading(false);
            });
    }, []);

    return (
        <main className="relative min-h-screen bg-[#050505]">
            <LiveBackground />
            <SiteNav />

            <div className="relative z-10 pt-14">
                <div className="border-b border-white/10 bg-[#050505]/80 backdrop-blur-sm">
                    <div className="container mx-auto max-w-7xl px-6 py-3 flex items-center justify-between gap-4">
                        <span className="font-mono text-[11px] text-zinc-500 uppercase tracking-widest">
                            {games.length > 0 ? `${String(games.length).padStart(2, '0')} WebGL Builds` : 'WebGL Arcade'}
                        </span>
                        <a
                            href="https://play.billthedevstudio.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-primary font-mono text-xs uppercase tracking-wider hover:text-white transition-colors"
                        >
                            <span>Studio Games Portal</span>
                            <ArrowUpRight size={13} aria-hidden />
                        </a>
                    </div>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                        <Loader2 className="animate-spin text-primary" size={28} />
                        <span className="font-mono text-xs text-zinc-500 tracking-widest">LOADING_GAME_REGISTRY...</span>
                    </div>
                ) : games.length === 0 ? (
                    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-6 text-center">
                        <Gamepad2 size={56} className="text-zinc-800" />
                        <div>
                            <h1 className="text-2xl font-bold text-zinc-200 mb-2">No games deployed yet</h1>
                            <p className="text-zinc-500 text-sm max-w-md mx-auto mb-6">
                                Chưa có game nào trong registry. Để thêm game, build Unity WebGL rồi chạy:
                            </p>
                            <code className="px-4 py-2 bg-[#0c0c0e] text-primary font-mono text-xs border border-white/10 inline-block">
                                node scripts/add-game.mjs your-game-id --title &quot;Game Name&quot;
                            </code>
                        </div>
                        <Link
                            href="/"
                            className="mt-2 px-5 py-2.5 bg-[#0c0c0e] text-zinc-300 font-mono text-xs uppercase tracking-wider border border-white/10 hover:border-primary/50 hover:text-primary transition-colors"
                        >
                            ← Return to Portfolio
                        </Link>
                    </div>
                ) : (
                    <GameArcade games={games} autoPlayGameId={autoPlayGameId} />
                )}

                <SiteFooter />
            </div>
        </main>
    );
}
