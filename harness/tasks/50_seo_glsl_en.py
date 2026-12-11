"""Phase SEOG: Live GLSL WebGL renderer, expanded HLSL Docs (15->27), restored & new 9-track SEO Docs (192 pages), and Bilingual EN Dev Lab."""
from dsl import T, C, cmd, doc, gate_task

PHASE = {
    "key": "SEOG",
    "order": 5,
    "name": "Live GLSL Renderer, 9-Track SEO Docs & Bilingual EN Lab",
    "goal": (
        "Build a shared 1-context live WebGL/GLSL step-by-step shader renderer embedded across HLSL Docs & Shader Lab posts, "
        "expand HLSL Docs from 15 to 27 pages, restore & rewrite 70 deleted SEO Docs (Python, JS/TS, Algorithms), "
        "author 4 new SEO tracks (GLSL, C++, Git, SQL), and publish bilingual English editions for Shader & Platformer Lab posts."
    ),
    "gate": "Bill inspects live GLSL canvases, 9-track SEO Docs, and VI/EN Dev Lab at http://localhost:3000 before merging to main.",
    "armed": True,
}

IDEAS = {
    "I-GLSL-ENGINE": {"name": "Shared 1-context WebGL/GLSL live step-by-step shader renderer", "group": "glsl"},
    "I-HLSL-EXPAND": {"name": "Expand HLSL Docs 15->27 and embed live GLSL previews in HLSL Docs + Shader Lab", "group": "hlsl"},
    "I-SEO-RESTORE": {"name": "Restore & rewrite 70 SEO Docs (Python 23, JS/TS 24, Algorithms 23) + 9-track UI", "group": "seo"},
    "I-SEO-NEW": {"name": "Author 4 new SEO Docs tracks: GLSL (15), C++ (20), Git (12), SQL (15)", "group": "seo"},
    "I-LAB-EN": {"name": "Publish English editions for Shader (6) & Platformer (17) Dev Lab posts", "group": "en"},
    "I-SEOG-QA": {"name": "Full static build, zero-regression audit, and Desktop+Mobile Browser Visual QA", "group": "qa"},
}

