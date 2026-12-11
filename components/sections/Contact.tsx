'use client';
import { useEffect, useState } from 'react';
import { Mail, Linkedin, Github, Send, CheckCircle2, AlertTriangle } from 'lucide-react';
import { SITE } from '@/lib/site';
import { CONTACT_TOPICS } from '@/data/services';
import { SELECT_TOPIC_EVENT } from '@/components/sections/Services';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { track } from '@/lib/analytics';

// FormSubmit forwards the JSON body to this inbox. The first submission sends
// an activation email that has to be confirmed once before messages arrive.
const FORM_ENDPOINT = `https://formsubmit.co/ajax/${SITE.email}`;

const DIRECT_LINKS = [
    { label: SITE.email, href: `mailto:${SITE.email}`, icon: Mail },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/billtruong003/', icon: Linkedin },
    { label: 'GitHub', href: 'https://github.com/billtruong003', icon: Github },
];

type Status = 'idle' | 'sending' | 'sent' | 'error';

const FIELD =
    'w-full px-4 py-3 bg-black/60 border border-white/10 text-zinc-100 text-sm placeholder:text-zinc-600 focus:outline-none focus:border-primary transition-colors';

export const Contact = () => {
    const [topic, setTopic] = useState(CONTACT_TOPICS[0].id);
    const [status, setStatus] = useState<Status>('idle');

    useEffect(() => {
        const onSelect = (e: Event) => setTopic((e as CustomEvent<string>).detail);
        window.addEventListener(SELECT_TOPIC_EVENT, onSelect);
        return () => window.removeEventListener(SELECT_TOPIC_EVENT, onSelect);
    }, []);

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = Object.fromEntries(new FormData(form));
        const topicTitle = CONTACT_TOPICS.find((t) => t.id === data.topic)?.title ?? 'General';

        setStatus('sending');
        try {
            const res = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    ...data,
                    topic: topicTitle,
                    _subject: `[billthedev.com] ${topicTitle}: ${data.name}`,
                    _replyto: data.email,
                    _template: 'table',
                    _captcha: 'false',
                }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || String(json.success) !== 'true') throw new Error(json.message);
            track('contact_submit', { topic: topicTitle });
            setStatus('sent');
            form.reset();
        } catch {
            setStatus('error');
        }
    };

    return (
        <section id="contact" className="py-24 px-6 relative z-20 scroll-mt-20 border-t border-white/5">
            <div className="container mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-5 gap-12">
                <div className="lg:col-span-2">
                    <SectionHeading eyebrow="04 // Contact" title="Let's talk engineering">
                        Open to Senior Unity Engineer, Technical Artist, and select technical collaborations. For studio outsourcing or game production inquiries, visit{' '}
                        <a href="https://billthedevstudio.com/" target="_blank" rel="noopener noreferrer" className="text-primary underline decoration-primary/40 underline-offset-4 hover:decoration-primary">
                            billthedevstudio.com
                        </a>.
                    </SectionHeading>

                    <ul className="space-y-3">
                        {DIRECT_LINKS.map((link) => (
                            <li key={link.href}>
                                <a
                                    href={link.href}
                                    target={link.href.startsWith('mailto') ? undefined : '_blank'}
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-3 font-mono text-sm text-zinc-400 hover:text-primary transition-colors"
                                >
                                    <link.icon size={16} aria-hidden />
                                    {link.label}
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>

                <form onSubmit={onSubmit} className="lg:col-span-3 space-y-5 p-6 md:p-8 bg-[#0c0c0e]/90 border border-white/10 backdrop-blur-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <label className="block">
                            <span className="block mb-2 font-mono text-xs uppercase tracking-wider text-zinc-400">Name</span>
                            <input name="name" required autoComplete="name" className={FIELD} />
                        </label>
                        <label className="block">
                            <span className="block mb-2 font-mono text-xs uppercase tracking-wider text-zinc-400">Email</span>
                            <input name="email" type="email" required autoComplete="email" className={FIELD} />
                        </label>
                    </div>

                    <label className="block">
                        <span className="block mb-2 font-mono text-xs uppercase tracking-wider text-zinc-400">Topic</span>
                        <select name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={FIELD}>
                            {CONTACT_TOPICS.map((t) => (
                                <option key={t.id} value={t.id} className="bg-zinc-950">{t.title}</option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="block mb-2 font-mono text-xs uppercase tracking-wider text-zinc-400">Team / Context <span className="text-zinc-600">(optional)</span></span>
                        <input name="context" placeholder="e.g. Studio name, role, or project scope" className={FIELD} />
                    </label>

                    <label className="block">
                        <span className="block mb-2 font-mono text-xs uppercase tracking-wider text-zinc-400">Message</span>
                        <textarea name="message" required rows={4} className={FIELD} placeholder="Tell me about the team, technical challenge, or timeline." />
                    </label>

                    <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                        <button
                            type="submit"
                            disabled={status === 'sending'}
                            className="inline-flex items-center gap-2.5 px-7 py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-black bg-primary border border-primary hover:bg-white hover:border-white disabled:opacity-60 transition-colors"
                        >
                            <Send size={14} aria-hidden />
                            {status === 'sending' ? 'Sending…' : 'Send Message'}
                        </button>

                        <p role="status" className="text-sm">
                            {status === 'sent' && (
                                <span className="inline-flex items-center gap-2 text-emerald-400">
                                    <CheckCircle2 size={16} aria-hidden /> Thanks, your message is on its way.
                                </span>
                            )}
                            {status === 'error' && (
                                <span className="inline-flex items-center gap-2 text-amber-300">
                                    <AlertTriangle size={16} aria-hidden />
                                    Could not send. Email me at{' '}
                                    <a href={`mailto:${SITE.email}`} className="underline">{SITE.email}</a>
                                </span>
                            )}
                        </p>
                    </div>
                </form>
            </div>
        </section>
    );
};
