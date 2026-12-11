---
title: "Shmup #11: Building and Publishing to WebGL"
date: "2026-09-24"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-11-build-webgl
series: "shmup"
order: 11
excerpt: "Configure Unity 6 WebGL builds, test locally over HTTP, set compression headers, and benchmark load performance."
coverImage: "/images/posts/unity-shmup/11/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Five release gates

We made it to the finish line! Our game looks, sounds, and plays great inside Unity, so let's get it out of the Editor and running in a real browser via WebGL.

Shipping a WebGL build comes down to five sequential checks: Editor verification, WebGL build configuration, local HTTP testing, static hosting with correct headers, and performance measurement. Publish `SEU_10_Juice` directly without duplicating it into another scene.

## Gate 1: clean Editor run

Complete one full run in the Editor from 0 score through Game Over and Restart. Confirm controls, pickups, audio, and zero Console errors before touching build settings. Debugging gameplay bugs inside a WebGL build wastes time separating Unity issues from browser and server behavior.

Document keyboard and gamepad controls beside your published link; the 9:16 frame does not implement touch input.

## WebGL build artifacts

Unity compiles code and assets into static HTTP files: `.wasm` (WebAssembly binary), `.data` (packed assets), plus the framework and loader scripts:

```text
ShootEmUp/
  index.html
  TemplateData/
  Build/
    ShootEmUp.loader.js
    ShootEmUp.framework.js
    ShootEmUp.wasm
    ShootEmUp.data
```

Never rename generated files without updating `index.html`; the loader resolves exact filenames.

## Gate 2: configure for correctness first

Ensure **Web Build Support** is installed in Unity Hub. Open **File → Build Profiles**, select **Web**, and click **Switch Platform**. In **Scene List**, include **only `SEU_10_Juice`** so earlier lesson scenes do not bloat the `.data` bundle or hijack index 0.

| Setting | First build | Reason |
|---|---|---|
| Product Name | `ShootEmUp` | Build output prefix |
| Default Canvas | `540 × 960` | 9:16 aspect ratio |
| Compression Format | `Disabled` | Isolate build issues from server headers |
| Data Caching | `On` | Cache `.data` in browser storage |
| Managed Stripping | Default | Verify runtime behavior before optimizing |
| Exceptions | Explicitly Thrown / Full | Readable stack traces during verification |
| Development Build | `On` for debug, `Off` for release/profiling | Keep debug and benchmark runs separate |

![Player Settings for the Web platform](/images/posts/unity-shmup/11/build_01_player-settings-webgl.webp)

Turn compression off on your very first smoke build so you never have to guess whether a browser error came from a broken build or missing `Content-Encoding` headers; turn on gzip or Brotli right after the uncompressed build runs cleanly. Output to `Builds/WebGL/ShootEmUp` (outside `Assets/`).

Note that **Run In Background** cannot override browser tab throttling; do not assume fixed simulation timing when the tab loses focus.

## Gate 3: test over local HTTP

Serve the build directory over HTTP from the project root:

```bash
npx serve Builds/WebGL/ShootEmUp
```

Don't double-click `index.html` directly via `file://`; modern browsers block WebAssembly fetches on local files every single time.

In DevTools (**Network** and **Console**), confirm the loader, framework, `.wasm`, and `.data` files return HTTP `200` with matching MIME types and expected sizes (watch out for misconfigured servers returning `200` with an HTML fallback page).

Click the canvas once before testing input or audio; if the game starts silent, don't panic, browsers mute Web Audio until a user gesture per [Unity's WebGL audio documentation](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-audio.html). Test both cold load and reload, edge clamping, pickups, Game Over, and Restart.

## Gate 4: hosting and compression headers

Deploy the entire output folder over HTTPS with its relative paths intact, and test `index.html` directly before embedding. When enabling gzip or Brotli for release builds, configure matching response headers:

| File format | `Content-Encoding` | `Content-Type` |
|---|---|---|
| Uncompressed `.wasm` | None | `application/wasm` |
| `.wasm.gz` | `gzip` | `application/wasm` |
| `.wasm.br` | `br` | `application/wasm` |

If your static host cannot set custom headers, enable **Decompression Fallback** (ships JS decompression at the cost of slower startup). See [Unity's Web deployment guide](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-deploying.html) for host-specific rules, and configure CORS if the build is hosted on a different origin than the embedding page.

## Gate 5: benchmark before optimizing

| Metric | How to measure |
|---|---|
| Output size | Total bytes on disk |
| Transfer size | DevTools Network tab (cold cache, Transfer Size column) |
| Time to playable | URL open to responsive input |
| Regression check | Full run after each setting change |

Change one variable per test (stripping level, compression format, or texture compression) and record browser, device, network, and cache state. Higher managed stripping shrinks `.wasm` size but requires re-testing reflection and startup paths.

<details><summary>Case study: embedding into this site's Arcade</summary>

This site registers WebGL builds in `public/webgl-games/registry.json` (Build folder URL, `buildName`, compression format, and aspect ratio), which `UnityPlayer` uses to build loader/framework/wasm/data URLs. When hosting on a CDN or R2, upload first, verify each direct file URL returns HTTP 200, then update the registry.

</details>

## Final release checklist

Open the live URL in a fresh browser window and verify: zero 404/MIME errors, audio starts on first click, 9:16 framing holds, Restart produces no duplicate events, and controls (keyboard + gamepad) are stated next to the embed.

And that's a wrap on the full 12-part chain: setup → scene → movement → shooting → pooling → collisions → ScriptableObjects → waves → HUD/session → pickups → SFX/VFX/shake → WebGL. Thanks for building along with me! If you want to push the project further on your own, enemy projectiles, homing drones, or a pause menu are great next extensions. Have fun shipping your own twists!

## Source for this stage

[Download the lesson 11 scripts](/downloads/shmup/lesson-11.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.
