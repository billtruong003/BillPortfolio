import { resumeData } from '@/data/resume';

export const Testimonials = () => {
    if (!resumeData.testimonials?.length) return null;

    return (
        <section className="py-24 px-6 relative z-20">
            <div className="container mx-auto max-w-6xl">
                <div className="mb-12">
                    <span className="font-mono text-primary text-xs tracking-[0.4em] uppercase block mb-2">
                        Endorsements
                    </span>
                    <h2 className="text-3xl font-bold text-zinc-100 tracking-tight">
                        What collaborators say
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {resumeData.testimonials.map((item, idx) => (
                        <figure
                            key={idx}
                            className="flex flex-col justify-between gap-6 p-6 bg-[#0c0c0e]/90 border border-white/10 hover:border-primary/35 transition-colors"
                        >
                            <div>
                                <div className="font-mono text-[11px] text-zinc-500 uppercase tracking-widest mb-4">
                                    {String(idx + 1).padStart(2, '0')}
                                </div>
                                <blockquote className="text-zinc-300 text-sm leading-relaxed">
                                    &ldquo;{item.quote}&rdquo;
                                </blockquote>
                            </div>

                            <figcaption className="pt-4 border-t border-white/10">
                                <div className="text-zinc-100 font-semibold text-sm">{item.author}</div>
                                <div className="text-primary/85 text-xs font-mono mt-0.5">{item.role}</div>
                            </figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </section>
    );
};
