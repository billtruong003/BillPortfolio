'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Youtube, ExternalLink, Loader2 } from 'lucide-react';
import { CHANNELS as CHANNEL_SOURCE } from '@/data/channels';

interface ChannelStats {
    title: string;
    customUrl: string;
    thumbnail: string;
    subscriberCount: string;
    viewCount: string;
    videoCount: string;
    description: string;
}

const formatCount = (num: string | number): string => {
    const n = typeof num === 'string' ? parseInt(num, 10) : num;
    if (isNaN(n)) return '—';
    if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
    if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
    return n.toString();
};

const StatCell = ({ label, value }: { label: string; value: string }) => (
    <div className="py-2 text-center bg-black/40 border border-white/5">
        <div className="text-sm font-bold font-mono text-zinc-100 tabular-nums">{value}</div>
        <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mt-0.5">{label}</div>
    </div>
);

const ChannelCard = ({
    index,
    channel,
    stats,
    loading,
}: {
    index: number;
    channel: (typeof CHANNEL_SOURCE)[number];
    stats: ChannelStats | null;
    loading: boolean;
}) => {
    const url = `https://www.youtube.com/${channel.handle}`;

    return (
        <motion.a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.08 }}
            className="group flex flex-col justify-between p-5 bg-[#0c0c0e] border border-white/10 hover:border-primary/45 transition-colors duration-200"
        >
            <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 border border-white/10 bg-zinc-950 overflow-hidden shrink-0 flex items-center justify-center">
                            {stats?.thumbnail ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={stats.thumbnail} alt={stats.title} className="w-full h-full object-cover" />
                            ) : (
                                <Youtube size={18} className="text-primary/80" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-base font-bold text-zinc-100 group-hover:text-primary transition-colors truncate">
                                {stats?.title || channel.title}
                            </h3>
                            <span className="text-[11px] font-mono text-primary/80 block truncate">
                                {channel.handle}
                            </span>
                        </div>
                    </div>
                    <ExternalLink size={14} className="text-zinc-600 group-hover:text-primary shrink-0 transition-colors" />
                </div>

                <p className="text-xs text-zinc-400 leading-relaxed mb-5">
                    {channel.label}
                </p>
            </div>

            <div className="pt-4 border-t border-white/10">
                {loading ? (
                    <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 py-1.5">
                        <Loader2 className="animate-spin text-primary" size={13} />
                        <span>Loading stats...</span>
                    </div>
                ) : stats ? (
                    <div className="grid grid-cols-3 gap-2">
                        <StatCell label="Subs" value={formatCount(stats.subscriberCount || '0')} />
                        <StatCell label="Views" value={formatCount(stats.viewCount || '0')} />
                        <StatCell label="Videos" value={formatCount(stats.videoCount || '0')} />
                    </div>
                ) : (
                    <span className="font-mono text-xs text-zinc-400 group-hover:text-primary transition-colors">
                        Open channel →
                    </span>
                )}
            </div>
        </motion.a>
    );
};

export const YouTubeChannels = () => {
    const [statsMap, setStatsMap] = useState<Record<string, ChannelStats>>({});
    const [loading, setLoading] = useState(true);

    const fetchStats = useCallback(async () => {
        try {
            const channelIds = CHANNEL_SOURCE.map((c) => c.id).filter((id) => !id.includes('xxx'));
            const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;

            if (channelIds.length === 0 || !apiKey) {
                setLoading(false);
                return;
            }

            const url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelIds.join(',')}&key=${apiKey}`;
            const res = await fetch(url);
            if (!res.ok) {
                setLoading(false);
                return;
            }

            const data = await res.json();
            const map: Record<string, ChannelStats> = {};
            for (const item of data.items || []) {
                map[item.id] = {
                    title: item.snippet.title,
                    customUrl: item.snippet.customUrl || '',
                    thumbnail: item.snippet.thumbnails?.medium?.url || '',
                    subscriberCount: item.statistics.subscriberCount || '0',
                    viewCount: item.statistics.viewCount || '0',
                    videoCount: item.statistics.videoCount || '0',
                    description: item.snippet.description || '',
                };
            }
            setStatsMap(map);
        } catch {
            // silent fallback to static links
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStats();
        const interval = setInterval(fetchStats, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [fetchStats]);

    const totalViews = Object.values(statsMap).reduce((sum, s) => sum + parseInt(s.viewCount || '0', 10), 0);

    return (
        <section className="py-20 px-6 border-y border-white/5 bg-[#080808] relative z-20">
            <div className="container mx-auto max-w-6xl">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                    <div>
                        <span className="font-mono text-primary text-xs tracking-[0.35em] uppercase block mb-2">
                            {'Content // YouTube'}
                        </span>
                        <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
                            Devlogs, Shaders &amp; Experiments
                        </h2>
                        <p className="text-zinc-500 text-sm mt-2 max-w-xl">
                            Three channels documenting Unity engineering, VR gameplay tests, and reinforcement-learning experiments.
                        </p>
                    </div>

                    {!loading && totalViews > 0 && (
                        <div className="px-4 py-2 border border-primary/30 bg-primary/10 font-mono text-xs text-primary shrink-0">
                            {formatCount(totalViews)} total views
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {CHANNEL_SOURCE.map((channel, idx) => (
                        <ChannelCard
                            key={channel.id}
                            index={idx}
                            channel={channel}
                            stats={statsMap[channel.id] || null}
                            loading={loading}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
};
