---
title: "Shmup #1: 2D Camera Framing, Sorting Layers, and Scrolling Stars"
date: "2026-09-14"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-01-scene-2d
series: "shmup"
order: 1
excerpt: "Configure an orthographic 9:16 camera, sprite sorting layers, and smooth parallax star scrolling in Unity 6."
coverImage: "/images/posts/unity-shmup/01/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: true
---

## Render stack from top to bottom

Alright, folders are set up and your ship sprite imports cleanly. Let's actually put something on screen!

A vertical shooter stacks four sprite tiers, ordered by Unity's Sorting Layers instead of juggling Z positions:

| Tier (top to bottom) | Contents |
|---|---|
| **FX / UI** | Visual feedback and HUD |
| **Player** | Ship hull and engine flame |
| **Projectiles / Enemies** | Gameplay entities |
| **Background** | `Stars-Near` → `Stars-Far` → `BG` |

![The ship centred in a vertical frame with two star layers scrolling behind it](/images/posts/unity-shmup/01/scene_08_scrolling-stars.webp)

Lock down the static layout first (background, then ship) before writing any scrolling code so layout bugs don't disguise themselves as motion bugs. Create a new **Basic (URP)** scene and save it as `_ShootEmUp/Scenes/SEU_01_Scene.unity`.

## Frame the camera to 9 × 16 world units

In Game view, add a Fixed Resolution of **1080 × 1920**. Delete the Directional Light since sprites use `Sprite-Unlit-Default`.

Configure **Main Camera**:

| Main Camera | Value |
|---|---|
| Position / Rotation | (0, 0, −10) / (0, 0, 0) |
| Projection | Orthographic |
| Size | 8 |
| Background Type / Color | Solid Color / #0B0F2A |

![The four fields to change on an orthographic camera](/images/posts/unity-shmup/01/scene_02_camera-inspector.webp)

Orthographic **Size** is half-height, so Size 8 spans 16 vertical units. At 9:16 aspect, width is `16 × 9/16 = 9`. Centered at the origin, the visible bounds run from X `−4.5` to `4.5` and Y `−8` to `8`. Lesson 2 clamps ship movement against these bounds, and lesson 7 spawns enemies just outside them.

All coordinates are world units: a 200 px sprite at PPU 100 measures 2 units wide (just over one-fifth of the screen).

## Place the ship at Y = −5.5

Drag the ship sprite into the scene at `(0, 0, 0)` to confirm framing, then move it to `(0, −5.5, 0)` and rename it `Player`.

With the bottom edge at `Y = −8` and a ~2-unit-tall ship, placing the pivot at `−5.5` puts the tail at `−6.5`, leaving 1.5 units of clearance below for engine thrust. Adjust `−5.5` if your sprite height differs.

![Transform and Sprite Renderer on the Player object](/images/posts/unity-shmup/01/scene_07_player-inspector.webp)

## Configure Sorting Layers

Open **Project Settings → Tags and Layers → Sorting Layers** and add, in order: `Background`, `Default`, `Enemies`, `Projectiles`, `Player`, `FX`, `UI`.

![The Sorting Layer list in draw order](/images/posts/unity-shmup/01/scene_03_sorting-layers.webp)

Lower entries render later (on top). Within a layer, higher **Order in Layer** renders on top.