TASKS = [
    T(
        "T-SEOG-01",
        "Build shared 1-context live WebGL/GLSL shader preview engine & hydrator",
        "SEOG",
        1,
        "M",
        owns=[
            "components/docs/DocEnhancer.tsx",
            "components/lab/PostBody.tsx",
            "app/globals.css",
        ],
        new=[
            "lib/glsl-runner.ts",
            "lib/glsl-demos/types.ts",
            "lib/glsl-demos/basics.ts",
            "lib/glsl-demos/lighting.ts",
            "lib/glsl-demos/procedural.ts",
            "lib/glsl-demos/lab.ts",
            "lib/glsl-demos/index.ts",
            "components/shader/hydrateGlslDemos.ts",
        ],
        ideas=["I-GLSL-ENGINE"],
        work=(
            "Implement a lightweight shared-WebGL-context GLSL preview engine (lib/glsl-runner.ts) supporting 2D quad & 3D orbit sphere/torus/plane meshes, "
            "IntersectionObserver pausing, step-switcher tabs, interactive uniform sliders, and toggleable GLSL code drawer with copy button. "
            "Author typed GLSL demo presets in lib/glsl-demos/* matching every HLSL doc step, Shader Lab breakdown step, and GLSL track lesson, "
            "and wire automatic hydration into DocEnhancer.tsx and PostBody.tsx."
        ),
        avoid="Never create a separate WebGL context per canvas (use 1 shared offscreen WebGL context blitting to 2D canvases). Never use Three.js scene bloat inside inline shader widgets.",
        criteria=[
            C(
                "GLSL engine, demos registry, and hydrators exist and pass TypeScript + ESLint",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib; root=pathlib.Path('.'); "
                        "req=['lib/glsl-runner.ts','lib/glsl-demos/index.ts','components/shader/hydrateGlslDemos.ts']; "
                        "assert all((root/p).exists() for p in req), 'Missing GLSL engine files'; "
                        "doc_e=(root/'components/docs/DocEnhancer.tsx').read_text(encoding='utf-8'); "
                        "post_b=(root/'components/lab/PostBody.tsx').read_text(encoding='utf-8'); "
                        "assert 'hydrateGlslDemos' in doc_e and 'hydrateGlslDemos' in post_b, 'Hydrator not wired'; "
                        "print('GLSL_ENGINE_WIRED_OK')"
                    ],
                    name="glsl-engine-check",
                    expect="GLSL_ENGINE_WIRED_OK",
                ),
            ),
            C(
                "TypeScript check and ESLint pass cleanly",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-seog-01"),
            ),
        ],
    ),
    T(
        "T-SEOG-02",
        "Expand HLSL Docs (15 -> 27) & embed step-by-step live GLSL renders in HLSL Docs + 6 Shader Lab posts",
        "SEOG",
        2,
        "L",
        deps=["T-SEOG-01"],
        owns=[
            "content/docs/hlsl/**",
            "content/posts/shader/**",
        ],
        ideas=["I-HLSL-EXPAND"],
        work=(
            "Write 12 new intermediate/production Unity 6 URP 17 HLSL doc pages (16-fresnel-va-rim-light through 27-urp-render-graph-fullscreen-pass) in Bill's clean conversational Vietnamese voice, "
            "and embed step-by-step live GLSL WebGL previews (<div class='glsl-embed' data-demo='...'></div>) across HLSL Docs (02..27) and all 6 Shader Lab VI posts."
        ),
        avoid="Zero chat abbreviations (ae, ko, dc, oke), zero em-dashes (—), zero anime imagePrompt, zero HTML lesson boxes, and every data-demo ID must exist in lib/glsl-demos.",
        criteria=[
            C(
                "27 HLSL docs & 6 Shader Lab posts contain valid live GLSL embeds with zero voice/hygiene violations",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "hlsl=sorted((root/'content/docs/hlsl').glob('*.md')); "
                        "assert len(hlsl)==27, f'Expected 27 HLSL docs, got {len(hlsl)}'; "
                        "sh=[f for f in sorted((root/'content/posts/shader').glob('*.md')) if not f.name.endswith('-en.md')]; "
                        "assert len(sh)==6; "
                        "all_f=hlsl+sh; "
                        "slang_re=re.compile(r'\\b(ae|ko|dc|oke)\\b', re.I); "
                        "bad_slang=[str(f) for f in all_f if slang_re.search(re.sub(r'```[\\s\\S]*?```','',f.read_text(encoding='utf-8')))]; "
                        "bad_em=[str(f) for f in all_f if '—' in f.read_text(encoding='utf-8')]; "
                        "assert not bad_slang, f'Slang: {bad_slang}'; "
                        "assert not bad_em, f'Em-dash: {bad_em}'; "
                        "demo_src='\\n'.join(p.read_text(encoding='utf-8') for p in (root/'lib/glsl-demos').glob('*.ts')); "
                        "valid_ids=set(re.findall(r\"['\\\"]([a-z0-9-]+)['\\\"]\\s*:\\s*\\{\", demo_src)); "
                        "used=[m for f in all_f for m in re.findall(r'data-demo=\"([^\"]+)\"', f.read_text(encoding='utf-8'))]; "
                        "missing=[u for u in used if u not in valid_ids]; "
                        "assert len(used)>=25, f'Too few GLSL embeds: {len(used)}'; "
                        "assert not missing, f'Unknown data-demo IDs: {missing}'; "
                        "print(f'HLSL_27_GLSL_OK embeds={len(used)}')"
                    ],
                    name="hlsl-27-glsl-check",
                    expect="HLSL_27_GLSL_OK",
                ),
            ),
            C(
                "Compile docs & posts cleanly",
                cmd(["cmd", "/c", "npm run compile-posts"], name="compile-seog-02"),
            ),
        ],
    ),
    T(
        "T-SEOG-03",
        "Restore & rewrite 70 SEO Docs (Python 23, JS/TS 24, Algorithms 23) + upgrade 9-track Docs UI",
        "SEOG",
        3,
        "L",
        deps=["T-SEOG-02"],
        owns=[
            "lib/docs-tracks.ts",
            "app/docs/page.tsx",
            "components/docs/DocsTabs.tsx",
            "components/docs/DocEnhancer.tsx",
            "content/docs/python/**",
            "content/docs/javascript/**",
            "content/docs/algorithms/**",
        ],
        ideas=["I-SEO-RESTORE"],
        work=(
            "Restore all 70 deleted SEO Docs pages from commit 5a50bb94 (python 23, javascript 24, algorithms 23), "
            "rewrite every single one using parallel subagents into Bill's clean conversational Vietnamese voice (zero slang, zero em-dashes, zero anime imagePrompt, non-uniform structure, strong SEO titles/descriptions), "
            "and upgrade lib/docs-tracks.ts, app/docs/page.tsx, DocsTabs.tsx, and DocEnhancer.tsx labels for all 9 SEO tracks."
        ),
        avoid="Never delete any restored page; zero chat slang (ae, ko, dc, oke), zero em-dashes (—), zero imagePrompt frontmatter.",
        criteria=[
            C(
                "All 70 restored pages pass voice, SEO, and zero-imagePrompt hygiene checks",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "py=list((root/'content/docs/python').glob('*.md')); "
                        "js=list((root/'content/docs/javascript').glob('*.md')); "
                        "al=list((root/'content/docs/algorithms').glob('*.md')); "
                        "assert len(py)==23 and len(js)==24 and len(al)==23, f'Counts: py={len(py)} js={len(js)} al={len(al)}'; "
                        "files=py+js+al; "
                        "slang_re=re.compile(r'\\b(ae|ko|dc|oke)\\b', re.I); "
                        "bad_slang=[str(f) for f in files if slang_re.search(re.sub(r'```[\\s\\S]*?```','',f.read_text(encoding='utf-8')))]; "
                        "bad_em=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; "
                        "bad_img=[str(f) for f in files if 'imagePrompt:' in f.read_text(encoding='utf-8') or 'imageIdea:' in f.read_text(encoding='utf-8')]; "
                        "assert not bad_slang, f'Slang: {bad_slang[:5]}'; "
                        "assert not bad_em, f'Em-dash: {bad_em[:5]}'; "
                        "assert not bad_img, f'imagePrompt: {bad_img[:5]}'; "
                        "print('RESTORED_70_SEO_OK')"
                    ],
                    name="seo-restore-70-check",
                    expect="RESTORED_70_SEO_OK",
                ),
            ),
            C(
                "Compile docs cleanly",
                cmd(["cmd", "/c", "node scripts/compile-docs.mjs"], name="compile-docs-seog-03"),
            ),
        ],
    ),
    T(
        "T-SEOG-04",
        "Author 4 new SEO Docs tracks: GLSL (15), C++ (20), Git (12), SQL (15)",
        "SEOG",
        4,
        "L",
        deps=["T-SEOG-03"],
        owns=[
            "content/docs/glsl/**",
            "content/docs/cpp/**",
            "content/docs/git/**",
            "content/docs/sql/**",
        ],
        ideas=["I-SEO-NEW"],
        work=(
            "Author 62 brand-new Vietnamese SEO Docs pages across 4 new tracks using parallel subagents in Bill's clean conversational voice: "
            "glsl (15 pages with live interactive GLSL demos & HLSL comparisons), cpp (20 pages covering fundamentals, pointers, RAII, smart pointers, STL, move semantics & Game Dev C++), "
            "git (12 practical workflow pages from init/branch/merge/rebase to bisect/reflog/Git LFS for Unity), and sql (15 practical database pages from SELECT/JOIN/Window Functions to indexes/ACID/game schema design)."
        ),
        avoid="Zero chat slang (ae, ko, dc, oke), zero em-dashes (—), zero anime imagePrompt, zero uniform factory template.",
        criteria=[
            C(
                "All 62 new SEO Docs pages exist (192 total across 9 tracks) and pass hygiene + demo ID checks",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "counts={t: len(list((root/'content/docs'/t).glob('*.md'))) for t in ['csharp','hlsl','glsl','cpp','python','javascript','algorithms','git','sql']}; "
                        "assert counts['glsl']==15 and counts['cpp']==20 and counts['git']==12 and counts['sql']==15, f'Counts: {counts}'; "
                        "all_docs=list((root/'content/docs').rglob('*.md')); "
                        "assert len(all_docs)==192, f'Expected 192 docs, got {len(all_docs)}'; "
                        "slang_re=re.compile(r'\\b(ae|ko|dc|oke)\\b', re.I); "
                        "bad_slang=[str(f) for f in all_docs if slang_re.search(re.sub(r'```[\\s\\S]*?```','',f.read_text(encoding='utf-8')))]; "
                        "bad_em=[str(f) for f in all_docs if '—' in f.read_text(encoding='utf-8')]; "
                        "bad_img=[str(f) for f in all_docs if 'imagePrompt:' in f.read_text(encoding='utf-8')]; "
                        "demo_src='\\n'.join(p.read_text(encoding='utf-8') for p in (root/'lib/glsl-demos').glob('*.ts')); "
                        "valid_ids=set(re.findall(r\"['\\\"]([a-z0-9-]+)['\\\"]\\s*:\\s*\\{\", demo_src)); "
                        "glsl_used=[m for f in (root/'content/docs/glsl').glob('*.md') for m in re.findall(r'data-demo=\"([^\"]+)\"', f.read_text(encoding='utf-8'))]; "
                        "missing=[u for u in glsl_used if u not in valid_ids]; "
                        "assert len(glsl_used)>=10, f'GLSL track needs live demos, got {len(glsl_used)}'; "
                        "assert not missing, f'Unknown GLSL demo IDs: {missing}'; "
                        "assert not bad_slang, f'Slang: {bad_slang[:5]}'; "
                        "assert not bad_em, f'Em-dash: {bad_em[:5]}'; "
                        "assert not bad_img, f'imagePrompt: {bad_img[:5]}'; "
                        "print(f'ALL_9_TRACKS_192_DOCS_OK glsl_demos={len(glsl_used)}')"
                    ],
                    name="seo-new-tracks-check",
                    expect="ALL_9_TRACKS_192_DOCS_OK",
                ),
            ),
            C(
                "Compile all 192 docs cleanly",
                cmd(["cmd", "/c", "node scripts/compile-docs.mjs"], name="compile-docs-seog-04"),
            ),
        ],
    ),
    T(
        "T-SEOG-05",
        "Create bilingual English editions for Shader (6) & Platformer (17) Dev Lab posts",
        "SEOG",
        5,
        "L",
        deps=["T-SEOG-04"],
        owns=[
            "lib/series.ts",
            "content/posts/shader/**",
            "content/posts/unity-platformer/**",
        ],
        ideas=["I-LAB-EN"],
        work=(
            "Add nameEn/descriptionEn for shader series in lib/series.ts, add matching translationKey to all 6 Shader VI and 17 Platformer VI posts, "
            "and write natural, conversational English editions (*-en.md) for all 6 Shader posts (preserving live GLSL embeds & HLSL code) and all 17 Platformer posts (preserving all 129 Unity screenshots & 73 code blocks)."
        ),
        avoid="Zero em-dashes (—), zero broken image paths, zero missing translation partners, zero dropped GLSL demo embeds.",
        criteria=[
            C(
                "All 6 Shader EN & 17 Platformer EN posts exist with matching translationKey, zero em-dashes, and all images/demos preserved",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "sh_en=sorted((root/'content/posts/shader').glob('*-en.md')); "
                        "pl_en=sorted((root/'content/posts/unity-platformer').glob('*-en.md')); "
                        "assert len(sh_en)==6 and len(pl_en)==17, f'Counts: sh_en={len(sh_en)} pl_en={len(pl_en)}'; "
                        "pl_imgs=sum(len(re.findall(r'!\\[[^\\]]*\\]\\(([^)]+)\\)', f.read_text(encoding='utf-8'))) for f in pl_en); "
                        "assert pl_imgs>=125, f'Lost screenshots in EN platformer: {pl_imgs}'; "
                        "sh_demos=sum(len(re.findall(r'data-demo=\"([^\"]+)\"', f.read_text(encoding='utf-8'))) for f in sh_en); "
                        "assert sh_demos>=6, f'Missing GLSL demos in EN shader posts: {sh_demos}'; "
                        "bad_em=[str(f) for f in sh_en+pl_en if '—' in f.read_text(encoding='utf-8')]; "
                        "assert not bad_em, f'Em-dash in EN posts: {bad_em}'; "
                        "print(f'EN_LAB_23_OK pl_imgs={pl_imgs} sh_demos={sh_demos}')"
                    ],
                    name="en-lab-check",
                    expect="EN_LAB_23_OK",
                ),
            ),
            C(
                "Compile all bilingual posts & RSS feed cleanly (validates every translationKey pair)",
                cmd(["cmd", "/c", "node scripts/compile-posts.mjs"], name="compile-posts-seog-05"),
            ),
        ],
    ),
    T(
        "T-SEOG-06",
        "Full static build, zero-regression audit, and Desktop+Mobile Browser Visual QA",
        "SEOG",
        6,
        "M",
        deps=["T-SEOG-05"],
        owns=["lib/glsl-runner.ts", "app/globals.css"],
        new=["harness/results/seog-verification.md"],
        ideas=["I-SEOG-QA"],
        work=(
            "Run full npm run build (all 192 SEO Docs + 71 bilingual Lab posts + sitemap), verify zero TypeScript/lint/compile warnings, "
            "and run Desktop (1440x900) + Mobile (390x844) Browser Visual QA at http://localhost:3000/ checking live GLSL canvases, "
            "HLSL expanded docs, 9-track /docs/ index & DocsTabs, GLSL/C++/Git/SQL pages, and VI<->EN Dev Lab switcher."
        ),
        criteria=[
            C(
                "Full static production build succeeds cleanly",
                cmd(["cmd", "/c", "npm run build"], name="next-build-seog-final", expect="Generating static pages", tier="fast"),
            ),
            C(
                "Browser Visual QA report recorded with zero console errors & verified GLSL canvas pixels",
                doc("harness/results/seog-verification.md", "1440", "390", "Console errors: 0", "Horizontal overflow: 0"),
            ),
        ],
    ),
    gate_task("SEOG", 7, "Bill inspects Live GLSL shader renders, 192 SEO Docs (9 tracks), and Bilingual EN Dev Lab at http://localhost:3000 and approves merge to main"),
]
