"""Phase VOICE: Infuse Bill's authentic, playful, conversational game-dev personality across Dev Lab & Docs."""
from dsl import T, C, cmd, gate_task

PHASE = {
    "key": "VOICE",
    "order": 4,
    "name": "Bill Personal Voice & Playful Tone",
    "goal": "Shift Dev Lab & Docs from dry neutral documentation to Bill's warm, conversational, playfully witty game-dev voice without reintroducing AI cliches, HTML boxes, or em-dashes.",
    "gate": "Bill confirms voice calibration on pilot articles and approves full rollout before merging to main.",
    "armed": True,
}

IDEAS = {
    "I-VOICE-PILOT": {"name": "Calibrate Bill's playful conversational voice on 2 flagship pages", "group": "voice"},
}

TASKS = [
    T(
        "T-VOICE-01",
        "Calibrate Bill's personal playful voice on shader-toon-urp and docs/hlsl/01-shader-la-gi",
        "VOICE",
        1,
        "S",
        owns=[
            "content/posts/shader/shader-toon-urp.md",
            "content/docs/hlsl/01-shader-la-gi.md",
        ],
        ideas=["I-VOICE-PILOT"],
        work=(
            "Rewrite prose in shader-toon-urp.md and docs/hlsl/01-shader-la-gi.md into Bill's friendly, casual, playfully witty Vietnamese game-dev voice "
            "(personal greeting, relatable dev humor, self-aware banter) while preserving 100% of technical accuracy, HLSL/C# code, images, download links, zero em-dashes, and zero HTML lesson boxes."
        ),
        avoid="Never reintroduce AI cliches, emojis, em-dashes (—), or <div class='lesson-...'> boxes.",
        criteria=[
            C(
                "Zero em-dashes, zero HTML boxes, personal Bill voice present, and static build passes",
                cmd(
                    [
                        "python", "-c",
                        "p=open('content/posts/shader/shader-toon-urp.md',encoding='utf-8').read(); "
                        "d=open('content/docs/hlsl/01-shader-la-gi.md',encoding='utf-8').read(); "
                        "assert '—' not in p and '—' not in d, 'Em-dash found'; "
                        "assert 'class=\"lesson-' not in p, 'HTML box found'; "
                        "assert 'Bill' in p and 'Bill' in d, 'Missing personal Bill voice'; "
                        "print('VOICE_PILOT_CLEAN')"
                    ],
                    name="voice-pilot-check",
                    expect="VOICE_PILOT_CLEAN",
                ),
            ),
            C(
                "Static production build succeeds cleanly",
                cmd(["cmd", "/c", "npm run build"], name="next-build-voice-01", expect="Generating static pages", tier="fast"),
            ),
        ],
    ),
    T(
        "T-VOICE-02",
        "Recalibrate pilot voice to Bill's exact relaxed YouTube-dev tone on shader-toon-urp & 01-shader-la-gi",
        "VOICE",
        2,
        "S",
        deps=["T-VOICE-01"],
        owns=[
            "content/posts/shader/shader-toon-urp.md",
            "content/docs/hlsl/01-shader-la-gi.md",
        ],
        ideas=["I-VOICE-PILOT"],
        work=(
            "Rewrite shader-toon-urp.md and docs/hlsl/01-shader-la-gi.md in Bill's exact relaxed, natural conversational Vietnamese dev tone "
            "(matching Bill's own sample opener 'Hello ae, lại là Bill đây... Oke rồi không chần chừ nữa let's gooo' without forced try-hard jokes)."
        ),
        avoid="No forced jokes every paragraph, no em-dashes (—), no HTML boxes, no emojis.",
        criteria=[
            C(
                "Pilot matches Bill's relaxed tone with zero em-dashes or HTML boxes",
                cmd(
                    [
                        "python", "-c",
                        "p=open('content/posts/shader/shader-toon-urp.md',encoding='utf-8').read(); "
                        "d=open('content/docs/hlsl/01-shader-la-gi.md',encoding='utf-8').read(); "
                        "assert 'Hello ae, lại là Bill đây' in p, 'Missing Bill opener'; "
                        "assert '—' not in p and '—' not in d, 'Em-dash found'; "
                        "assert 'class=\"lesson-' not in p, 'HTML box found'; "
                        "print('VOICE_CALIBRATED_V2')"
                    ],
                    name="voice-v2-check",
                    expect="VOICE_CALIBRATED_V2",
                ),
            ),
            C(
                "Static production build succeeds cleanly",
                cmd(["cmd", "/c", "npm run build"], name="next-build-voice-02", expect="Generating static pages", tier="fast"),
            ),
        ],
    ),
    T(
        "T-VOICE-03",
        "Apply clean Bill conversational voice (zero chat slang) to 6 Shader + 24 Shmup posts",
        "VOICE",
        3,
        "L",
        deps=["T-VOICE-02"],
        owns=[
            "content/posts/shader/**",
            "content/posts/unity-shmup/**",
        ],
        ideas=["I-VOICE-PILOT"],
        work=(
            "Apply Bill's relaxed, friendly, conversational dev voice across all 6 Shader posts and all 24 Shmup posts (12 VI + 12 EN), "
            "spelling out all Vietnamese words completely (zero chat abbreviations like 'ae', 'ko', 'dc', 'oke'). Vary intros/outros naturally; preserve 100% of code, images, and ZIP downloads."
        ),
        avoid="No chat abbreviations (ae, ko, dc, oke), no forced stand-up jokes, no em-dashes (—), no HTML lesson boxes.",
        criteria=[
            C(
                "Zero chat abbreviations, zero em-dashes, and zero HTML boxes across Shader & Shmup",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "files=sorted((root/'content/posts/shader').glob('*.md'))+sorted((root/'content/posts/unity-shmup').glob('*.md')); "
                        "assert len(files)==30; "
                        "slang_re=re.compile(r'\\b(ae|ko|dc|oke)\\b', re.I); "
                        "bad_slang=[]; bad_em=[]; bad_div=[]; "
                        "for f in files: "
                        "  raw=f.read_text(encoding='utf-8'); "
                        "  prose=re.sub(r'```[\\s\\S]*?```','',raw); "
                        "  if slang_re.search(prose): bad_slang.append(str(f)); "
                        "  if '—' in raw: bad_em.append(str(f)); "
                        "  if 'class=\"lesson-' in raw: bad_div.append(str(f)); "
                        "assert not bad_slang, f'Chat abbreviations found: {bad_slang}'; "
                        "assert not bad_em, f'Em-dashes found: {bad_em}'; "
                        "assert not bad_div, f'HTML boxes found: {bad_div}'; "
                        "print('VOICE_SHADER_SHMUP_OK')"
                    ],
                    name="voice-shader-shmup-check",
                    expect="VOICE_SHADER_SHMUP_OK",
                ),
            ),
            C(
                "Compile posts cleanly",
                cmd(["cmd", "/c", "node scripts/compile-posts.mjs"], name="compile-posts-voice-03"),
            ),
        ],
    ),
    T(
        "T-VOICE-04",
        "Apply clean Bill conversational voice (zero chat slang) to 17 Platformer posts",
        "VOICE",
        4,
        "L",
        deps=["T-VOICE-03"],
        owns=[
            "content/posts/unity-platformer/**",
        ],
        ideas=["I-VOICE-PILOT"],
        work=(
            "Apply Bill's relaxed, friendly, conversational Vietnamese dev voice across all 17 Platformer posts with varied natural intros/outros and zero chat abbreviations ('ae', 'ko', 'dc', 'oke'). "
            "Preserve 100% of all 129 Unity screenshots, 73 code blocks, math formulas, and ZIP downloads."
        ),
        avoid="No chat abbreviations, no em-dashes (—), no forced jokes, no bloated padding.",
        criteria=[
            C(
                "Zero chat abbreviations, zero em-dashes, and all 129 Unity screenshots preserved",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "files=sorted((root/'content/posts/unity-platformer').glob('*.md')); "
                        "assert len(files)==17; "
                        "slang_re=re.compile(r'\\b(ae|ko|dc|oke)\\b', re.I); "
                        "imgs=0; bad_slang=[]; bad_em=[]; "
                        "for f in files: "
                        "  raw=f.read_text(encoding='utf-8'); "
                        "  imgs+=len(re.findall(r'!\\[[^\\]]*\\]\\(([^)]+)\\)', raw)); "
                        "  prose=re.sub(r'```[\\s\\S]*?```','',raw); "
                        "  if slang_re.search(prose): bad_slang.append(str(f)); "
                        "  if '—' in raw: bad_em.append(str(f)); "
                        "assert imgs>=125, f'Lost screenshots: {imgs}'; "
                        "assert not bad_slang, f'Chat abbreviations found: {bad_slang}'; "
                        "assert not bad_em, f'Em-dashes found: {bad_em}'; "
                        "print(f'VOICE_PLATFORMER_OK imgs={imgs}')"
                    ],
                    name="voice-platformer-check",
                    expect="VOICE_PLATFORMER_OK",
                ),
            ),
            C(
                "Compile posts cleanly",
                cmd(["cmd", "/c", "node scripts/compile-posts.mjs"], name="compile-posts-voice-04"),
            ),
        ],
    ),
    T(
        "T-VOICE-05",
        "Apply clean Bill conversational voice (zero chat slang) to 15 HLSL + 33 C# Docs",
        "VOICE",
        5,
        "L",
        deps=["T-VOICE-04"],
        owns=[
            "content/docs/hlsl/**",
            "content/docs/csharp/**",
        ],
        ideas=["I-VOICE-PILOT"],
        work=(
            "Apply Bill's warm, relaxed, natural Vietnamese dev voice across all 15 HLSL docs and 33 C# docs with complete spelled-out Vietnamese (zero 'ae', 'ko', 'dc', 'oke'). "
            "Keep technical accuracy, SRP Batcher / Unity caveats, code snippets, and zero em-dashes (—)."
        ),
        avoid="No chat abbreviations, no em-dashes (—), no anime imagePrompt frontmatter, no uniform AI stencil.",
        criteria=[
            C(
                "Zero chat abbreviations, zero em-dashes, and zero imagePrompt across all 48 Docs",
                cmd(
                    [
                        "python", "-c",
                        "import pathlib, re; root=pathlib.Path('.'); "
                        "files=sorted((root/'content/docs').rglob('*.md')); "
                        "assert len(files)==48; "
                        "slang_re=re.compile(r'\\b(ae|ko|dc|oke)\\b', re.I); "
                        "bad_slang=[]; bad_em=[]; bad_img=[]; "
                        "for f in files: "
                        "  raw=f.read_text(encoding='utf-8'); "
                        "  prose=re.sub(r'```[\\s\\S]*?```','',raw); "
                        "  if slang_re.search(prose): bad_slang.append(str(f)); "
                        "  if '—' in raw: bad_em.append(str(f)); "
                        "  if 'imagePrompt:' in raw: bad_img.append(str(f)); "
                        "assert not bad_slang, f'Chat abbreviations found: {bad_slang}'; "
                        "assert not bad_em, f'Em-dashes found: {bad_em}'; "
                        "assert not bad_img, f'imagePrompt found: {bad_img}'; "
                        "print('VOICE_DOCS_48_OK')"
                    ],
                    name="voice-docs-check",
                    expect="VOICE_DOCS_48_OK",
                ),
            ),
            C(
                "Compile docs cleanly",
                cmd(["cmd", "/c", "node scripts/compile-docs.mjs"], name="compile-docs-voice-05"),
            ),
        ],
    ),
    T(
        "T-VOICE-06",
        "Full static build & final voice-hygiene verification",
        "VOICE",
        6,
        "S",
        deps=["T-VOICE-05"],
        ideas=["I-VOICE-PILOT"],
        work="Run full npm run build (118 static pages) and verify zero chat abbreviations, zero em-dashes, zero HTML lesson boxes, and clean preview at http://localhost:3000/.",
        criteria=[
            C(
                "Full static production build succeeds cleanly (118 pages)",
                cmd(["cmd", "/c", "npm run build"], name="next-build-voice-final", expect="Generating static pages", tier="fast"),
            ),
        ],
    ),
    gate_task("VOICE", 7, "Bill reviews full personal-voice Dev Lab & Docs at http://localhost:3000 and approves merge to main"),
]
