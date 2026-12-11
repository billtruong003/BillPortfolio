"""Phase DEAI: Deep De-AI rewrite of Dev Lab (48 posts) & Vietnamese Docs (48 core Unity/HLSL pages)."""
from dsl import T, C, cmd, doc, gate_task

PHASE = {
    "key": "DEAI",
    "order": 3,
    "name": "De-AI Dev Lab & Docs Deep Rewrite",
    "goal": "Eliminate all 4 AI hotspots across Dev Lab and Docs: prune filler tracks & drafts, strip 70+ inline HTML lesson boxes & em-dash titles, tighten Claude prose across Shader/Shmup/Platformer, and rewrite all 48 core HLSL & C# Docs out of the factory template.",
    "gate": "Zero inline lesson HTML boxes, zero em-dash titles, zero anime imagePrompt frontmatter, zero hotlink warnings, full static build passes cleanly, and Desktop+Mobile browser visual QA passes at http://localhost:3000.",
    "armed": True,
}

IDEAS = {
    "I-PRUNE": {"name": "Prune SwiftUI, duplicate C# Lab, 13 dead drafts & 3 W3Schools doc tracks", "group": "prune"},
    "I-LAB-SH": {"name": "Strip 70+ HTML lesson boxes & de-Claude Shader (6) + Shmup (24)", "group": "lab"},
    "I-LAB-PL": {"name": "Tighten & de-Claude Platformer (17) keeping all 129 Unity screenshots", "group": "lab"},
    "I-DOCS-HLSL": {"name": "Rewrite 15 HLSL Docs in real Technical Artist voice", "group": "docs"},
    "I-DOCS-CS": {"name": "Rewrite 33 C# Docs shattering the 33/33 AI template", "group": "docs"},
    "I-DEAI-QA": {"name": "Full static export + automated AI-hygiene audit + browser QA", "group": "qa"},
}

