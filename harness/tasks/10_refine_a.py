"""Phase REFA: Map Hybrid Classic 3D (b06bfde visual soul) + Raw Three.js engine + Clean De-AI Lab into BillPortfolio."""
from dsl import T, C, cmd, doc, manual, gate_task

PHASE = {
    "key": "REFA",
    "order": 1,
    "name": "Portfolio A-Refined (Classic 3D + Clean Lab)",
    "goal": "Restore the personal Classic 3D + fine circular particles identity of b06bfde using lightweight raw Three.js, clean broken images, and remove all AI footprints from /lab and /docs.",
    "gate": "TypeScript, ESLint, full Next.js static export (205 pages), and real Desktop+Mobile browser visual verification all pass cleanly; hosted locally for Bill to review.",
    "armed": True,
}

IDEAS = {
    "I-FONT": {"name": "Hybrid Outfit (EN) + Be Vietnam Pro (VI) & clean prose", "group": "foundation"},
    "I-3D": {"name": "Raw Three.js close-up hologram + soft circular particles", "group": "hero"},
    "I-HOME": {"name": "Pure Hero without topbar clutter, scroll-reveal nav, zero broken images", "group": "home"},
    "I-LAB": {"name": "De-AI Dev Lab & Docs (zero emojis, editorial dark-amber)", "group": "lab"},
    "I-QA": {"name": "Full static build + automated browser visual audit", "group": "qa"},
}

