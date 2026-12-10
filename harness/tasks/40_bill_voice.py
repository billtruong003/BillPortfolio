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
    gate_task("VOICE", 3, "Bill approves calibrated pilot voice before rolling out across all Lab & Docs"),
]