Watch out for a classic Unity mix-up here: do not confuse **Sorting Layer** with the GameObject **Layer** dropdown up at the top-right of the Inspector. Almost every 2D dev has burned ten minutes wondering why a sprite disappeared before realizing they edited the wrong dropdown. Sorting Layer controls 2D draw order only; Layer drives physics collision matrices and camera culling (we'll use that in lesson 5).

Assign `Player` to Sorting Layer **Player**, Order `0`.

## Attach engine fire as a child

Create an Empty child under `Player` named `EngineFire`, attach a Sprite Renderer with the flame sprite, place it near local `(0, −1.02, 0)`, and set **Order in Layer = −1**.

Order `−1` renders the flame behind the hull inside the `Player` sorting layer, and nesting it under `Player` makes it inherit ship movement automatically in lesson 2.

![The Hierarchy with EngineFire nested under Player](/images/posts/unity-shmup/01/scene_01_hierarchy.webp)

## Stack three background layers

Create an Empty named `Background` at `(0, 0, 0)` with three children:

- **BG**: Sprite Renderer covering at least 9 × 16 units, Sorting Layer `Background`, Order `0`. For a 1000 × 1000 px sprite at PPU 100, scale `(1, 1.7, 1)` gives a 10 × 17 unit backdrop with clean edge overhang. For other sizes, use `pixels ÷ PPU × scale`.
- **Stars-Far**: Sprite Renderer with **Draw Mode = Tiled**, **Size = (10, 40)**, alpha `0.45`, Sorting Layer `Background`, Order `1`. Enable **Full Rect** on the texture importer and ensure top/bottom edges tile cleanly.
- **Stars-Near**: Same setup with alpha `0.8` and Order `2`. Higher contrast helps the faster near layer read as closer.

![The Stars-Near Sprite Renderer in Tiled mode](/images/posts/unity-shmup/01/scene_06_stars-near-inspector.webp)

<details><summary>No tiling star texture? Build one from sprites</summary>

For each layer, create an Empty and scatter ~12 small Circle sprites inside X `−4.5..4.5` and Y `−5..5` at scale `0.03–0.06`. Duplicate the child group at `Y +10` and `Y −10` so the pattern repeats every 10 units (matching `wrapDistance` below). Ignore Tiled settings when using grouped sprites.

</details>

## Verify Scene view vs Game view

Scene view shows overhanging background outside the frustum; Game view crops to the 9 × 16 camera frame. That overhang is what scrolls into view next.

![Scene view showing the background extending past the frame](/images/posts/unity-shmup/01/scene_04_scene-view.webp)

![Game view showing only the region the camera crops](/images/posts/unity-shmup/01/scene_05_game-view.webp)

Confirm before scripting: no gaps around the backdrop, `EngineFire` renders behind the tail, and `Stars-Far` is dimmer than `Stars-Near`.

## Smooth looping with `Mathf.Repeat`

In `_ShootEmUp/Scripts`, create an Assembly Definition named **ShootEmUp** with Root Namespace `ShootEmUp` (skip this if you already imported the `.asmdef` from the lesson zip).

Create `Scripts/Background/ScrollingLayer.cs`:

**Assets/_ShootEmUp/Scripts/Background/ScrollingLayer.cs**

```csharp
using UnityEngine;
namespace ShootEmUp.Background
{
    public sealed class ScrollingLayer : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float speed = 1f;
        [SerializeField, Min(0.01f)] private float wrapDistance = 10f;
        private Vector3 startPosition;
        private float distance;
        private void Awake() => startPosition = transform.position;
        private void Update()
        {
            distance = Mathf.Repeat(distance + speed * Time.deltaTime, Mathf.Max(0.01f, wrapDistance));
            transform.position = startPosition + Vector3.down * distance;
        }
    }
}
```

`Mathf.Repeat` keeps the sub-frame overshoot instead of snapping `distance` back to zero. A naive `if (distance > wrapDistance) distance = 0` drops that tiny remainder on every loop, and once your eye catches that rhythmic twitch, you can't unsee it.

Attach `ScrollingLayer` to both star layers: `Stars-Far` at **Speed = 0.6**, `Stars-Near` at **Speed = 1.8**, and both at **Wrap Distance = 10**.

`wrapDistance` must match one pattern cycle (1000 px at PPU 100 = 10 units, matching the sprite fallback spacing). The 3× speed ratio between near and far layers creates the parallax depth effect.

## Test across a full wrap cycle

Let Play Mode run for at least 30 seconds. `Stars-Near` wraps every `10 ÷ 1.8 = 5.6s`, while `Stars-Far` takes `10 ÷ 0.6 = 16.67s`. It's tempting to hit Stop after five seconds and call it done, which is the exact way far-layer wrap bugs sneak past you.

Common issues:

- **Stutter at each wrap**: `wrapDistance` does not match the tile height, or the texture edges do not tile cleanly.
- **Blank band appearing**: The tiled region is too short. Increase Tiled Size or add another duplicate group.
- **No motion**: Confirm the script is attached, enabled, and Play Mode is actually running.

Once both star layers glide past without a single hiccup, save your scene. Next up, we hand over the controls and get this ship flying inside our 9 × 16 frame.

## Source for this stage

[Download the lesson 1 scripts](/downloads/shmup/lesson-01.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #2](/lab/unity-shmup-02-player-movement-en).
