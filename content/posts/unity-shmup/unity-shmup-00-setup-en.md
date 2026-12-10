---
title: "Shmup #0: Project Setup in Unity 6"
date: "2026-09-13"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-00-setup
series: "shmup"
order: 0
excerpt: "Set up Unity 6, sprite import rules, folder structure, and Git checkpoints before writing any code."
coverImage: "/images/posts/unity-shmup/00/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Build the shelves before building the game

Most Unity projects stay tidy until lesson four and then turn into a pile of unorganised assets. No code goes into this lesson. We set up the toolchain, folder layout, sprite import defaults, and Git checkpoints up front, including a `_Common` folder that stays empty until lesson 4 introduces a reusable object pool.

Each lesson tackles one system at a time (camera framing, movement, projectile lifetime, collisions, waves, scoring) and leaves a verifiable behavior in Play Mode. The series follows one rule: **make it work first, optimize second.** Lesson 3 intentionally fires bullets with `Instantiate` and `Destroy` so lesson 4 has a real allocation bottleneck to replace.

> **Before you start**
>
> You need C# fundamentals: variables, conditionals, loops, methods, and classes. If those are unfamiliar, read the [C# series](/docs/csharp) first. Events and coroutines are introduced when needed.
>
> Screenshots come from the reference project, so some Inspectors reflect earlier builds. When a screenshot disagrees with a configuration table, follow the table.
>
> Every lesson from #1 onward ships a script-only `.zip` package (no prebuilt scenes or prefabs). Controls target keyboard and gamepad; the 9:16 aspect ratio does not add touch input.

## Toolchain

The reference project uses **Unity 6000.3.10f1**, **URP 17.3.0**, and **Input System 1.18.0**. Other Unity 6 builds work fine even if a few menu positions shift.

In Unity Hub, add **Web Build Support** if you plan to export to WebGL in lesson 11, then create a **Universal 3D** project named `ShmupLab`. Unlit sprites and an orthographic camera work identically in a 3D URP template, and the default renderer matches the custom shader in lesson 10.

Open **Window → Package Manager** and install the **2D** feature set and **Input System** if missing. Accept the Editor restart when prompted to switch the input backend, then confirm **Project Settings → Player → Active Input Handling** is set to **Input System**. No third-party packages are required.

## Prepare artwork by role

Use your own sprites or grab the [Kenney Space Shooter Extension](https://kenney.nl/assets/space-shooter-extension). Filenames in that pack differ from the screenshots, so pick sprites by role:

| Role | What you need | Name to remember |
|---|---|---|
| Player | Ship pointing up | Player |
| Projectile | Small shape, tall on Y | Laser |
| Enemies | Two distinguishable shapes | InsectBasic, InsectFast |
| Asteroids | Small, medium, large | Asteroid |
| Pickups | Three icons | Life, Shield, Rapid |
| Background | Base colour and a tiling star pattern | Background, Stars |

Exact pixel dimensions do not matter because layout scales from pixels, PPU, and world units. If you lack a tiling star texture, lesson 1 includes a sprite-based fallback.

## Folder layout

Create these folders in the **Project window**:

```text
Assets/
  _ShootEmUp/
    Art/Sprites/
    Art/Shaders/
    Audio/
    Input/
    Prefabs/
    Scenes/
    ScriptableObjects/
    Scripts/
  _Common/Scripts/
  ThirdParty/
```

`_ShootEmUp` holds game-specific assets, `ThirdParty` holds external packs, and `_Common` holds reusable utilities starting with lesson 4's object pool.

Always move assets inside the Project window rather than File Explorer so Unity moves each `.meta` file alongside its asset. Scenes and prefabs resolve references by the GUID inside `.meta`; losing it turns working references into `Missing`.

![The _ShootEmUp and _Common folders in the Project window](/images/posts/unity-shmup/00/setup_02_project-tree.webp)

## Import and verify one sprite

Select the ship sprite in the Project window, set **Texture Type = Sprite (2D and UI)**, **Sprite Mode = Single**, **Pixels Per Unit = 100**, and click **Apply**.

![Texture Importer: three rows to change before Apply](/images/posts/unity-shmup/00/setup_01_texture-importer.webp)

Use `Single` for standalone images and `Multiple` (with Sprite Editor slicing) for spritesheets.

PPU maps pixels to world units: a 200 px wide sprite at PPU 100 with scale 1 measures exactly 2 world units. Because lesson 1's camera spans 9 units horizontally, that ship occupies roughly two-ninths of the screen width.

For background textures using Tiled draw mode, also set **Mesh Type = Full Rect**. You can disable mipmaps since the camera stays at a fixed distance.

Drag the ship into a scene to verify it renders. If it is invisible, check Sprite Mode, slice regions, and camera position. Delete the test object once confirmed.

## Git checkpoints

Duplicating a scene does not freeze a lesson because old scenes still reference scripts and prefabs you modify later. Use Git snapshots instead.

Initialize the repository at the project root (next to `Assets`, `Packages`, and `ProjectSettings`) and ignore generated directories:

```gitignore
/Library/
/Temp/
/Obj/
/Logs/
/UserSettings/
/Builds/
*.csproj
*.sln
*.slnx
```

Commit every `.meta` file plus `Packages` and `ProjectSettings`. In **Project Settings → Editor**, set **Asset Serialization = Force Text** for readable scene and prefab diffs.

After each lesson, exit Play Mode, save, commit, and tag `lesson-XX`.

## Ready for lesson 1

Verify four items before moving on: zero Console errors, the ship sprite renders in a scene, Input System is active, and `_ShootEmUp/Scripts` is in place. Lesson 1 adds the assembly definition, camera framing, sorting layers, and parallax star scrolling.

## Source for this stage

Lesson 0 has no scripts. Starting in lesson 1, each post includes a `.zip` containing scripts and assembly definitions (no scenes or prefabs).

Next: [Shmup #1](/lab/unity-shmup-01-scene-2d-en).
