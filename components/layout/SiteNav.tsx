'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { SITE } from '@/lib/site';
import { NAV_LINKS } from '@/lib/nav';
import { cn } from '@/lib/utils';

export const SiteNav = () => {
    const [open, setOpen] = useState(false);
    const pathname = usePathname() || '/';
    const isHome = pathname === '/';
    const [visible, setVisible] = useState(!isHome);

    useEffect(() => {
        if (!isHome) {
            setVisible(true);
            return;
        }
        const onScroll = () => setVisible(window.scrollY > 420);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, [isHome]);

    const isActive = (href: string) => {
        if (href.startsWith('http') || href.startsWith('/#')) return false;
        return pathname === href || pathname.startsWith(`${href}/`);
    };

    return (
        <header
            className={cn(
                'fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-[#050505]/85 backdrop-blur-md transition-all duration-300',
                visible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
            )}
        >
            <nav aria-label="Main" className="container mx-auto px-6 h-14 flex items-center justify-between">
                <Link
                    href="/"
                    className="font-mono text-xs font-bold tracking-[0.2em] uppercase text-zinc-100 hover:text-primary transition-colors whitespace-nowrap"
                >
                    {SITE.name}
                </Link>

                <ul className="hidden md:flex items-center gap-7 font-mono text-xs uppercase tracking-widest">
                    {NAV_LINKS.map((link) => {
                        const active = isActive(link.href);
                        return (
                            <li key={link.href}>
                                {link.external ? (
                                    <a
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-zinc-400 hover:text-primary transition-colors whitespace-nowrap"
                                    >
                                        {link.label}
                                    </a>
                                ) : (
                                    <Link
                                        href={link.href}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn(
                                            'relative py-1 transition-colors whitespace-nowrap',
                                            active ? 'text-primary' : 'text-zinc-400 hover:text-zinc-100'
                                        )}
                                    >
                                        {link.label}
                                        {active && <span className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-primary" />}
                                    </Link>
                                )}
                            </li>
                        );
                    })}
                </ul>

                <div className="flex items-center gap-3">
                    <Link
                        href="/#contact"
                        className="hidden sm:inline-flex px-3.5 py-1.5 font-mono text-xs uppercase tracking-widest text-zinc-300 border border-white/15 hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
                    >
                        Contact
                    </Link>
                    <button
                        type="button"
                        onClick={() => setOpen((o) => !o)}
                        aria-expanded={open}
                        aria-controls="mobile-nav"
                        aria-label={open ? 'Close menu' : 'Open menu'}
                        className="md:hidden p-2 text-zinc-300 hover:text-primary"
                    >
                        {open ? <X size={20} /> : <Menu size={20} />}
                    </button>
                </div>
            </nav>

            {open && (
                <ul id="mobile-nav" className="md:hidden border-t border-white/10 bg-[#050505]/95 px-6 py-4 space-y-1 font-mono text-xs uppercase tracking-widest">
                    {[...NAV_LINKS, { label: 'Contact', href: '/#contact', external: false }].map((link) => (
                        <li key={link.href}>
                            {link.external ? (
                                <a
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => setOpen(false)}
                                    className="block py-3 text-zinc-300 hover:text-primary"
                                >
                                    {link.label}
                                </a>
                            ) : (
                                <Link
                                    href={link.href}
                                    onClick={() => setOpen(false)}
                                    className={cn(
                                        'block py-3 transition-colors',
                                        isActive(link.href) ? 'text-primary' : 'text-zinc-300 hover:text-primary'
                                    )}
                                >
                                    {link.label}
                                </Link>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </header>
    );
};
