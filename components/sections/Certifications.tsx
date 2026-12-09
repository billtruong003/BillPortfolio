import { ExternalLink } from 'lucide-react';
import { resumeData } from '@/data/resume';

const CARD_CLASS =
    'group relative flex items-center justify-between gap-4 p-4 bg-[#0c0c0e]/90 border border-white/10 transition-colors min-w-[280px] flex-1 max-w-sm';

export const Certifications = () => {
    return (
        <section className="py-16 px-6 border-b border-white/5 bg-[#080808] relative z-20">
            <div className="container mx-auto max-w-6xl">
                <div className="mb-8">
                    <span className="font-mono text-primary text-xs tracking-[0.4em] uppercase block mb-2">
                        Credentials
                    </span>
                    <h3 className="text-2xl text-zinc-100 font-bold tracking-tight">Certifications &amp; Awards</h3>
                </div>

                <div className="flex flex-wrap gap-4">
                    {resumeData.certifications.map((cert, idx) => {
                        const body = (
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2 mb-1">
                                    <span className="font-mono text-[11px] text-primary/85 uppercase tracking-wider">
                                        {cert.issuer}
                                    </span>
                                    <span className="font-mono text-[11px] text-zinc-500">{cert.date}</span>
                                </div>
                                <div className="text-zinc-100 font-semibold text-sm group-hover:text-primary transition-colors">
                                    {cert.name}
                                </div>
                            </div>
                        );

                        if (!cert.url) {
                            return (
                                <div key={idx} className={CARD_CLASS}>
                                    {body}
                                </div>
                            );
                        }

                        return (
                            <a
                                key={idx}
                                href={cert.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`${CARD_CLASS} hover:border-primary/45`}
                            >
                                {body}
                                <ExternalLink size={14} className="text-zinc-600 group-hover:text-primary shrink-0 transition-colors" />
                            </a>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