TASKS = [
    T(
        "T-REFA-01",
        "Hybrid typography, clean lab prose CSS & GLB pipeline",
        "REFA",
        1,
        "S",
        owns=[
            "app/layout.tsx",
            "app/globals.css",
            "scripts/optimize-assets.mjs",
            "public/models/hero-model.glb",
        ],
        removes=["public/models/hero-model.glb.original"],
        ideas=["I-FONT"],
        work=(
            "Restore Outfit for English display/UI and load Be_Vietnam_Pro exclusively for [lang='vi'] in app/layout.tsx and app/globals.css. "
            "Replace all AI indigo (#4c6ef5 / #818cf8) lesson diagram styles in app/globals.css with clean #0c0c0e + #FFB84D editorial styles. "
            "Fix scripts/optimize-assets.mjs to register ALL_EXTENSIONS and stop writing .original backups into public/models/. "
            "Delete dead 1.5MB public/models/hero-model.glb.original and quantize hero-model.glb."
        ),
        avoid="Do not use Lexend for English headings; do not leave any #4c6ef5 indigo classes in globals.css.",
        criteria=[
            C(
                "Outfit + Be_Vietnam_Pro configured and AI indigo purged from globals.css",
                doc("app/layout.tsx", "Outfit", "Be_Vietnam_Pro", "--font-vi"),
                doc("app/globals.css", '[lang="vi"]', "--font-vi"),
                cmd(
                    [
                        "python", "-c",
                        "s=open('app/globals.css',encoding='utf-8').read(); "
                        "assert '#4c6ef5' not in s.lower() and '#818cf8' not in s.lower(), 'indigo still present'; "
                        "import os; assert not os.path.exists('public/models/hero-model.glb.original'), '.original still exists'; "
                        "print('PROSE_AND_GLB_CLEAN')"
                    ],
                    name="prose-and-glb-check",
                    expect="PROSE_AND_GLB_CLEAN",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-01"),
            ),
        ],
    ),
    T(
        "T-REFA-02",
        "Raw Three.js close-up hologram Hero3D + fine circular particles",
        "REFA",
        2,
        "M",
        deps=["T-REFA-01"],
        owns=[
            "components/canvas/Hero3D.tsx",
            "components/canvas/LiveBackground.tsx",
            "hooks/useLive3D.ts",
            "components/sections/Hero.tsx",
        ],
        ideas=["I-3D"],
        work=(
            "Rewrite Hero3D.tsx in raw Three.js (no @react-three/fiber, no @react-three/drei, no ContactShadows) keeping b06bfde's iconic "
            "close-up dramatic hologram look (deep #2A1805 core + glowing #FFB84D Fresnel rim + subtle scanlines, drag-to-orbit, offscreen pause). "
            "Rewrite LiveBackground.tsx in raw Three.js with a procedural circular radial-alpha sprite texture so starfield particles are "
            "ultra-fine soft pinpoints (never square blocks), pausing when hidden. "
            "Restore b06bfde's 3-tab HUD Hero (Terminal/Cpu/Network icons, System::Ready, BILL TRUONG, // title, 2 CTAs Download CV + Play My Games, socials, COORD/ALTITUDE)."
        ),
        avoid="Never render square particles; never pull @react-three/fiber or @react-three/drei in Hero3D or LiveBackground; never add cheesy SVG reticles or scan beams.",
        criteria=[
            C(
                "Hero3D and LiveBackground use raw Three.js with circular sprite particles and zero R3F/Drei",
                cmd(
                    [
                        "python", "-c",
                        "h=open('components/canvas/Hero3D.tsx',encoding='utf-8').read(); "
                        "b=open('components/canvas/LiveBackground.tsx',encoding='utf-8').read(); "
                        "assert '@react-three/fiber' not in h and '@react-three/drei' not in h, 'Hero3D imports R3F/drei'; "
                        "assert '@react-three/fiber' not in b and '@react-three/drei' not in b, 'LiveBackground imports R3F/drei'; "
                        "assert 'CanvasTexture' in b and 'createRadialGradient' in b, 'LiveBackground missing circular sprite texture'; "
                        "print('RAW_THREE_VERIFIED')"
                    ],
                    name="raw-three-check",
                    expect="RAW_THREE_VERIFIED",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-02"),
            ),
        ],
    ),
    T(
        "T-REFA-03",
        "Homepage personal cadence, scroll-reveal nav, clean images & Lucy",
        "REFA",
        3,
        "M",
        deps=["T-REFA-02"],
        owns=[
            "app/page.tsx",
            "components/layout/SiteNav.tsx",
            "lib/nav.ts",
            "components/layout/SiteFooter.tsx",
            "components/sections/BigProductions.tsx",
            "components/sections/Experience.tsx",
            "components/sections/Portfolio.tsx",
            "components/sections/Testimonials.tsx",
            "components/sections/Certifications.tsx",
            "components/sections/Contact.tsx",
            "components/overlay/Lucy.tsx",
            "data/resume.json",
        ],
        ideas=["I-HOME"],
        work=(
            "Make SiteNav appear on `/` only after scrolling past the Hero (keep Hero 100% pure atmospheric b06bfde), while staying visible on inner pages (/lab, /arcade, /docs, /about) with 5 clean links and active state. "
            "Streamline app/page.tsx to the personal portfolio flow (Hero -> ImpactNumbers -> TrustedBy -> Experience -> BigProductions -> Testimonials -> YouTubeChannels -> Portfolio -> compact Interactive Lab CTA -> Certifications -> Contact). "
            "Fix broken external Applaydu logo in data/resume.json to use local /image/life/gameloftscreen.webp. "
            "Harmonize Lucy.tsx so it only reveals after scrolling past the Hero with a cohesive dark-glass rounded visual-novel frame."
        ),
        avoid="Do not put 4-card Services sales section at the top of the homepage; do not let mobile nav wrap onto 2 lines.",
        criteria=[
            C(
                "Zero broken local asset references in data/resume.json and no ORB-blocked globalbrandsmagazine URL",
                cmd(
                    [
                        "python", "-c",
                        "import json, os; d=open('data/resume.json',encoding='utf-8').read(); "
                        "assert 'globalbrandsmagazine.com' not in d, 'ORB-blocked Applaydu URL still in resume.json'; "
                        "obj=json.loads(d); "
                        "imgs=[p.get('logo','') for p in obj.get('productions',[]) if p.get('logo','').startswith('/')]; "
                        "missing=[i for i in imgs if not os.path.exists('public'+i)]; "
                        "assert not missing, f'Missing local images: {missing}'; "
                        "print('RESUME_ASSETS_OK')"
                    ],
                    name="resume-assets-check",
                    expect="RESUME_ASSETS_OK",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-03"),
            ),
        ],
    ),
    T(
        "T-REFA-04",
        "De-AI Dev Lab (/lab), Vietnamese Docs (/docs) & unified Arcade",
        "REFA",
        4,
        "M",
        deps=["T-REFA-03"],
        owns=[
            "lib/series.ts",
            "app/lab/page.tsx",
            "app/lab/[slug]/page.tsx",
            "app/lab/series/[id]/page.tsx",
            "components/lab/PostGrid.tsx",
            "components/lab/PostCard.tsx",
            "components/lab/PostHeader.tsx",
            "components/lab/TableOfContents.tsx",
            "app/arcade/page.tsx",
            "app/docs/page.tsx",
            "app/docs/[track]/page.tsx",
            "app/docs/[track]/[slug]/page.tsx",
            "components/docs/DocsTabs.tsx",
        ],
        ideas=["I-LAB"],
        work=(
            "Remove all emojis and AI icon clutter from lib/series.ts, PostGrid, PostCard, PostHeader, TableOfContents, and Lab pages. "
            "Place article title & clean metadata ABOVE the cover image on /lab/[slug]/, use unified SiteNav + SiteFooter on /lab, /arcade, and /docs, "
            "add lang='vi' on /docs pages so Vietnamese renders in Be Vietnam Pro, and replace heavy R3F ParticleBackground on /arcade with lightweight LiveBackground."
        ),
        avoid="No emojis anywhere in Lab UI; no separate LabNav or BACK_TO_BASE navbar; no redundant Calendar/Clock/BookOpen icons on every card.",
        criteria=[
            C(
                "Zero UI emojis in Lab and Series files",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib; bad='🎮🍎🚀🏃💻🎨📚🧪'; "
                        "files=[pathlib.Path('lib/series.ts')]+list(pathlib.Path('components/lab').glob('*.tsx'))+list(pathlib.Path('app/lab').rglob('*.tsx')); "
                        "hits=[str(f) for f in files if any(ch in f.read_text(encoding='utf-8') for ch in bad)]; "
                        "assert not hits, f'Emojis remain in: {hits}'; "
                        "print('LAB_DE_AI_CLEAN')"
                    ],
                    name="lab-no-emoji-check",
                    expect="LAB_DE_AI_CLEAN",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-04"),
            ),
        ],
    ),
    T(
        "T-REFA-05",
        "Full Next.js static export + automated Desktop & Mobile visual QA",
        "REFA",
        5,
        "S",
        deps=["T-REFA-04"],
        owns=[
            "app/arcade/page.tsx",
            "public/webgl-games/registry.json",
        ],
        new=["harness/results/visual-verification.md"],
        ideas=["I-QA"],
        work=(
            "Run full `npm run build` (205 static pages), start localhost:3000, inspect Desktop 1440x900 & Mobile 390x844 via browser agent across "
            "/, /lab/, /lab/shader-dissolve-transition-urp/, /arcade/, and /docs/, visually verify screenshots pixel-by-pixel, and record metrics & evidence in harness/results/visual-verification.md."
        ),
        criteria=[
            C(
                "Full static production build succeeds cleanly (205 pages)",
                cmd(["cmd", "/c", "npm run build"], name="next-build", expect="Generating static pages", tier="fast"),
            ),
            C(
                "Visual verification report recorded with Desktop & Mobile evidence",
                doc("harness/results/visual-verification.md", "1440", "390", "Console errors: 0", "Horizontal overflow: 0"),
            ),
        ],
    ),
    T(
        "T-REFA-06",
        "Enable live raw Three.js 3D & starfield on all WebGL browsers (remove SwiftShader block)",
        "REFA",
        6,
        "S",
        deps=["T-REFA-05"],
        owns=[
            "hooks/useLive3D.ts",
            "components/canvas/Hero3D.tsx",
            "components/canvas/LiveBackground.tsx",
            "harness/results/visual-verification.md",
        ],
        ideas=["I-3D", "I-QA"],
        work=(
            "Remove the SwiftShader/llvmpipe block in hooks/useLive3D.ts so raw Three.js Hero3D and LiveBackground mount live on all WebGL-capable browsers "
            "(including embedded webviews and ANGLE software renderers). Respect prefers-reduced-motion by pausing auto-spin rather than hiding 3D. "
            "Tune Hero3D framing so the full fox hologram (ears to feet) fits cleanly with dramatic presence, rebuild static export, and visually verify 2 live WebGL canvases in browser."
        ),
        criteria=[
            C(
                "useLive3D does not block SwiftShader and raw Three.js stays R3F-free",
                cmd(
                    [
                        "python", "-c",
                        "u=open('hooks/useLive3D.ts',encoding='utf-8').read(); "
                        "assert 'swiftshader' not in u.lower(), 'SwiftShader block still in useLive3D'; "
                        "print('LIVE_3D_UNBLOCKED')"
                    ],
                    name="live3d-unblocked-check",
                    expect="LIVE_3D_UNBLOCKED",
                ),
            ),
            C(
                "Static export builds cleanly after 3D fix",
                cmd(["cmd", "/c", "npm run build"], name="next-build-06", expect="Generating static pages", tier="fast"),
            ),
            C(
                "Live 2-canvas WebGL verification recorded",
                doc("harness/results/visual-verification.md", "canvasCount: 2", "Console errors: 0"),
            ),
        ],
    ),
    T(
        "T-REFA-07",
        "Restore exact b06bfde moving starfield, fix Hero tab alignment & rewrite non-AI Hero tabs",
        "REFA",
        7,
        "S",
        deps=["T-REFA-06"],
        owns=[
            "components/canvas/LiveBackground.tsx",
            "components/canvas/Hero3D.tsx",
            "components/sections/Hero.tsx",
            "harness/results/visual-verification.md",
        ],
        ideas=["I-3D", "I-HOME"],
        work=(
            "Match b06bfde's exact moving starfield physics (outer group rotation.z = PI/4, inner points continuous rotation.x -= dt/15 & rotation.y -= dt/20, fov 75, z=1, 4000 desktop particles) "
            "and never freeze LiveBackground or Hero3D on OS prefers-reduced-motion so the space backdrop & 3D fox always animate smoothly. "
            "Replace the misaligned rainbow vertical icon rail + AI-sounding SYSTEM_CAPABILITIES v.2.6.0 / RUNTIME_LOGS tabs in Hero.tsx with a pixel-aligned monochrome-amber horizontal tab strip "
            "(01 Profile, 02 Craft, 03 Highlights) featuring authentic career proof from data/resume.json."
        ),
        avoid="Never use layoutId with -translate-y-1/2; never freeze Three.js animation on prefers-reduced-motion; never write sci-fi AI boilerplate like v.2.6.0 or RUNTIME_LOGS.",
        criteria=[
            C(
                "Hero tabs contain no AI boilerplate and LiveBackground never freezes on reducedMotion",
                cmd(
                    [
                        "python", "-c",
                        "h=open('components/sections/Hero.tsx',encoding='utf-8').read(); "
                        "b=open('components/canvas/LiveBackground.tsx',encoding='utf-8').read(); "
                        "assert 'SYSTEM_CAPABILITIES' not in h and 'RUNTIME_LOGS' not in h and 'active-indicator' not in h, 'Old AI tabs or buggy layoutId remain'; "
                        "assert 'prefers-reduced-motion' not in b, 'LiveBackground still freezes on reducedMotion'; "
                        "print('HERO_AND_STARFIELD_CLEAN')"
                    ],
                    name="hero-starfield-check",
                    expect="HERO_AND_STARFIELD_CLEAN",
                ),
            ),
            C(
                "Static export builds cleanly after Hero & Starfield polish",
                cmd(["cmd", "/c", "npm run build"], name="next-build-07", expect="Generating static pages", tier="fast"),
            ),
        ],
    ),
    gate_task("REFA", 8, "Bill reviews local preview at http://localhost:3000 and approves before merging to main"),
]
