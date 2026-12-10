'use client';
import { resumeData } from '@/data/resume';
import { useStore } from '@/hooks/useStore';
import Image from 'next/image';
import { getAssetPath } from '@/lib/utils';
import { motion } from 'framer-motion';

export const TrustedBy = () => {
    const { openModal } = useStore();
    const companies = resumeData.companies || [];

    if (companies.length === 0) return null;

    const handleCompanyClick = (company: any, idx: number) => {
        openModal({
            id: 20000 + idx,
            title: `${company.name}`,
            category: 'Engineering Experience',
            type: 'image',
            src: company.modal_img || company.logo || '',
            url: company.url,
            tags: [company.role || 'Engineer', company.name],
            description: company.story || 'No details available.',
            gallery: company.gallery,
        });
    };

    return (
        <section className="py-20 border-b border-white/5 bg-black/70 relative z-20">
            <div className="container mx-auto max-w-6xl px-6">
                <div className="flex flex-col items-center text-center mb-14">
                    <span className="font-mono text-primary text-xs tracking-[0.35em] uppercase mb-3">
                        {'00 // Track Record'}
                    </span>
                    <h2 className="text-3xl md:text-4xl font-bold text-zinc-100 tracking-tight mb-2">
                        Teams &amp; studios I&apos;ve shipped with
                    </h2>
                    <p className="text-xs font-mono text-zinc-500">
                        Click any logo for the engineering story behind the role.
                    </p>
                </div>

                <div className="flex flex-wrap justify-center items-center gap-x-14 gap-y-12">
                    {companies.map((company, idx) => (
                        <motion.button
                            key={company.name}
                            type="button"
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: idx * 0.08 }}
                            onClick={() => handleCompanyClick(company, idx)}
                            className="group relative flex flex-col items-center gap-3 focus:outline-none"
                        >
                            <div className="relative w-36 h-16 md:w-44 md:h-20 transition-transform duration-300 group-hover:scale-105 opacity-85 group-hover:opacity-100">
                                {company.logo ? (
                                    <Image
                                        src={getAssetPath(company.logo)}
                                        alt={company.name}
                                        fill
                                        className="object-contain"
                                        unoptimized
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center border border-white/10 bg-[#0c0c0e]">
                                        <span className="text-sm font-bold font-mono text-zinc-300">
                                            {company.name}
                                        </span>
                                    </div>
                                )}
                            </div>
                            <span className="text-[10px] font-mono text-zinc-400 group-hover:text-primary bg-[#0c0c0e] px-2.5 py-0.5 border border-white/10 group-hover:border-primary/40 transition-colors whitespace-nowrap">
                                {company.role}
                            </span>
                        </motion.button>
                    ))}
                </div>
            </div>
        </section>
    );
};
