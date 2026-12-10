# BillPortfolio: danh sách task

File này sinh tự động bằng `run report` từ dữ liệu ở `harness/tasks/*.py`. Muốn đổi task thì sửa file dữ liệu rồi sinh lại, đừng sửa tay.

Hiện có 27 task trong 4 phase. 0 tiêu chí chưa có check.

## Thứ tự nhóm

Task cùng nhóm không đụng file của nhau nên chạy song song được. Nhóm sau chờ nhóm trước.

| Phase | Nhóm | Task |
|---|---|---|
| REFA | 1 | T-REFA-01 (S) |
| REFA | 2 | T-REFA-02 (M) |
| REFA | 3 | T-REFA-03 (M) |
| REFA | 4 | T-REFA-04 (M) |
| REFA | 5 | T-REFA-05 (S) |
| REFA | 6 | T-REFA-06 (S) |
| REFA | 7 | T-REFA-07 (S) |
| REFA | 8 | T-REFA-GATE (S) |
| REWR | 1 | T-REWR-01 (M) |
| REWR | 2 | T-REWR-02 (M) |
| REWR | 3 | T-REWR-03 (S) |
| REWR | 4 | T-REWR-04 (S) |
| REWR | 5 | T-REWR-GATE (S) |
| DEAI | 1 | T-DEAI-01 (S) |
| DEAI | 2 | T-DEAI-02 (L) |
| DEAI | 3 | T-DEAI-03 (L) |
| DEAI | 4 | T-DEAI-04 (M) |
| DEAI | 5 | T-DEAI-05 (L) |
| DEAI | 6 | T-DEAI-06 (S) |
| DEAI | 7 | T-DEAI-GATE (S) |
| VOICE | 1 | T-VOICE-01 (S) |
| VOICE | 2 | T-VOICE-02 (S) |
| VOICE | 3 | T-VOICE-03 (L) |
| VOICE | 4 | T-VOICE-04 (L) |
| VOICE | 5 | T-VOICE-05 (L) |
| VOICE | 6 | T-VOICE-06 (S) |
| VOICE | 7 | T-VOICE-GATE (S) |

## Ý tưởng và task phủ nó

| Mã | Ý tưởng | Task |
|---|---|---|
| I-3D | Raw Three.js close-up hologram + soft circular particles | T-REFA-02, T-REFA-06, T-REFA-07 |
| I-COPY | Builder-voice Arcade descriptions, HLSL-prioritized Docs & tight Lab copy | T-REWR-03 |
| I-CORE | Unified email, sharp personal positioning & curated resume data | T-REWR-01 |
| I-DEAI-QA | Full static export + automated AI-hygiene audit + browser QA | T-DEAI-06 |
| I-DOCS-CS | Rewrite 33 C# Docs shattering the 33/33 AI template | T-DEAI-05 |
| I-DOCS-HLSL | Rewrite 15 HLSL Docs in real Technical Artist voice | T-DEAI-04 |
| I-FONT | Hybrid Outfit (EN) + Be Vietnam Pro (VI) & clean prose | T-REFA-01 |
| I-HOME | Pure Hero without topbar clutter, scroll-reveal nav, zero broken images | T-REFA-03, T-REFA-07 |
| I-LAB | De-AI Dev Lab & Docs (zero emojis, editorial dark-amber) | T-REFA-04 |
| I-LAB-PL | Tighten & de-Claude Platformer (17) keeping all 129 Unity screenshots | T-DEAI-03 |
| I-LAB-SH | Strip 70+ HTML lesson boxes & de-Claude Shader (6) + Shmup (24) | T-DEAI-02 |
| I-PRUNE | Prune SwiftUI, duplicate C# Lab, 13 dead drafts & 3 W3Schools doc tracks | T-DEAI-01 |
| I-QA | Full static build + automated browser visual audit | T-REFA-05, T-REFA-06 |
| I-QA2 | Full static build + real browser screenshot audit of rewritten content | T-REWR-04 |
| I-SECTIONS | High-signal ImpactNumbers, de-AI YouTubeChannels & authentic About page | T-REWR-02 |
| I-VOICE-PILOT | Calibrate Bill's playful conversational voice on 2 flagship pages | T-VOICE-01, T-VOICE-02, T-VOICE-03, T-VOICE-04, T-VOICE-05, T-VOICE-06 |

## REFA: Portfolio A-Refined (Classic 3D + Clean Lab)

Restore the personal Classic 3D + fine circular particles identity of b06bfde using lightweight raw Three.js, clean broken images, and remove all AI footprints from /lab and /docs.

Cổng: TypeScript, ESLint, full Next.js static export (205 pages), and real Desktop+Mobile browser visual verification all pass cleanly; hosted locally for Bill to review.

### T-REFA-01: Hybrid typography, clean lab prose CSS & GLB pipeline

```task
ID: T-REFA-01
Phase: REFA
Nhóm song song: 1
Cỡ: S
Phụ thuộc: -
Ý tưởng: I-FONT
Sở hữu file: app/layout.tsx, app/globals.css, scripts/optimize-assets.mjs, public/models/hero-model.glb
File mới: -
Xoá hoặc chuyển đi: public/models/hero-model.glb.original
Nguồn: -
```

