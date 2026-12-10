"""Phase REWR: Full editorial content rewrite & signal curation across BillPortfolio."""
from dsl import T, C, cmd, doc, gate_task

PHASE = {
    "key": "REWR",
    "order": 2,
    "name": "Content Rewrite & Editorial Polish",
    "goal": "Unify personal Technical Artist / Senior Unity Engineer voice, fix email/positioning mismatches, curate high-signal portfolio & milestones, de-AI Arcade/YouTube/About copy, and verify visually.",
    "gate": "All rewritten pages compile cleanly (205 static pages), pass automated checks & real Desktop+Mobile browser visual QA, hosted locally at http://localhost:3000 for Bill to review.",
    "armed": True,
}

IDEAS = {
    "I-CORE": {"name": "Unified email, sharp personal positioning & curated resume data", "group": "core"},
    "I-SECTIONS": {"name": "High-signal ImpactNumbers, de-AI YouTubeChannels & authentic About page", "group": "sections"},
    "I-COPY": {"name": "Builder-voice Arcade descriptions, HLSL-prioritized Docs & tight Lab copy", "group": "copy"},
    "I-QA2": {"name": "Full static build + real browser screenshot audit of rewritten content", "group": "qa"},
}

TASKS = [
    T(
        "T-REWR-01",
        "Unify brand data, curate portfolio/milestones & align Contact/Lucy copy",
        "REWR",
        1,
        "M",
        owns=[
            "data/site.json",
            "data/resume.json",
            "data/services.ts",
            "components/overlay/Lucy.tsx",
            "components/sections/Contact.tsx",
        ],
        ideas=["I-CORE"],
        work=(
            "Fix email mismatch (billtruong003@gmail.com everywhere including Lucy.tsx). "
            "Sharpen data/site.json and data/resume.json (profile.about, company stories, productions priority order, curated high-signal portfolio adding Timeless Soul & Zombie War and removing beginner filler, factual Awards & Recognition milestones, remove Marathon Edu from top studio logos while keeping it in Teaching). "
            "Align Contact.tsx, data/services.ts, and Lucy.tsx copy to Bill's personal Unity Engineer / Technical Artist voice with clear pointer to billthedevstudio.com for studio outsourcing."
        ),
        avoid="Never invent fake companies, metrics, or credentials; keep 100% factual career data from resume.json.",
        criteria=[
            C(
                "Single unified email (billtruong003@gmail.com) and zero truongbill003 typo",
                cmd(
                    [
                        "python", "-c",
                        "import json; l=open('components/overlay/Lucy.tsx',encoding='utf-8').read(); "
                        "s=json.loads(open('data/site.json',encoding='utf-8').read()); "
                        "r=json.loads(open('data/resume.json',encoding='utf-8').read()); "
                        "assert 'truongbill003' not in l, 'Old wrong email still in Lucy.tsx'; "
                        "assert 'billtruong003@gmail.com' in l, 'Unified email missing from Lucy.tsx'; "
                        "assert s['email'] == r['profile']['contact']['email'] == 'billtruong003@gmail.com'; "
                        "assert 'What are his rates?' not in l, 'Old rates chip still in Lucy.tsx'; "
                        "print('CORE_CONTENT_UNIFIED')"
                    ],
                    name="core-content-check",
                    expect="CORE_CONTENT_UNIFIED",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-rewr-01"),
            ),
        ],
    ),
    T(
        "T-REWR-02",
        "Rewrite & unify Homepage sections (Impact, TrustedBy, YouTube, Awards) & /about",
        "REWR",
        2,
        "M",
        deps=["T-REWR-01"],
        owns=[
            "components/sections/ImpactNumbers.tsx",
            "components/sections/TrustedBy.tsx",
            "components/sections/YouTubeChannels.tsx",
            "components/sections/Certifications.tsx",
            "app/page.tsx",
            "app/about/page.tsx",
        ],
        ideas=["I-SECTIONS"],
        work=(
            "Upgrade ImpactNumbers to lead with engineering milestones (50M+ Downloads, 72-90 FPS Quest VR, 10 Playable Builds, 48 Technical Lessons) in crisp dark-amber cards. "
            "Unify YouTubeChannels to the #0c0c0e + #FFB84D dark-amber design language (removing red/pink/violet gradient banners and bubbly rounded-2xl cards). "
            "Polish TrustedBy, Certifications (renamed Milestones & Recognition), app/page.tsx Interactive Lab strip, and rewrite app/about/page.tsx into an authentic, sharp-bordered personal narrative."
        ),
        avoid="No rainbow red/violet gradients on YouTubeChannels; no rounded-full AI pill buttons on /about.",
        criteria=[
            C(
                "YouTubeChannels de-rainbowed and ImpactNumbers uses Game Arcade label",
                cmd(
                    [
                        "python", "-c",
                        "y=open('components/sections/YouTubeChannels.tsx',encoding='utf-8').read(); "
                        "i=open('components/sections/ImpactNumbers.tsx',encoding='utf-8').read(); "
                        "a=open('app/about/page.tsx',encoding='utf-8').read(); "
                        "assert 'from-red-900' not in y and 'text-violet-400' not in y, 'Rainbow styles still in YouTubeChannels'; "
                        "assert 'Game Lab' not in i, 'Stale Game Lab label in ImpactNumbers'; "
                        "assert 'rounded-full' not in a, 'Old rounded-full buttons remain in About'; "
                        "print('SECTIONS_REWRITTEN')"
                    ],
                    name="sections-rewrite-check",
                    expect="SECTIONS_REWRITTEN",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-rewr-02"),
            ),
        ],
    ),
    T(
        "T-REWR-03",
        "Rewrite Arcade game descriptions, prioritize HLSL Docs & tighten Lab copy",
        "REWR",
        3,
        "S",
        deps=["T-REWR-02"],
        owns=[
            "public/webgl-games/registry.json",
            "lib/series.ts",
            "lib/docs-tracks.ts",
            "app/lab/page.tsx",
            "app/docs/page.tsx",
        ],
        ideas=["I-COPY"],
        work=(
            "Rewrite all 10 WebGL game descriptions in public/webgl-games/registry.json into crisp, honest builder voice (removing AI buzzwords like 'dynamic fusion' and 'epic arena'). "
            "Promote HLSL cho Unity to track #2 right after C# in lib/docs-tracks.ts and tighten Vietnamese track descriptions. "
            "Tighten series descriptions in lib/series.ts (labeling SwiftUI clearly as Archive) and refine Lab/Docs hero intros."
        ),
        avoid="Do not break any game IDs, build URLs, series IDs, or doc track IDs.",
        criteria=[
            C(
                "Arcade registry valid JSON without AI cliches and HLSL promoted in docs-tracks",
                cmd(
                    [
                        "python", "-c",
                        "import json; reg=json.loads(open('public/webgl-games/registry.json',encoding='utf-8').read()); "
                        "txt=json.dumps(reg, ensure_ascii=False).lower(); "
                        "assert 'dynamic fusion' not in txt and 'epic arena' not in txt, 'AI buzzwords remain in registry.json'; "
                        "assert len(reg['games']) == 10, 'Game count changed'; "
                        "dt=open('lib/docs-tracks.ts',encoding='utf-8').read(); "
                        "assert dt.index(\"id: 'hlsl'\") < dt.index(\"id: 'javascript'\"), 'HLSL not promoted above JS'; "
                        "print('ARCADE_LAB_DOCS_REWRITTEN')"
                    ],
                    name="copy-rewrite-check",
                    expect="ARCADE_LAB_DOCS_REWRITTEN",
                ),
            ),
            C(
                "TypeScript and ESLint pass",
                cmd(["cmd", "/c", "npx tsc --noEmit && npm run lint"], name="tsc-lint-rewr-03"),
            ),
        ],
    ),
    T(
        "T-REWR-04",
        "Full static build + automated Desktop & Mobile visual QA of rewritten site",
        "REWR",
        4,
        "S",
        deps=["T-REWR-03"],
        new=["harness/results/rewrite-verification.md"],
        ideas=["I-QA2"],
        work=(
            "Run full npm run build (205 static pages), visually audit updated Homepage sections (ImpactNumbers, TrustedBy, YouTubeChannels, Portfolio, Recognition, Contact), "
            "/about/, /arcade/, /lab/, and /docs/ across Desktop 1440x900 and Mobile 390x844, inspect screenshots pixel-by-pixel, and record report in harness/results/rewrite-verification.md."
        ),
        criteria=[
            C(
                "Full static production build succeeds cleanly (205 pages)",
                cmd(["cmd", "/c", "npm run build"], name="next-build-rewr", expect="Generating static pages", tier="fast"),
            ),
            C(
                "Visual verification report recorded for Phase REWR",
                doc("harness/results/rewrite-verification.md", "1440", "390", "Console errors: 0", "Horizontal overflow: 0"),
            ),
        ],
    ),
    gate_task("REWR", 5, "Bill reviews rewritten content at http://localhost:3000 and approves before merging to main"),
]
