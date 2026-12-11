'use client';
import { motion } from 'framer-motion';

export const ImpactNumbers = ({ gameCount, docCount }: { gameCount: number; docCount: number }) => {
    const stats = [
        { value: 'IP → Game', label: 'Creator IP Adaptation', sub: 'Founder · Bill The Dev Studio' },
        { value: String(gameCount), label: 'Playable Builds', sub: 'Play live in Game Arcade' },
        { value: '2.5M+', label: 'YouTube Views', sub: 'Creator across 3 channels' },
        { value: String(docCount), label: 'Interactive Docs', sub: '9 tracks · Live WebGL GLSL' },
    ];

    return (
        <section className="relative z-20 border-y border-white/10 bg-[#070709]/90 backdrop-blur-md">
            <div className="container mx-auto max-w-6xl px-6">
                <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">
                    {stats.map((stat, idx) => (
                        <motion.div
                            key={stat.label}
                            initial={{ opacity: 0, y: 14 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.08 }}
                            className="py-8 px-4 md:px-6 text-center"
                        >
                            <div className="text-3xl md:text-4xl font-black text-primary mb-2 font-mono tracking-tight leading-none">
                                {stat.value}
                            </div>
                            <div className="text-xs font-bold text-zinc-100 uppercase tracking-[0.16em] mb-1">
                                {stat.label}
                            </div>
                            <div className="text-[11px] text-zinc-500 font-mono">
                                {stat.sub}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};
