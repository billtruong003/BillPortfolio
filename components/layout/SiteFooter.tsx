import Link from 'next/link';
import { SITE } from '@/lib/site';
import { resumeData } from '@/data/resume';
import { NAV_LINKS } from '@/lib/nav';

const PLATFORM_LABELS: Record<string, string> = {
    github: 'GitHub',
    linkedin: 'LinkedIn',
    youtube: 'YouTube',
    facebook: 'Facebook',
    itch: 'itch.io',
};

export const SiteFooter = () => (
    <footer className="relative z-10 border-t border-white/5 bg-black/60 backdrop-blur-md">
        <div className="container mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-10 text-sm">
            <div>
                <p className="font-mono font-bold text-zinc-100">{SITE.name}</p>
                <p className="mt-2 text-zinc-400">{SITE.title}</p>
                <p className="mt-2 text-zinc-400">
                    Founder of <a href="https://billthedevstudio.com/" className="text-primary underline decoration-primary/50 underline-offset-4 hover:decoration-primary">Bill The Dev</a>, an indie game studio
                </p>
                <a href={`mailto:${SITE.email}`} className="mt-4 inline-block text-primary hover:underline underline-offset-4">
                    {SITE.email}
                </a>
            </div>

            <nav aria-label="Footer">
                <ul className="space-y-2">
                    {[...NAV_LINKS, { label: 'About', href: '/about', external: false }, { label: 'Contact', href: '/#contact', external: false }].map((link) => (
                        <li key={link.href}>
                            {link.external ? (
                                <a href={link.href} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-primary transition-colors">{link.label}</a>
                            ) : (
                                <Link href={link.href} className="text-zinc-400 hover:text-primary transition-colors">{link.label}</Link>
                            )}
                        </li>
                    ))}
                </ul>
            </nav>

            <ul className="space-y-2">
                {resumeData.socials.map((s) => (
                    <li key={s.platform}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-primary">
                            {PLATFORM_LABELS[s.platform] ?? s.platform}
                        </a>
                    </li>
                ))}
            </ul>
        </div>
        <p className="pb-8 text-center text-xs font-mono text-zinc-400">
            © {new Date().getFullYear()} {SITE.author}
        </p>
    </footer>
);