- **Việc cần làm:** Restore Outfit for English display/UI and load Be_Vietnam_Pro exclusively for [lang='vi'] in app/layout.tsx and app/globals.css. Replace all AI indigo (#4c6ef5 / #818cf8) lesson diagram styles in app/globals.css with clean #0c0c0e + #FFB84D editorial styles. Fix scripts/optimize-assets.mjs to register ALL_EXTENSIONS and stop writing .original backups into public/models/. Delete dead 1.5MB public/models/hero-model.glb.original and quantize hero-model.glb.
- **Không làm:** Do not use Lexend for English headings; do not leave any #4c6ef5 indigo classes in globals.css.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Outfit + Be_Vietnam_Pro configured and AI indigo purged from globals.css → tài liệu `app/layout.tsx` có: Outfit, Be_Vietnam_Pro, --font-vi; tài liệu `app/globals.css` có: [lang="vi"], --font-vi; lệnh `python -c s=open('app/globals.css',encoding='utf-8').read(); assert '#4c6ef5' not in s.lower() and '#818cf8' not in s.lower(), 'indigo still present'; import os; assert not os.path.exists('public/models/hero-model.glb.original'), '.original still exists'; print('PROSE_AND_GLB_CLEAN')` thoát 0, output có `PROSE_AND_GLB_CLEAN`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REFA-02: Raw Three.js close-up hologram Hero3D + fine circular particles

```task
ID: T-REFA-02
Phase: REFA
Nhóm song song: 2
Cỡ: M
Phụ thuộc: T-REFA-01
Ý tưởng: I-3D
Sở hữu file: components/canvas/Hero3D.tsx, components/canvas/LiveBackground.tsx, hooks/useLive3D.ts, components/sections/Hero.tsx
File mới: -
Nguồn: -
```

- **Việc cần làm:** Rewrite Hero3D.tsx in raw Three.js (no @react-three/fiber, no @react-three/drei, no ContactShadows) keeping b06bfde's iconic close-up dramatic hologram look (deep #2A1805 core + glowing #FFB84D Fresnel rim + subtle scanlines, drag-to-orbit, offscreen pause). Rewrite LiveBackground.tsx in raw Three.js with a procedural circular radial-alpha sprite texture so starfield particles are ultra-fine soft pinpoints (never square blocks), pausing when hidden. Restore b06bfde's 3-tab HUD Hero (Terminal/Cpu/Network icons, System::Ready, BILL TRUONG, // title, 2 CTAs Download CV + Play My Games, socials, COORD/ALTITUDE).
- **Không làm:** Never render square particles; never pull @react-three/fiber or @react-three/drei in Hero3D or LiveBackground; never add cheesy SVG reticles or scan beams.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Hero3D and LiveBackground use raw Three.js with circular sprite particles and zero R3F/Drei → lệnh `python -c h=open('components/canvas/Hero3D.tsx',encoding='utf-8').read(); b=open('components/canvas/LiveBackground.tsx',encoding='utf-8').read(); assert '@react-three/fiber' not in h and '@react-three/drei' not in h, 'Hero3D imports R3F/drei'; assert '@react-three/fiber' not in b and '@react-three/drei' not in b, 'LiveBackground imports R3F/drei'; assert 'CanvasTexture' in b and 'createRadialGradient' in b, 'LiveBackground missing circular sprite texture'; print('RAW_THREE_VERIFIED')` thoát 0, output có `RAW_THREE_VERIFIED`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REFA-03: Homepage personal cadence, scroll-reveal nav, clean images & Lucy

```task
ID: T-REFA-03
Phase: REFA
Nhóm song song: 3
Cỡ: M
Phụ thuộc: T-REFA-02
Ý tưởng: I-HOME
Sở hữu file: app/page.tsx, components/layout/SiteNav.tsx, lib/nav.ts, components/layout/SiteFooter.tsx, components/sections/BigProductions.tsx, components/sections/Experience.tsx, components/sections/Portfolio.tsx, components/sections/Testimonials.tsx, components/sections/Certifications.tsx, components/sections/Contact.tsx, components/overlay/Lucy.tsx, data/resume.json
File mới: -
Nguồn: -
```

- **Việc cần làm:** Make SiteNav appear on `/` only after scrolling past the Hero (keep Hero 100% pure atmospheric b06bfde), while staying visible on inner pages (/lab, /arcade, /docs, /about) with 5 clean links and active state. Streamline app/page.tsx to the personal portfolio flow (Hero -> ImpactNumbers -> TrustedBy -> Experience -> BigProductions -> Testimonials -> YouTubeChannels -> Portfolio -> compact Interactive Lab CTA -> Certifications -> Contact). Fix broken external Applaydu logo in data/resume.json to use local /image/life/gameloftscreen.webp. Harmonize Lucy.tsx so it only reveals after scrolling past the Hero with a cohesive dark-glass rounded visual-novel frame.
- **Không làm:** Do not put 4-card Services sales section at the top of the homepage; do not let mobile nav wrap onto 2 lines.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero broken local asset references in data/resume.json and no ORB-blocked globalbrandsmagazine URL → lệnh `python -c import json, os; d=open('data/resume.json',encoding='utf-8').read(); assert 'globalbrandsmagazine.com' not in d, 'ORB-blocked Applaydu URL still in resume.json'; obj=json.loads(d); imgs=[p.get('logo','') for p in obj.get('productions',[]) if p.get('logo','').startswith('/')]; missing=[i for i in imgs if not os.path.exists('public'+i)]; assert not missing, f'Missing local images: {missing}'; print('RESUME_ASSETS_OK')` thoát 0, output có `RESUME_ASSETS_OK`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REFA-04: De-AI Dev Lab (/lab), Vietnamese Docs (/docs) & unified Arcade

```task
ID: T-REFA-04
Phase: REFA
Nhóm song song: 4
Cỡ: M
Phụ thuộc: T-REFA-03
Ý tưởng: I-LAB
Sở hữu file: lib/series.ts, app/lab/page.tsx, app/lab/[slug]/page.tsx, app/lab/series/[id]/page.tsx, components/lab/PostGrid.tsx, components/lab/PostCard.tsx, components/lab/PostHeader.tsx, components/lab/TableOfContents.tsx, app/arcade/page.tsx, app/docs/page.tsx, app/docs/[track]/page.tsx, app/docs/[track]/[slug]/page.tsx, components/docs/DocsTabs.tsx
File mới: -
Nguồn: -
```

- **Việc cần làm:** Remove all emojis and AI icon clutter from lib/series.ts, PostGrid, PostCard, PostHeader, TableOfContents, and Lab pages. Place article title & clean metadata ABOVE the cover image on /lab/[slug]/, use unified SiteNav + SiteFooter on /lab, /arcade, and /docs, add lang='vi' on /docs pages so Vietnamese renders in Be Vietnam Pro, and replace heavy R3F ParticleBackground on /arcade with lightweight LiveBackground.
- **Không làm:** No emojis anywhere in Lab UI; no separate LabNav or BACK_TO_BASE navbar; no redundant Calendar/Clock/BookOpen icons on every card.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero UI emojis in Lab and Series files → lệnh `python -c import pathlib; bad='🎮🍎🚀🏃💻🎨📚🧪'; files=[pathlib.Path('lib/series.ts')]+list(pathlib.Path('components/lab').glob('*.tsx'))+list(pathlib.Path('app/lab').rglob('*.tsx')); hits=[str(f) for f in files if any(ch in f.read_text(encoding='utf-8') for ch in bad)]; assert not hits, f'Emojis remain in: {hits}'; print('LAB_DE_AI_CLEAN')` thoát 0, output có `LAB_DE_AI_CLEAN`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REFA-05: Full Next.js static export + automated Desktop & Mobile visual QA

```task
ID: T-REFA-05
Phase: REFA
Nhóm song song: 5
Cỡ: S
Phụ thuộc: T-REFA-04
Ý tưởng: I-QA
Sở hữu file: app/arcade/page.tsx, public/webgl-games/registry.json
File mới: harness/results/visual-verification.md
Nguồn: -
```

- **Việc cần làm:** Run full `npm run build` (205 static pages), start localhost:3000, inspect Desktop 1440x900 & Mobile 390x844 via browser agent across /, /lab/, /lab/shader-dissolve-transition-urp/, /arcade/, and /docs/, visually verify screenshots pixel-by-pixel, and record metrics & evidence in harness/results/visual-verification.md.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Full static production build succeeds cleanly (205 pages) → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`
  2. Visual verification report recorded with Desktop & Mobile evidence → tài liệu `harness/results/visual-verification.md` có: 1440, 390, Console errors: 0, Horizontal overflow: 0

### T-REFA-06: Enable live raw Three.js 3D & starfield on all WebGL browsers (remove SwiftShader block)

```task
ID: T-REFA-06
Phase: REFA
Nhóm song song: 6
Cỡ: S
Phụ thuộc: T-REFA-05
Ý tưởng: I-3D, I-QA
Sở hữu file: hooks/useLive3D.ts, components/canvas/Hero3D.tsx, components/canvas/LiveBackground.tsx, harness/results/visual-verification.md
File mới: -
Nguồn: -
```

- **Việc cần làm:** Remove the SwiftShader/llvmpipe block in hooks/useLive3D.ts so raw Three.js Hero3D and LiveBackground mount live on all WebGL-capable browsers (including embedded webviews and ANGLE software renderers). Respect prefers-reduced-motion by pausing auto-spin rather than hiding 3D. Tune Hero3D framing so the full fox hologram (ears to feet) fits cleanly with dramatic presence, rebuild static export, and visually verify 2 live WebGL canvases in browser.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. useLive3D does not block SwiftShader and raw Three.js stays R3F-free → lệnh `python -c u=open('hooks/useLive3D.ts',encoding='utf-8').read(); assert 'swiftshader' not in u.lower(), 'SwiftShader block still in useLive3D'; print('LIVE_3D_UNBLOCKED')` thoát 0, output có `LIVE_3D_UNBLOCKED`
  2. Static export builds cleanly after 3D fix → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`
  3. Live 2-canvas WebGL verification recorded → tài liệu `harness/results/visual-verification.md` có: canvasCount: 2, Console errors: 0

### T-REFA-07: Restore exact b06bfde moving starfield, fix Hero tab alignment & rewrite non-AI Hero tabs

```task
ID: T-REFA-07
Phase: REFA
Nhóm song song: 7
Cỡ: S
Phụ thuộc: T-REFA-06
Ý tưởng: I-3D, I-HOME
Sở hữu file: components/canvas/LiveBackground.tsx, components/canvas/Hero3D.tsx, components/sections/Hero.tsx, harness/results/visual-verification.md
File mới: -
Nguồn: -
```

- **Việc cần làm:** Match b06bfde's exact moving starfield physics (outer group rotation.z = PI/4, inner points continuous rotation.x -= dt/15 & rotation.y -= dt/20, fov 75, z=1, 4000 desktop particles) and never freeze LiveBackground or Hero3D on OS prefers-reduced-motion so the space backdrop & 3D fox always animate smoothly. Replace the misaligned rainbow vertical icon rail + AI-sounding SYSTEM_CAPABILITIES v.2.6.0 / RUNTIME_LOGS tabs in Hero.tsx with a pixel-aligned monochrome-amber horizontal tab strip (01 Profile, 02 Craft, 03 Highlights) featuring authentic career proof from data/resume.json.
- **Không làm:** Never use layoutId with -translate-y-1/2; never freeze Three.js animation on prefers-reduced-motion; never write sci-fi AI boilerplate like v.2.6.0 or RUNTIME_LOGS.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Hero tabs contain no AI boilerplate and LiveBackground never freezes on reducedMotion → lệnh `python -c h=open('components/sections/Hero.tsx',encoding='utf-8').read(); b=open('components/canvas/LiveBackground.tsx',encoding='utf-8').read(); assert 'SYSTEM_CAPABILITIES' not in h and 'RUNTIME_LOGS' not in h and 'active-indicator' not in h, 'Old AI tabs or buggy layoutId remain'; assert 'prefers-reduced-motion' not in b, 'LiveBackground still freezes on reducedMotion'; print('HERO_AND_STARFIELD_CLEAN')` thoát 0, output có `HERO_AND_STARFIELD_CLEAN`
  2. Static export builds cleanly after Hero & Starfield polish → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`

### T-REFA-GATE: Cổng REFA

```task
ID: T-REFA-GATE
Phase: REFA
Nhóm song song: 8
Cỡ: S
Phụ thuộc: mọi task của phase
Ý tưởng: -
Sở hữu file: -
File mới: -
Nguồn: -
```

- **Việc cần làm:** Chạy audit của phase, sinh báo cáo cổng (run gate REFA), gom mục cần người duyệt xem.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Mọi task đã tích hợp của phase vẫn xanh → audit mọi task của phase REFA
  2. Bill reviews local preview at http://localhost:3000 and approves before merging to main → người duyệt xác nhận (`gate`): Bill reviews local preview at http://localhost:3000 and approves before merging to main


## REWR: Content Rewrite & Editorial Polish

Unify personal Technical Artist / Senior Unity Engineer voice, fix email/positioning mismatches, curate high-signal portfolio & milestones, de-AI Arcade/YouTube/About copy, and verify visually.

Cổng: All rewritten pages compile cleanly (205 static pages), pass automated checks & real Desktop+Mobile browser visual QA, hosted locally at http://localhost:3000 for Bill to review.

### T-REWR-01: Unify brand data, curate portfolio/milestones & align Contact/Lucy copy

```task
ID: T-REWR-01
Phase: REWR
Nhóm song song: 1
Cỡ: M
Phụ thuộc: -
Ý tưởng: I-CORE
Sở hữu file: data/site.json, data/resume.json, data/services.ts, components/overlay/Lucy.tsx, components/sections/Contact.tsx
File mới: -
Nguồn: -
```

- **Việc cần làm:** Fix email mismatch (billtruong003@gmail.com everywhere including Lucy.tsx). Sharpen data/site.json and data/resume.json (profile.about, company stories, productions priority order, curated high-signal portfolio adding Timeless Soul & Zombie War and removing beginner filler, factual Awards & Recognition milestones, remove Marathon Edu from top studio logos while keeping it in Teaching). Align Contact.tsx, data/services.ts, and Lucy.tsx copy to Bill's personal Unity Engineer / Technical Artist voice with clear pointer to billthedevstudio.com for studio outsourcing.
- **Không làm:** Never invent fake companies, metrics, or credentials; keep 100% factual career data from resume.json.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Single unified email (billtruong003@gmail.com) and zero truongbill003 typo → lệnh `python -c import json; l=open('components/overlay/Lucy.tsx',encoding='utf-8').read(); s=json.loads(open('data/site.json',encoding='utf-8').read()); r=json.loads(open('data/resume.json',encoding='utf-8').read()); assert 'truongbill003' not in l, 'Old wrong email still in Lucy.tsx'; assert 'billtruong003@gmail.com' in l, 'Unified email missing from Lucy.tsx'; assert s['email'] == r['profile']['contact']['email'] == 'billtruong003@gmail.com'; assert 'What are his rates?' not in l, 'Old rates chip still in Lucy.tsx'; print('CORE_CONTENT_UNIFIED')` thoát 0, output có `CORE_CONTENT_UNIFIED`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REWR-02: Rewrite & unify Homepage sections (Impact, TrustedBy, YouTube, Awards) & /about

```task
ID: T-REWR-02
Phase: REWR
Nhóm song song: 2
Cỡ: M
Phụ thuộc: T-REWR-01
Ý tưởng: I-SECTIONS
Sở hữu file: components/sections/ImpactNumbers.tsx, components/sections/TrustedBy.tsx, components/sections/YouTubeChannels.tsx, components/sections/Certifications.tsx, app/page.tsx, app/about/page.tsx
File mới: -
Nguồn: -
```

- **Việc cần làm:** Upgrade ImpactNumbers to lead with engineering milestones (50M+ Downloads, 72-90 FPS Quest VR, 10 Playable Builds, 48 Technical Lessons) in crisp dark-amber cards. Unify YouTubeChannels to the #0c0c0e + #FFB84D dark-amber design language (removing red/pink/violet gradient banners and bubbly rounded-2xl cards). Polish TrustedBy, Certifications (renamed Milestones & Recognition), app/page.tsx Interactive Lab strip, and rewrite app/about/page.tsx into an authentic, sharp-bordered personal narrative.
- **Không làm:** No rainbow red/violet gradients on YouTubeChannels; no rounded-full AI pill buttons on /about.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. YouTubeChannels de-rainbowed and ImpactNumbers uses Game Arcade label → lệnh `python -c y=open('components/sections/YouTubeChannels.tsx',encoding='utf-8').read(); i=open('components/sections/ImpactNumbers.tsx',encoding='utf-8').read(); a=open('app/about/page.tsx',encoding='utf-8').read(); assert 'from-red-900' not in y and 'text-violet-400' not in y, 'Rainbow styles still in YouTubeChannels'; assert 'Game Lab' not in i, 'Stale Game Lab label in ImpactNumbers'; assert 'rounded-full' not in a, 'Old rounded-full buttons remain in About'; print('SECTIONS_REWRITTEN')` thoát 0, output có `SECTIONS_REWRITTEN`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REWR-03: Rewrite Arcade game descriptions, prioritize HLSL Docs & tighten Lab copy

```task
ID: T-REWR-03
Phase: REWR
Nhóm song song: 3
Cỡ: S
Phụ thuộc: T-REWR-02
Ý tưởng: I-COPY
Sở hữu file: public/webgl-games/registry.json, lib/series.ts, lib/docs-tracks.ts, app/lab/page.tsx, app/docs/page.tsx
File mới: -
Nguồn: -
```

- **Việc cần làm:** Rewrite all 10 WebGL game descriptions in public/webgl-games/registry.json into crisp, honest builder voice (removing AI buzzwords like 'dynamic fusion' and 'epic arena'). Promote HLSL cho Unity to track #2 right after C# in lib/docs-tracks.ts and tighten Vietnamese track descriptions. Tighten series descriptions in lib/series.ts (labeling SwiftUI clearly as Archive) and refine Lab/Docs hero intros.
- **Không làm:** Do not break any game IDs, build URLs, series IDs, or doc track IDs.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Arcade registry valid JSON without AI cliches and HLSL promoted in docs-tracks → lệnh `python -c import json; reg=json.loads(open('public/webgl-games/registry.json',encoding='utf-8').read()); txt=json.dumps(reg, ensure_ascii=False).lower(); assert 'dynamic fusion' not in txt and 'epic arena' not in txt, 'AI buzzwords remain in registry.json'; assert len(reg['games']) == 10, 'Game count changed'; dt=open('lib/docs-tracks.ts',encoding='utf-8').read(); assert dt.index("id: 'hlsl'") < dt.index("id: 'javascript'"), 'HLSL not promoted above JS'; print('ARCADE_LAB_DOCS_REWRITTEN')` thoát 0, output có `ARCADE_LAB_DOCS_REWRITTEN`
  2. TypeScript and ESLint pass → lệnh `cmd /c npx tsc --noEmit && npm run lint` thoát 0

### T-REWR-04: Full static build + automated Desktop & Mobile visual QA of rewritten site

```task
ID: T-REWR-04
Phase: REWR
Nhóm song song: 4
Cỡ: S
Phụ thuộc: T-REWR-03
Ý tưởng: I-QA2
Sở hữu file: -
File mới: harness/results/rewrite-verification.md
Nguồn: -
```

- **Việc cần làm:** Run full npm run build (205 static pages), visually audit updated Homepage sections (ImpactNumbers, TrustedBy, YouTubeChannels, Portfolio, Recognition, Contact), /about/, /arcade/, /lab/, and /docs/ across Desktop 1440x900 and Mobile 390x844, inspect screenshots pixel-by-pixel, and record report in harness/results/rewrite-verification.md.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Full static production build succeeds cleanly (205 pages) → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`
  2. Visual verification report recorded for Phase REWR → tài liệu `harness/results/rewrite-verification.md` có: 1440, 390, Console errors: 0, Horizontal overflow: 0

### T-REWR-GATE: Cổng REWR

```task
ID: T-REWR-GATE
Phase: REWR
Nhóm song song: 5
Cỡ: S
Phụ thuộc: mọi task của phase
Ý tưởng: -
Sở hữu file: -
File mới: -
Nguồn: -
```

- **Việc cần làm:** Chạy audit của phase, sinh báo cáo cổng (run gate REWR), gom mục cần người duyệt xem.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Mọi task đã tích hợp của phase vẫn xanh → audit mọi task của phase REWR
  2. Bill reviews rewritten content at http://localhost:3000 and approves before merging to main → người duyệt xác nhận (`gate`): Bill reviews rewritten content at http://localhost:3000 and approves before merging to main


## DEAI: De-AI Dev Lab & Docs Deep Rewrite

Eliminate all 4 AI hotspots across Dev Lab and Docs: prune filler tracks & drafts, strip 70+ inline HTML lesson boxes & em-dash titles, tighten Claude prose across Shader/Shmup/Platformer, and rewrite all 48 core HLSL & C# Docs out of the factory template.

Cổng: Zero inline lesson HTML boxes, zero em-dash titles, zero anime imagePrompt frontmatter, zero hotlink warnings, full static build passes cleanly, and Desktop+Mobile browser visual QA passes at http://localhost:3000.

### T-DEAI-01: Prune SwiftUI, duplicate C# Lab, 13 drafts & 3 W3Schools doc tracks

```task
ID: T-DEAI-01
Phase: DEAI
Nhóm song song: 1
Cỡ: S
Phụ thuộc: -
Ý tưởng: I-PRUNE
Sở hữu file: lib/series.ts, lib/docs-tracks.ts, app/docs/page.tsx, content/posts/unity-shmup/unity-shmup-00-setup.md, content/posts/unity-shmup/unity-shmup-00-setup-en.md
File mới: -
Xoá hoặc chuyển đi: content/posts/swift/**, content/posts/csharp/**, content/posts/unity/**, content/posts/hidden-features-in-games.md, content/posts/game-dev-journey.md, content/posts/game-performance-optimization.md, content/posts/scene-switcher-tool-unity.md, content/posts/shader/shader-basic-unity-hlsl.md, content/posts/shader/gpu-instancing-interactive-foliage.md, content/posts/shader/toon-shading-unity-urp.md, content/docs/python/**, content/docs/javascript/**, content/docs/algorithms/**
Nguồn: -
```

- **Việc cần làm:** Remove 5 ChatGPT-style SwiftUI posts, 7 duplicate C# Lab posts, 13 dead drafts, and 3 generic W3Schools/NeetCode doc tracks (python, javascript, algorithms). Update lib/series.ts (3 flagship series: shader, shmup, platformer), lib/docs-tracks.ts & app/docs/page.tsx (2 core tracks: C# & HLSL cho Unity), and redirect /lab/series/csharp links in unity-shmup-00-setup(.md/-en.md) to /docs/csharp.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Only 48 flagship Lab posts and 48 core C#/HLSL docs remain with zero drafts or duplicate H1s → lệnh `python -c import pathlib, re; root=pathlib.Path('.'); posts=list((root/'content/posts').rglob('*.md')); docs=list((root/'content/docs').rglob('*.md')); assert len(posts)==48, f'Expected 48 posts, got {len(posts)}'; assert len(docs)==48, f'Expected 48 docs, got {len(docs)}'; assert not (root/'content/posts/swift').exists(); assert not (root/'content/docs/python').exists(); bad_h1=[str(p) for p in posts if re.search(r'^#\s+', p.read_text(encoding='utf-8').split('---',2)[-1], re.M)]; assert not bad_h1, f'Duplicate H1 in: {bad_h1}'; print('PRUNE_AND_CONSOLIDATE_OK')` thoát 0, output có `PRUNE_AND_CONSOLIDATE_OK`
  2. Compile posts & docs cleanly and pass TS + ESLint → lệnh `cmd /c npm run compile-posts && npx tsc --noEmit && npm run lint` thoát 0

### T-DEAI-02: Strip 70+ HTML lesson boxes & de-Claude Shader (6) + Shmup (24)

```task
ID: T-DEAI-02
Phase: DEAI
Nhóm song song: 2
Cỡ: L
Phụ thuộc: T-DEAI-01
Ý tưởng: I-LAB-SH
Sở hữu file: content/posts/shader/**, content/posts/unity-shmup/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Remove every <div class='lesson-...'> / <div class='strip'> inline HTML box from all 6 shader posts and all 24 unity-shmup posts (VI + EN), converting info cleanly to native Markdown. Rewrite all 24 unity-shmup titles to remove all Claude em-dash (—) formulas and remove em-dashes & Claude filler phrases from prose across all 30 files while keeping 100% of code, Unity images, and ZIP downloads intact.
- **Không làm:** Never delete any real Unity screenshot, code block, or downloadable ZIP link.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero lesson HTML divs and zero em-dashes in Shader & Shmup posts → lệnh `python -c import pathlib, re; root=pathlib.Path('.'); files=list((root/'content/posts/shader').glob('*.md'))+list((root/'content/posts/unity-shmup').glob('*.md')); assert len(files)==30; divs=[str(f) for f in files if 'class="lesson-' in f.read_text(encoding='utf-8') or 'class="strip"' in f.read_text(encoding='utf-8')]; ems=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; assert not divs, f'HTML boxes remain: {divs}'; assert not ems, f'Em-dashes remain: {ems}'; print('SHADER_SHMUP_DEAI_CLEAN')` thoát 0, output có `SHADER_SHMUP_DEAI_CLEAN`
  2. Compile posts cleanly → lệnh `cmd /c node scripts/compile-posts.mjs` thoát 0

### T-DEAI-03: Tighten & de-Claude Platformer series (17 VI posts)

```task
ID: T-DEAI-03
Phase: DEAI
Nhóm song song: 3
Cỡ: L
Phụ thuộc: T-DEAI-02
Ý tưởng: I-LAB-PL
Sở hữu file: content/posts/unity-platformer/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Tighten all 17 unity-platformer markdown posts to remove verbose Claude lecturing padding, repetitive 'không phải A, mà là B' transitions, and redundant **X**: bullet walls — reducing overall prose word count noticeably while keeping 100% of all 129 Unity screenshots, C# scripts, Inspector tables, jump math formulas, and ZIP links.
- **Không làm:** Never break any image path, code block, or math formula.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Platformer posts tightened, zero em-dashes, and all 129 Unity screenshots preserved → lệnh `python -c import pathlib, re; root=pathlib.Path('.'); files=sorted((root/'content/posts/unity-platformer').glob('*.md')); assert len(files)==17; imgs=sum(len(re.findall(r'!\[[^\]]*\]\(([^)]+)\)', f.read_text(encoding='utf-8'))) for f in files); assert imgs>=125, f'Lost Unity screenshots: {imgs}'; ems=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; assert not ems, f'Em-dashes found: {ems}'; words=sum(len(re.sub(r'```[\s\S]*?```','',f.read_text(encoding='utf-8')).split()) for f in files); assert words < 34000, f'Prose still too bloated: {words} words (was ~41800)'; print(f'PLATFORMER_TIGHTENED_OK words={words} imgs={imgs}')` thoát 0, output có `PLATFORMER_TIGHTENED_OK`
  2. Compile posts cleanly → lệnh `cmd /c node scripts/compile-posts.mjs` thoát 0

### T-DEAI-04: De-AI & rewrite HLSL cho Unity Docs (15 pages)

```task
ID: T-DEAI-04
Phase: DEAI
Nhóm song song: 4
Cỡ: M
Phụ thuộc: T-DEAI-03
Ý tưởng: I-DOCS-HLSL
Sở hữu file: content/docs/hlsl/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Strip all anime image/imageIdea/imagePrompt frontmatter from all 15 content/docs/hlsl/*.md files. Rewrite all 15 pages in authentic Technical Artist Vietnamese voice: break the 15/15 identical '> **Lỗi hay gặp:**' + '## Bài tập' factory stencil, drop textbook metaphors ('đội thợ sơn'), add real URP/SRP Batcher insights, and cross-link into Bill's 6 deep-dive URP shader posts on /lab/.
- **Không làm:** Never include em-dashes (—); compile-docs.mjs rejects them.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero anime imagePrompt, zero em-dashes, and broken factory template across 15 HLSL docs → lệnh `python -c import pathlib; root=pathlib.Path('.'); files=sorted((root/'content/docs/hlsl').glob('*.md')); assert len(files)==15; txts=[f.read_text(encoding='utf-8') for f in files]; assert not any('imagePrompt:' in t or 'imageIdea:' in t for t in txts), 'Anime imagePrompt still present'; assert not any('—' in t for t in txts), 'Em-dash present'; baitap=sum(1 for t in txts if '## Bài tập' in t); loi=sum(1 for t in txts if '> **Lỗi hay gặp:**' in t); assert baitap <= 8 and loi <= 8, f'Factory stencil still too uniform: baitap={baitap}/15 loi={loi}/15'; assert any('/lab/shader-' in t for t in txts), 'Missing cross-links to /lab/ shader breakdowns'; print(f'HLSL_DOCS_DEAI_OK baitap={baitap} loi={loi}')` thoát 0, output có `HLSL_DOCS_DEAI_OK`
  2. Compile docs cleanly → lệnh `cmd /c node scripts/compile-docs.mjs` thoát 0

### T-DEAI-05: De-AI & rewrite C# Docs (33 pages)

```task
ID: T-DEAI-05
Phase: DEAI
Nhóm song song: 5
Cỡ: L
Phụ thuộc: T-DEAI-04
Ý tưởng: I-DOCS-CS
Sở hữu file: content/docs/csharp/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Strip all anime image/imageIdea/imagePrompt frontmatter from all 33 content/docs/csharp/*.md files. Rewrite all 33 C# pages to shatter the 33/33 identical factory template ('> **Lỗi hay gặp:**' x33, '## Bài tập' x33, textbook metaphors), grounding prose directly in real Unity C# habits (MonoBehaviour, float suffix, GC allocs, NullReferenceException, events/Action) with varied natural structure and zero em-dashes.
- **Không làm:** Never include em-dashes (—); keep code snippets valid .NET 8 / C# 12.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero anime imagePrompt, zero em-dashes, and broken factory template across 33 C# docs → lệnh `python -c import pathlib; root=pathlib.Path('.'); files=sorted((root/'content/docs/csharp').glob('*.md')); assert len(files)==33; txts=[f.read_text(encoding='utf-8') for f in files]; assert not any('imagePrompt:' in t or 'imageIdea:' in t for t in txts), 'Anime imagePrompt still present'; assert not any('—' in t for t in txts), 'Em-dash present'; baitap=sum(1 for t in txts if '## Bài tập' in t); loi=sum(1 for t in txts if '> **Lỗi hay gặp:**' in t); assert baitap <= 14 and loi <= 14, f'Factory stencil still too uniform: baitap={baitap}/33 loi={loi}/33'; print(f'CSHARP_DOCS_DEAI_OK baitap={baitap} loi={loi}')` thoát 0, output có `CSHARP_DOCS_DEAI_OK`
  2. Compile docs cleanly → lệnh `cmd /c node scripts/compile-docs.mjs` thoát 0

### T-DEAI-06: Full static build + AI-hygiene verification + Desktop & Mobile visual QA

```task
ID: T-DEAI-06
Phase: DEAI
Nhóm song song: 6
Cỡ: S
Phụ thuộc: T-DEAI-05
Ý tưởng: I-DEAI-QA
Sở hữu file: -
File mới: harness/results/deai-verification.md
Nguồn: -
```

- **Việc cần làm:** Run full npm run build, visually inspect /lab/, /lab/shader-dissolve-transition-urp/, /lab/unity-shmup-04-object-pool/, /lab/unity-platformer-00-pixel-art-setup/, /docs/, /docs/hlsl/shader-la-gi/, and /docs/csharp/gioi-thieu/ on Desktop 1440x900 and Mobile 390x844, verify zero broken links/images/overflow/console errors, and record report.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Full static build passes cleanly with zero hotlink warnings → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`
  2. Visual & AI-hygiene verification report recorded → tài liệu `harness/results/deai-verification.md` có: 1440, 390, Console errors: 0, Horizontal overflow: 0

### T-DEAI-GATE: Cổng DEAI

```task
ID: T-DEAI-GATE
Phase: DEAI
Nhóm song song: 7
Cỡ: S
Phụ thuộc: mọi task của phase
Ý tưởng: -
Sở hữu file: -
File mới: -
Nguồn: -
```

- **Việc cần làm:** Chạy audit của phase, sinh báo cáo cổng (run gate DEAI), gom mục cần người duyệt xem.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Mọi task đã tích hợp của phase vẫn xanh → audit mọi task của phase DEAI
  2. Bill reviews de-AI Dev Lab & Docs at http://localhost:3000 and approves before merging to main → người duyệt xác nhận (`gate`): Bill reviews de-AI Dev Lab & Docs at http://localhost:3000 and approves before merging to main


## VOICE: Bill Personal Voice & Playful Tone

Shift Dev Lab & Docs from dry neutral documentation to Bill's warm, conversational, playfully witty game-dev voice without reintroducing AI cliches, HTML boxes, or em-dashes.

Cổng: Bill confirms voice calibration on pilot articles and approves full rollout before merging to main.

### T-VOICE-01: Calibrate Bill's personal playful voice on shader-toon-urp and docs/hlsl/01-shader-la-gi

```task
ID: T-VOICE-01
Phase: VOICE
Nhóm song song: 1
Cỡ: S
Phụ thuộc: -
Ý tưởng: I-VOICE-PILOT
Sở hữu file: content/posts/shader/shader-toon-urp.md, content/docs/hlsl/01-shader-la-gi.md
File mới: -
Nguồn: -
```

- **Việc cần làm:** Rewrite prose in shader-toon-urp.md and docs/hlsl/01-shader-la-gi.md into Bill's friendly, casual, playfully witty Vietnamese game-dev voice (personal greeting, relatable dev humor, self-aware banter) while preserving 100% of technical accuracy, HLSL/C# code, images, download links, zero em-dashes, and zero HTML lesson boxes.
- **Không làm:** Never reintroduce AI cliches, emojis, em-dashes (—), or <div class='lesson-...'> boxes.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero em-dashes, zero HTML boxes, personal Bill voice present, and static build passes → lệnh `python -c p=open('content/posts/shader/shader-toon-urp.md',encoding='utf-8').read(); d=open('content/docs/hlsl/01-shader-la-gi.md',encoding='utf-8').read(); assert '—' not in p and '—' not in d, 'Em-dash found'; assert 'class="lesson-' not in p, 'HTML box found'; assert 'Bill' in p and 'Bill' in d, 'Missing personal Bill voice'; print('VOICE_PILOT_CLEAN')` thoát 0, output có `VOICE_PILOT_CLEAN`
  2. Static production build succeeds cleanly → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`

### T-VOICE-02: Recalibrate pilot voice to Bill's exact relaxed YouTube-dev tone on shader-toon-urp & 01-shader-la-gi

```task
ID: T-VOICE-02
Phase: VOICE
Nhóm song song: 2
Cỡ: S
Phụ thuộc: T-VOICE-01
Ý tưởng: I-VOICE-PILOT
Sở hữu file: content/posts/shader/shader-toon-urp.md, content/docs/hlsl/01-shader-la-gi.md
File mới: -
Nguồn: -
```

- **Việc cần làm:** Rewrite shader-toon-urp.md and docs/hlsl/01-shader-la-gi.md in Bill's exact relaxed, natural conversational Vietnamese dev tone (matching Bill's own sample opener 'Hello ae, lại là Bill đây... Oke rồi không chần chừ nữa let's gooo' without forced try-hard jokes).
- **Không làm:** No forced jokes every paragraph, no em-dashes (—), no HTML boxes, no emojis.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Pilot matches Bill's relaxed tone with zero em-dashes or HTML boxes → lệnh `python -c p=open('content/posts/shader/shader-toon-urp.md',encoding='utf-8').read(); d=open('content/docs/hlsl/01-shader-la-gi.md',encoding='utf-8').read(); assert 'Hello ae, lại là Bill đây' in p, 'Missing Bill opener'; assert '—' not in p and '—' not in d, 'Em-dash found'; assert 'class="lesson-' not in p, 'HTML box found'; print('VOICE_CALIBRATED_V2')` thoát 0, output có `VOICE_CALIBRATED_V2`
  2. Static production build succeeds cleanly → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`

### T-VOICE-03: Apply clean Bill conversational voice (zero chat slang) to 6 Shader + 24 Shmup posts

```task
ID: T-VOICE-03
Phase: VOICE
Nhóm song song: 3
Cỡ: L
Phụ thuộc: T-VOICE-02
Ý tưởng: I-VOICE-PILOT
Sở hữu file: content/posts/shader/**, content/posts/unity-shmup/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Apply Bill's relaxed, friendly, conversational dev voice across all 6 Shader posts and all 24 Shmup posts (12 VI + 12 EN), spelling out all Vietnamese words completely (zero chat abbreviations like 'ae', 'ko', 'dc', 'oke'). Vary intros/outros naturally; preserve 100% of code, images, and ZIP downloads.
- **Không làm:** No chat abbreviations (ae, ko, dc, oke), no forced stand-up jokes, no em-dashes (—), no HTML lesson boxes.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero chat abbreviations, zero em-dashes, and zero HTML boxes across Shader & Shmup → lệnh `python -c import pathlib, re; root=pathlib.Path('.'); files=sorted((root/'content/posts/shader').glob('*.md'))+sorted((root/'content/posts/unity-shmup').glob('*.md')); assert len(files)==30; slang_re=re.compile(r'\b(ae|ko|dc|oke)\b', re.I); bad_slang=[str(f) for f in files if slang_re.search(re.sub(r'```[\s\S]*?```','',f.read_text(encoding='utf-8')))]; bad_em=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; bad_div=[str(f) for f in files if 'class="lesson-' in f.read_text(encoding='utf-8')]; assert not bad_slang, f'Chat abbreviations found: {bad_slang}'; assert not bad_em, f'Em-dashes found: {bad_em}'; assert not bad_div, f'HTML boxes found: {bad_div}'; print('VOICE_SHADER_SHMUP_OK')` thoát 0, output có `VOICE_SHADER_SHMUP_OK`
  2. Compile posts cleanly → lệnh `cmd /c node scripts/compile-posts.mjs` thoát 0

### T-VOICE-04: Apply clean Bill conversational voice (zero chat slang) to 17 Platformer posts

```task
ID: T-VOICE-04
Phase: VOICE
Nhóm song song: 4
Cỡ: L
Phụ thuộc: T-VOICE-03
Ý tưởng: I-VOICE-PILOT
Sở hữu file: content/posts/unity-platformer/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Apply Bill's relaxed, friendly, conversational Vietnamese dev voice across all 17 Platformer posts with varied natural intros/outros and zero chat abbreviations ('ae', 'ko', 'dc', 'oke'). Preserve 100% of all 129 Unity screenshots, 73 code blocks, math formulas, and ZIP downloads.
- **Không làm:** No chat abbreviations, no em-dashes (—), no forced jokes, no bloated padding.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero chat abbreviations, zero em-dashes, and all 129 Unity screenshots preserved → lệnh `python -c import pathlib, re; root=pathlib.Path('.'); files=sorted((root/'content/posts/unity-platformer').glob('*.md')); assert len(files)==17; slang_re=re.compile(r'\b(ae|ko|dc|oke)\b', re.I); imgs=sum(len(re.findall(r'!\[[^\]]*\]\(([^)]+)\)', f.read_text(encoding='utf-8'))) for f in files); bad_slang=[str(f) for f in files if slang_re.search(re.sub(r'```[\s\S]*?```','',f.read_text(encoding='utf-8')))]; bad_em=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; assert imgs>=125, f'Lost screenshots: {imgs}'; assert not bad_slang, f'Chat abbreviations found: {bad_slang}'; assert not bad_em, f'Em-dashes found: {bad_em}'; print(f'VOICE_PLATFORMER_OK imgs={imgs}')` thoát 0, output có `VOICE_PLATFORMER_OK`
  2. Compile posts cleanly → lệnh `cmd /c node scripts/compile-posts.mjs` thoát 0

### T-VOICE-05: Apply clean Bill conversational voice (zero chat slang) to 15 HLSL + 33 C# Docs

```task
ID: T-VOICE-05
Phase: VOICE
Nhóm song song: 5
Cỡ: L
Phụ thuộc: T-VOICE-04
Ý tưởng: I-VOICE-PILOT
Sở hữu file: content/docs/hlsl/**, content/docs/csharp/**
File mới: -
Nguồn: -
```

- **Việc cần làm:** Apply Bill's warm, relaxed, natural Vietnamese dev voice across all 15 HLSL docs and 33 C# docs with complete spelled-out Vietnamese (zero 'ae', 'ko', 'dc', 'oke'). Keep technical accuracy, SRP Batcher / Unity caveats, code snippets, and zero em-dashes (—).
- **Không làm:** No chat abbreviations, no em-dashes (—), no anime imagePrompt frontmatter, no uniform AI stencil.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Zero chat abbreviations, zero em-dashes, and zero imagePrompt across all 48 Docs → lệnh `python -c import pathlib, re; root=pathlib.Path('.'); files=sorted((root/'content/docs').rglob('*.md')); assert len(files)==48; slang_re=re.compile(r'\b(ae|ko|dc|oke)\b', re.I); bad_slang=[str(f) for f in files if slang_re.search(re.sub(r'```[\s\S]*?```','',f.read_text(encoding='utf-8')))]; bad_em=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; bad_img=[str(f) for f in files if 'imagePrompt:' in f.read_text(encoding='utf-8')]; assert not bad_slang, f'Chat abbreviations found: {bad_slang}'; assert not bad_em, f'Em-dashes found: {bad_em}'; assert not bad_img, f'imagePrompt found: {bad_img}'; print('VOICE_DOCS_48_OK')` thoát 0, output có `VOICE_DOCS_48_OK`
  2. Compile docs cleanly → lệnh `cmd /c node scripts/compile-docs.mjs` thoát 0

### T-VOICE-06: Full static build & final voice-hygiene verification

```task
ID: T-VOICE-06
Phase: VOICE
Nhóm song song: 6
Cỡ: S
Phụ thuộc: T-VOICE-05
Ý tưởng: I-VOICE-PILOT
Sở hữu file: -
File mới: -
Nguồn: -
```

- **Việc cần làm:** Run full npm run build (118 static pages) and verify zero chat abbreviations, zero em-dashes, zero HTML lesson boxes, and clean preview at http://localhost:3000/.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Full static production build succeeds cleanly (118 pages) → lệnh `cmd /c npm run build` thoát 0, output có `Generating static pages`

### T-VOICE-GATE: Cổng VOICE

```task
ID: T-VOICE-GATE
Phase: VOICE
Nhóm song song: 7
Cỡ: S
Phụ thuộc: mọi task của phase
Ý tưởng: -
Sở hữu file: -
File mới: -
Nguồn: -
```

- **Việc cần làm:** Chạy audit của phase, sinh báo cáo cổng (run gate VOICE), gom mục cần người duyệt xem.
- **Tiêu chí chấp nhận và cách kiểm:**
  1. Mọi task đã tích hợp của phase vẫn xanh → audit mọi task của phase VOICE
  2. Bill reviews full personal-voice Dev Lab & Docs at http://localhost:3000 and approves merge to main → người duyệt xác nhận (`gate`): Bill reviews full personal-voice Dev Lab & Docs at http://localhost:3000 and approves merge to main