TASKS = [
    T(
        "T-DEAI-01",
        "Prune SwiftUI, duplicate C# Lab, 13 drafts & 3 W3Schools doc tracks",
        "DEAI",
        1,
        "S",
        owns=[
            "lib/series.ts",
            "lib/docs-tracks.ts",
            "app/docs/page.tsx",
            "content/posts/unity-shmup/unity-shmup-00-setup.md",
            "content/posts/unity-shmup/unity-shmup-00-setup-en.md",
        ],
        removes=[
            "content/posts/swift/**",
            "content/posts/csharp/**",
            "content/posts/unity/**",
            "content/posts/hidden-features-in-games.md",
            "content/posts/game-dev-journey.md",
            "content/posts/game-performance-optimization.md",
            "content/posts/scene-switcher-tool-unity.md",
            "content/posts/shader/shader-basic-unity-hlsl.md",
            "content/posts/shader/gpu-instancing-interactive-foliage.md",
            "content/posts/shader/toon-shading-unity-urp.md",
            "content/docs/python/**",
            "content/docs/javascript/**",
            "content/docs/algorithms/**",
        ],
        ideas=["I-PRUNE"],
        work=(
            "Remove 5 ChatGPT-style SwiftUI posts, 7 duplicate C# Lab posts, 13 dead drafts, and 3 generic W3Schools/NeetCode doc tracks (python, javascript, algorithms). "
            "Update lib/series.ts (3 flagship series: shader, shmup, platformer), lib/docs-tracks.ts & app/docs/page.tsx (2 core tracks: C# & HLSL cho Unity), "
            "and redirect /lab/series/csharp links in unity-shmup-00-setup(.md/-en.md) to /docs/csharp."
        ),
        criteria=[
            C(
                "Only 48 flagship Lab posts and 48 core C#/HLSL docs remain with zero drafts or duplicate H1s",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "posts=list((root/'content/posts').rglob('*.md')); "
                        "docs=list((root/'content/docs').rglob('*.md')); "
                        "assert len(posts)>=48, f'Expected >=48 posts, got {len(posts)}'; "
                        "assert len(docs)>=48, f'Expected >=48 docs, got {len(docs)}'; "
                        "assert not (root/'content/posts/swift').exists(); "
                        "bad_h1=[str(p) for p in posts if re.search(r'^#\\s+', p.read_text(encoding='utf-8').split('---',2)[-1], re.M)]; "
                        "assert not bad_h1, f'Duplicate H1 in: {bad_h1}'; "
                        "print('PRUNE_AND_CONSOLIDATE_OK')"
                    ],
                    name="prune-check",
                    expect="PRUNE_AND_CONSOLIDATE_OK",
                ),
            ),
            C(
                "Compile posts & docs cleanly and pass TS + ESLint",
                cmd(["cmd", "/c", "npm run compile-posts && npx tsc --noEmit && npm run lint"], name="compile-tsc-lint-01"),
            ),
        ],
    ),
    T(
        "T-DEAI-02",
        "Strip 70+ HTML lesson boxes & de-Claude Shader (6) + Shmup (24)",
        "DEAI",
        2,
        "L",
        deps=["T-DEAI-01"],
        owns=[
            "content/posts/shader/**",
            "content/posts/unity-shmup/**",
        ],
        ideas=["I-LAB-SH"],
        work=(
            "Remove every <div class='lesson-...'> / <div class='strip'> inline HTML box from all 6 shader posts and all 24 unity-shmup posts (VI + EN), converting info cleanly to native Markdown. "
            "Rewrite all 24 unity-shmup titles to remove all Claude em-dash (—) formulas and remove em-dashes & Claude filler phrases from prose across all 30 files while keeping 100% of code, Unity images, and ZIP downloads intact."
        ),
        avoid="Never delete any real Unity screenshot, code block, or downloadable ZIP link.",
        criteria=[
            C(
                "Zero lesson HTML divs and zero em-dashes in Shader & Shmup posts",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "files=list((root/'content/posts/shader').glob('*.md'))+list((root/'content/posts/unity-shmup').glob('*.md')); "
                        "assert len(files)>=30; "
                        "divs=[str(f) for f in files if 'class=\"lesson-' in f.read_text(encoding='utf-8') or 'class=\"strip\"' in f.read_text(encoding='utf-8')]; "
                        "ems=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; "
                        "assert not divs, f'HTML boxes remain: {divs}'; "
                        "assert not ems, f'Em-dashes remain: {ems}'; "
                        "print('SHADER_SHMUP_DEAI_CLEAN')"
                    ],
                    name="shader-shmup-deai-check",
                    expect="SHADER_SHMUP_DEAI_CLEAN",
                ),
            ),
            C(
                "Compile posts cleanly",
                cmd(["cmd", "/c", "node scripts/compile-posts.mjs"], name="compile-posts-02"),
            ),
        ],
    ),
    T(
        "T-DEAI-03",
        "Tighten & de-Claude Platformer series (17 VI posts)",
        "DEAI",
        3,
        "L",
        deps=["T-DEAI-02"],
        owns=[
            "content/posts/unity-platformer/**",
        ],
        ideas=["I-LAB-PL"],
        work=(
            "Tighten all 17 unity-platformer markdown posts to remove verbose Claude lecturing padding, repetitive 'không phải A, mà là B' transitions, and redundant **X**: bullet walls — "
            "reducing overall prose word count noticeably while keeping 100% of all 129 Unity screenshots, C# scripts, Inspector tables, jump math formulas, and ZIP links."
        ),
        avoid="Never break any image path, code block, or math formula.",
        criteria=[
            C(
                "Platformer posts tightened, zero em-dashes, and all 129 Unity screenshots preserved",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "files=[f for f in sorted((root/'content/posts/unity-platformer').glob('*.md')) if not f.name.endswith('-en.md')]; "
                        "assert len(files)==17; "
                        "imgs=sum(len(re.findall(r'!\\[[^\\]]*\\]\\(([^)]+)\\)', f.read_text(encoding='utf-8'))) for f in files); "
                        "assert imgs>=125, f'Lost Unity screenshots: {imgs}'; "
                        "ems=[str(f) for f in files if '—' in f.read_text(encoding='utf-8')]; "
                        "assert not ems, f'Em-dashes found: {ems}'; "
                        "words=sum(len(re.sub(r'```[\\s\\S]*?```','',f.read_text(encoding='utf-8')).split()) for f in files); "
                        "assert words < 34000, f'Prose still too bloated: {words} words (was ~41800)'; "
                        "print(f'PLATFORMER_TIGHTENED_OK words={words} imgs={imgs}')"
                    ],
                    name="platformer-deai-check",
                    expect="PLATFORMER_TIGHTENED_OK",
                ),
            ),
            C(
                "Compile posts cleanly",
                cmd(["cmd", "/c", "node scripts/compile-posts.mjs"], name="compile-posts-03"),
            ),
        ],
    ),
    T(
        "T-DEAI-04",
        "De-AI & rewrite HLSL cho Unity Docs (15 pages)",
        "DEAI",
        4,
        "M",
        deps=["T-DEAI-03"],
        owns=[
            "content/docs/hlsl/**",
        ],
        ideas=["I-DOCS-HLSL"],
        work=(
            "Strip all anime image/imageIdea/imagePrompt frontmatter from all 15 content/docs/hlsl/*.md files. "
            "Rewrite all 15 pages in authentic Technical Artist Vietnamese voice: break the 15/15 identical '> **Lỗi hay gặp:**' + '## Bài tập' factory stencil, "
            "drop textbook metaphors ('đội thợ sơn'), add real URP/SRP Batcher insights, and cross-link into Bill's 6 deep-dive URP shader posts on /lab/."
        ),
        avoid="Never include em-dashes (—); compile-docs.mjs rejects them.",
        criteria=[
            C(
                "Zero anime imagePrompt, zero em-dashes, and broken factory template across 15 HLSL docs",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib; root=pathlib.Path('.'); "
                        "files=sorted((root/'content/docs/hlsl').glob('*.md')); "
                        "assert len(files)>=15; "
                        "txts=[f.read_text(encoding='utf-8') for f in files]; "
                        "assert not any('imagePrompt:' in t or 'imageIdea:' in t for t in txts), 'Anime imagePrompt still present'; "
                        "assert not any('—' in t for t in txts), 'Em-dash present'; "
                        "baitap=sum(1 for t in txts if '## Bài tập' in t); "
                        "loi=sum(1 for t in txts if '> **Lỗi hay gặp:**' in t); "
                        "assert baitap <= len(files)//2 + 1 and loi <= len(files)//2 + 1, f'Factory stencil still too uniform: baitap={baitap}/{len(files)} loi={loi}/{len(files)}'; "
                        "assert any('/lab/shader-' in t for t in txts), 'Missing cross-links to /lab/ shader breakdowns'; "
                        "print(f'HLSL_DOCS_DEAI_OK baitap={baitap} loi={loi}')"
                    ],
                    name="hlsl-docs-check",
                    expect="HLSL_DOCS_DEAI_OK",
                ),
            ),
            C(
                "Compile docs cleanly",
                cmd(["cmd", "/c", "node scripts/compile-docs.mjs"], name="compile-docs-04"),
            ),
        ],
    ),
    T(
        "T-DEAI-05",
        "De-AI & rewrite C# Docs (33 pages)",
        "DEAI",
        5,
        "L",
        deps=["T-DEAI-04"],
        owns=[
            "content/docs/csharp/**",
        ],
        ideas=["I-DOCS-CS"],
        work=(
            "Strip all anime image/imageIdea/imagePrompt frontmatter from all 33 content/docs/csharp/*.md files. "
            "Rewrite all 33 C# pages to shatter the 33/33 identical factory template ('> **Lỗi hay gặp:**' x33, '## Bài tập' x33, textbook metaphors), "
            "grounding prose directly in real Unity C# habits (MonoBehaviour, float suffix, GC allocs, NullReferenceException, events/Action) with varied natural structure and zero em-dashes."
        ),
        avoid="Never include em-dashes (—); keep code snippets valid .NET 8 / C# 12.",
        criteria=[
            C(
                "Zero anime imagePrompt, zero em-dashes, and broken factory template across 33 C# docs",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib; root=pathlib.Path('.'); "
                        "files=sorted((root/'content/docs/csharp').glob('*.md')); "
                        "assert len(files)==33; "
                        "txts=[f.read_text(encoding='utf-8') for f in files]; "
                        "assert not any('imagePrompt:' in t or 'imageIdea:' in t for t in txts), 'Anime imagePrompt still present'; "
                        "assert not any('—' in t for t in txts), 'Em-dash present'; "
                        "baitap=sum(1 for t in txts if '## Bài tập' in t); "
                        "loi=sum(1 for t in txts if '> **Lỗi hay gặp:**' in t); "
                        "assert baitap <= 14 and loi <= 14, f'Factory stencil still too uniform: baitap={baitap}/33 loi={loi}/33'; "
                        "print(f'CSHARP_DOCS_DEAI_OK baitap={baitap} loi={loi}')"
                    ],
                    name="csharp-docs-check",
                    expect="CSHARP_DOCS_DEAI_OK",
                ),
            ),
            C(
                "Compile docs cleanly",
                cmd(["cmd", "/c", "node scripts/compile-docs.mjs"], name="compile-docs-05"),
            ),
        ],
    ),
    T(
        "T-DEAI-06",
        "Full static build + AI-hygiene verification + Desktop & Mobile visual QA",
        "DEAI",
        6,
        "S",
        deps=["T-DEAI-05"],
        new=["harness/results/deai-verification.md"],
        ideas=["I-DEAI-QA"],
        work=(
            "Run full npm run build, visually inspect /lab/, /lab/shader-dissolve-transition-urp/, /lab/unity-shmup-04-object-pool/, /lab/unity-platformer-00-pixel-art-setup/, "
            "/docs/, /docs/hlsl/shader-la-gi/, and /docs/csharp/gioi-thieu/ on Desktop 1440x900 and Mobile 390x844, verify zero broken links/images/overflow/console errors, and record report."
        ),
        criteria=[
            C(
                "Full static build passes cleanly with zero hotlink warnings",
                cmd(["cmd", "/c", "npm run build"], name="next-build-deai", expect="Generating static pages", tier="fast"),
            ),
            C(
                "Visual & AI-hygiene verification report recorded",
                doc("harness/results/deai-verification.md", "1440", "390", "Console errors: 0", "Horizontal overflow: 0"),
            ),
        ],
    ),
    gate_task("DEAI", 7, "Bill reviews de-AI Dev Lab & Docs at http://localhost:3000 and approves before merging to main"),
]
