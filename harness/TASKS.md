# BillPortfolio: danh sách task

File này sinh tự động bằng `run report` từ dữ liệu ở `harness/tasks/*.py`. Muốn đổi task thì sửa file dữ liệu rồi sinh lại, đừng sửa tay.

Hiện có 13 task trong 2 phase. 0 tiêu chí chưa có check.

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

## Ý tưởng và task phủ nó

| Mã | Ý tưởng | Task |
|---|---|---|
| I-3D | Raw Three.js close-up hologram + soft circular particles | T-REFA-02, T-REFA-06, T-REFA-07 |
| I-COPY | Builder-voice Arcade descriptions, HLSL-prioritized Docs & tight Lab copy | T-REWR-03 |
| I-CORE | Unified email, sharp personal positioning & curated resume data | T-REWR-01 |
| I-FONT | Hybrid Outfit (EN) + Be Vietnam Pro (VI) & clean prose | T-REFA-01 |
| I-HOME | Pure Hero without topbar clutter, scroll-reveal nav, zero broken images | T-REFA-03, T-REFA-07 |
| I-LAB | De-AI Dev Lab & Docs (zero emojis, editorial dark-amber) | T-REFA-04 |
| I-QA | Full static build + automated browser visual audit | T-REFA-05, T-REFA-06 |
| I-QA2 | Full static build + real browser screenshot audit of rewritten content | T-REWR-04 |
| I-SECTIONS | High-signal ImpactNumbers, de-AI YouTubeChannels & authentic About page | T-REWR-02 |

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

