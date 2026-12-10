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

Hey everyone, Bill here. Welcome to the Unity 6 shoot 'em up series!

If you've built a Unity project before, you know how this usually goes: everything looks spotless on day one, and by lesson four your `Assets` folder has quietly turned into a junk drawer. We're not writing a single line of gameplay code today. Instead, we'll set up the toolchain, folder structure, sprite import defaults, and Git checkpoints up front, including an empty `_Common` folder that will hold our reusable object pool in lesson 4.

Each lesson focuses on one system at a time (camera framing, movement, projectile lifetime, collisions, waves, scoring) and ends with something you can actually test in Play Mode. The whole series follows one simple rule: **make it work first, optimize second.** In lesson 3, we'll even fire bullets with `Instantiate` and `Destroy` on purpose so lesson 4 gives you a real allocation problem to fix.

> **Before you start**
>
> You'll want C# basics under your belt: variables, conditionals, loops, methods, and classes. If any of those feel rusty, check out the [C# series](/docs/csharp) first. We'll introduce events and coroutines right when we need them.
>
> Screenshots come from the reference project, so a few Inspectors reflect earlier builds. Whenever a screenshot and a config table disagree, trust the table.
>
> Every lesson from #1 onward includes a script-only `.zip` download (no prebuilt scenes or prefabs). Controls target keyboard and gamepad; the 9:16 frame is for that classic vertical arcade feel, not touch controls.

## Toolchain

The reference project uses **Unity 6000.3.10f1**, **URP 17.3.0**, and **Input System 1.18.0**. Other Unity 6 builds work fine even if a few menu positions shift.

In Unity Hub, add **Web Build Support** if you plan to export to WebGL in lesson 11, then create a **Universal 3D** project named `ShmupLab`. Unlit sprites and an orthographic camera work identically in a 3D URP template, and the default renderer matches the custom shader in lesson 10.

Open **Window → Package Manager** and install the **2D** feature set and **Input System** if they aren't there yet. Accept the Editor restart when Unity asks to switch the input backend, then double-check that **Project Settings → Player → Active Input Handling** is set to **Input System**. Don't skip that check: forgetting `Active Input Handling` is easily the top cause of mystery input errors once we hit lesson 2. No third-party packages are required.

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

Always move assets inside the Project window rather than File Explorer so Unity moves each `.meta` file with its asset. Scenes and prefabs resolve references through the GUID stored inside `.meta`. Dragging files around in File Explorer is a classic way to break half your references into `Missing` in one click.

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

Do a quick four-point check before moving on: zero Console errors, your ship sprite renders in a scene, Input System is active, and `_ShootEmUp/Scripts` is ready to go. Once those check out, you're all set. Take a quick breather if you want, and I'll see you in lesson 1 where we frame the camera, sort our layers, and get a starfield scrolling behind the ship.

## Source for this stage

Lesson 0 has no scripts. Starting in lesson 1, each post includes a `.zip` containing scripts and assembly definitions (no scenes or prefabs).

Next: [Shmup #1](/lab/unity-shmup-01-scene-2d-en).
