---
title: "Platformer #0: Bringing Pixel Art into Unity Without Wrecking It"
date: "2026-09-20"
updated: "2026-09-28"
lang: en
translationKey: unity-platformer-00-pixel-art-setup
series: "platformer"
order: 0
excerpt: "Unity's default import blurs sprites, shifts 97% of your pixels, and in a 3D template even shrinks a 352×32 sheet down to 256×32. Let's fix imports, lock PPU to 16, put the pivot at the feet, and frame an exact 32×18 tile camera."
coverImage: "/images/posts/unity-platformer/00/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Pixel Art", "Tutorial"]
published: true
featured: false
---

Hey everyone, Bill here. Welcome to the 2D Platformer series in Unity.

Before we write our first line of code, there is one thing that trips up almost everyone starting 2D in Unity: the default texture import settings are built for photos and 3D textures, so dragging pixel art straight into your project pretty much wrecks it on sight. Sprites quietly get resized, crisp edges turn blurry, and colors bleed all over the place. In this setup lesson, we'll lock down the whole foundation: clean pixel-art imports, PPU 16 so 1 tile equals 1 unit, a foot-level pivot, and a camera locked to an exact 32 × 18 tile viewport.

## Setup

I'm using Unity 6000.3.10f1, built on the Universal 3D template because my project shares space with another game. If you're starting a fresh project just for this platformer, pick **Universal 2D** to keep things tidy; whenever the two templates behave differently, I'll call it out right in the post.

The art pack I'm using is CraftPix's Free Simple Platformer Game Kit: 16×16 tiles, characters drawn in 32×32 cells, and enemies in 48×48 cells. You can swap in any pack you like, as long as you know your base tile size, since every measurement in this series derives from that number.

First, create this folder layout inside `Assets/`:

```
_Platformer/
  Art/Sprites/
  Input/
  Prefabs/
  Scenes/
  ScriptableObjects/
  Scripts/
```

The `_` prefix just keeps it separate from the other game in my project. If you're building a standalone project, feel free to drop the `_Platformer` wrapper without breaking anything in later lessons.

## Import one file first

Hold off on dragging the whole art pack in just yet. Drop only `Player/Char1/Idle.png` (352×32 pixels, 11 idle frames) into `Art/Sprites/Player/Char1/` first so we can catch every default-import bug red-handed.

Select the file in the Project window and check the tiny info line under the preview box at the bottom of the Inspector:

![Inspector of Idle.png with default settings in a 3D project: Texture Type Default, Filter Mode Bilinear, Compression Normal Quality, bottom line reading 256x32 DXT5](/images/posts/unity-platformer/00/import-default.webp)

It reads `256x32 RGBA Compressed DXT5`. Look at that: Unity silently squished our 352-pixel file down to 256 (throwing away nearly a third of the width) without logging a single warning in the Console. All three culprits are sitting right there in the Inspector.

### Why the file shrank

Switching Compression to None while keeping Texture Type on Default still gives `256×32`. The culprit is hiding under **Advanced**:

![Advanced section expanded, showing Non-Power of 2 set to ToNearest](/images/posts/unity-platformer/00/import-default-npot.webp)

When Texture Type is `Default`, **Non-Power of 2** defaults to `ToNearest` to force 3D textures onto powers of two (64, 128, 256, 512...). Because 352 is closer to 256 than 512, Unity shrinks the width to 256 and discards pixels.

Thankfully you don't need to tweak this line by hand: switching **Texture Type** to `Sprite (2D and UI)` turns NPOT off automatically. The Universal 2D template defaults to Sprite out of the box so it dodges this one, but the next two issues hit every template.

### Why the sprite looks blurry

By default, **Filter Mode** is `Bilinear`: when scaled up, Unity interpolates and blends neighboring pixels to smooth out photographs. On pixel art, that interpolation turns crisp edges into soup right away:

![Same Idle frame zoomed in: Bilinear on the left blurs the edges, Point on the right keeps every pixel block sharp](/images/posts/unity-platformer/00/filter-bilinear-vs-point.webp)

Switch it to `Point (no filter)` so every source pixel scales up into a solid, crisp square with zero color blending.

### Why the colors are wrong

By default, **Compression** is `Normal Quality`, which compresses the sprite into DXT5 in 4×4 pixel blocks and only keeps a handful of representative colors per block. Pixel art picks every single pixel color by hand, so block compression smears it immediately:

![Same frame zoomed in: Compressed DXT5 on the left smears colors around the mouth, face, and tie; None on the right preserves the original palette](/images/posts/unity-platformer/00/compression-dxt5-vs-none.webp)

Measured directly on `Idle.png`: the source frame has 11 colors, while DXT5 compression spawns 154 colors and alters 5,201 out of 5,343 visible pixels (~97%). Set Compression to `None` to keep 100% of the original palette. Pixel art textures are tiny anyway, so skipping compression costs practically no memory.

### The right import settings

Select `Idle.png`, apply these settings, and click **Apply**:

| Setting | Value | Why |
|---|---|---|
| Texture Type | Sprite (2D and UI) | Marks it as a sprite and turns off Non-Power of 2 |
| Pixels Per Unit | 16 | 1 tile = 1 unit |
| Filter Mode | Point (no filter) | Keeps edges sharp with no color interpolation |
| Compression | None | Preserves every original color |
| Generate Mipmap (under Advanced) | off | Downscaled copies for distant 3D objects, unused in 2D |

After clicking Apply, the preview line should read `352x32 (NPOT) RGBA8`. `NPOT` simply notes that the dimensions aren't powers of two, and `RGBA8` confirms every pixel keeps a full 8 bits per color channel:

![Inspector after fixing: Sprite, PPU 16, Point, Compression None, bottom line reading 352x32 RGBA8](/images/posts/unity-platformer/00/import-fixed.webp)

Now go ahead and drag in the rest of the art pack. Because import settings belong to each file rather than folders, just multi-select all the new files, update the Inspector in one go, and click **Apply**.

## Pixels Per Unit: why 16

`Pixels Per Unit` controls how many pixels make up 1 world unit. With Unity's default PPU of 100, a 16×16 tile shrinks to `0.16 unit`: a 64-tile room becomes `10.24 units`, and a 5-tile platform sits at `0.8 unit`. By lesson 3, when we start calculating gravity and jump height, staring at messy decimals like that gets old fast.

Instead, we set PPU to match our tile size (16): 1 tile = 1 unit, a 64-tile room = 64 units, a 5-tile platform = 5 units, and a character in a 32×32 cell is exactly 2 units tall. Every coordinate is a clean integer, so you can tell how many tiles away something is at a glance. (In the shmup series I kept PPU at 100 because there's no tile grid; a platformer lives on a tile grid, so the grid dictates our unit.)

## Slicing the sheet and placing the pivot at the feet

Right now `Idle.png` is still one wide 352-pixel sprite (22 units). We need to slice it into 11 frames and place the pivot while we're at it.

### Why put the pivot at the bottom

The pivot is the exact point `transform.position` refers to (defaulting to the center of the sprite). In a platformer, placing the character on a floor, checking for ground, and aligning colliders all revolve around foot height. Here are two characters both placed at `y = 0` on top of a row of tiles:

![Two characters both at y = 0: Center pivot on the left sinks half-way into the floor, Bottom pivot on the right stands right on top of the tiles](/images/posts/unity-platformer/00/pivot-center-vs-bottom.webp)

A center pivot forces you to add a manual `y = 1` offset everywhere (and change that offset for every different sprite cell size). Put the pivot at the bottom and `transform.position.y` is literally the feet: wherever the floor is, type that exact coordinate.

Before locking in a bottom pivot, double-check that your art pack actually draws the character's feet flush with the bottom edge of the cell:

![First frames of Idle, Run, Jump, and Fall zoomed inside their 32x32 cells: feet touch the bottom edge of the frame, with empty space pushed to the top](/images/posts/unity-platformer/00/pivot-art-touches-bottom.webp)

All 11 frames of `Idle` touch the bottom edge with all padding above the head; `Run` only lifts up by at most 4 pixels on a couple of mid-stride frames, while the contact frames stay flush with the bottom. If your art pack has empty padding under the feet, use a `Custom` pivot with `Y = padding / cell height` so your character doesn't hover above the ground.

### Slicing in the Sprite Editor

Change `Idle.png`'s **Sprite Mode** to `Multiple`, click Apply, and open the **Sprite Editor**. Open **Slice**, pick Type `Grid By Cell Size`, Pixel Size `32 × 32`, Pivot `Bottom Center`, then click Slice and Apply to generate 11 sub-sprites from `Idle_0` to `Idle_10`:

![Sprite Editor after slicing: 11 cells of 32x32, Idle_0 selected with the pivot circle on the bottom edge, Pivot set to Bottom Center](/images/posts/unity-platformer/00/sprite-editor-slice.webp)

We'll slice the other multi-frame sheets (`Run`, `Double_Jump`, `Wall_Jump`, `Hit`) the exact same way in lesson 6. `Jump.png` and `Fall.png` are single 32×32 frames, so leave them as `Single` and set their Pivot to `Bottom` directly in the Inspector. (Gems and crates are drawn floating in the middle of their cells, so we'll handle those separately in lesson 9.)

## Two-layer camera rig

Create a new scene and save it at `_Platformer/Scenes/PLT_00_Setup.unity`. Create an empty GameObject named `CameraRoot` at `(16, 9, 0)`, then drag `Main Camera` inside it as a child with local Position `(0, 0, -10)`.

![Hierarchy: CameraRoot holding Main Camera, with Idle_0 below](/images/posts/unity-platformer/00/hierarchy-camera.webp)

Building a two-layer rig right from day one separates write ownership: in lesson 5 `CameraFollow` writes to `CameraRoot`'s position, and in lesson 13 screen shake writes to `Main Camera`'s `localPosition`. Two scripts writing to two separate Transforms means they can never clobber each other.

Position `(16, 9)` is the exact center of a 32 × 18 unit frame, which puts the bottom-left corner of the screen right on `(0, 0)` and keeps tile coordinates super clean. On `Main Camera`'s Camera component, expand **Environment** and set Background Type to `Solid Color` with hex `#1A1C2C`.

## Pixel Perfect Camera

A standard orthographic camera doesn't enforce integer scaling. At 3.75× zoom, some source pixels stretch into 3 screen pixels and others into 4, making pixel art shimmer and warp whenever anything moves. The `Pixel Perfect Camera` component locks scaling to clean integers and snaps sprites onto the pixel grid.

### Don't grab the legacy component by mistake

When you type `pixel perfect` in Add Component, you'll see two components with the exact same name: one from Universal RP and one from the old 2D Pixel Perfect package. It's very easy to click the wrong one:

![Two Pixel Perfect Camera components: the top URP one has Assets Pixels Per Unit, Reference Resolution, Crop Frame, and Grid Snapping; the bottom legacy one shows (Script) with a yellow warning and Upgrade button](/images/posts/unity-platformer/00/two-pixel-perfect-cameras.webp)

Pick the **Universal RP** one (no `(Script)` suffix, with `Assets Pixels Per Unit`, `Reference Resolution`, `Crop Frame`, and `Grid Snapping` fields). If you see `(Script)` along with a yellow warning and an Upgrade button, remove that one.

In a 3D template, the URP component still shows a notice asking for a 2D Renderer because the camera uses the Universal Renderer. I verified this thoroughly in Play mode: integer zoom calculation, `Crop Frame`, and `Grid Snapping` all work properly; only `Upscale Render Texture` doesn't run (and we don't use it in this series). If you started from Universal 2D, you won't see this warning at all.

### Four lines to configure

| Setting | Value | Why |
|---|---|---|
| Assets Pixels Per Unit | 16 | Must match the PPU used on import |
| Reference Resolution | X `512`, Y `288` | 32 × 18 tiles × 16 px |
| Crop Frame | Windowbox | Locks the viewport across every window size |
| Grid Snapping | Pixel Snapping | Eliminates sub-pixel jitter while the camera pans |

![Pixel Perfect Camera Inspector after setup: PPU 16, Reference Resolution 512 x 288, Crop Frame Windowbox, Grid Snapping Pixel Snapping, Current Pixel Ratio 3:1](/images/posts/unity-platformer/00/ppc-settings.webp)

`512 × 288` is the game's true internal resolution; everything on screen is just an integer multiple of this frame. **Current Pixel Ratio** reports the active zoom factor (`3:1` when the Game view is `1536 × 864`).

Enabling `Pixel Snapping` forces sprites to draw cleanly on screen pixel boundaries. Try nudging the character by 1/3 of a pixel: with snapping on, edges stay locked to the 3px grid; turn it off and edges drift by 1px, causing distracting shimmer when the camera follows the player.

### Camera Size locks automatically

Scroll back up to the Camera component and you'll see **Projection** is now grayed out:

![Camera Projection locked out with the notice Projection settings have been overriden by the Pixel Perfect Camera, Size showing 9](/images/posts/unity-platformer/00/camera-projection-locked.webp)

Pixel Perfect Camera computes `Size = 288 / 16 / 2 = 9` automatically (half of the 18-unit viewport height; at 16:9 the width is 32 units, so exactly `32 × 18 tiles`). Heads up: in Edit mode the Size box sometimes clings to an old number (like `11.25`) until you enter Play mode, so always check final numbers in Play mode.

### Crop Frame

If you leave `Crop Frame = None`, a larger window widens your world view and breaks the 32 × 18 framing. Here's a `1920 × 1080` test with two characters tucked at corners `(1, 0)` and `(31, 16)` plus three more placed outside the frame:

![Crop Frame None at 1920x1080: all five characters are visible across a 40 x 22.5 unit view](/images/posts/unity-platformer/00/crop-none-1080p.webp)

`None` opens up to `40 × 22.5` units (25% wider than intended), exposing all three off-screen characters. Switch it to `Windowbox`:

![Crop Frame Windowbox at 1920x1080: black bars on all four sides, only the two corner characters inside the 32 x 18 frame remain visible](/images/posts/unity-platformer/00/crop-windowbox-1080p.webp)

Now the viewport stays locked at `32 × 18`, with any leftover space filled by black bars on all four sides (safe for every aspect ratio, unlike `Pillarbox` or `Letterbox` which only crop one axis). There's a sneaky trap here too: in the Editor at `1536 × 864`, leaving `None` still looks like an exact `32 × 18`, right up until you build for WebGL on a `1600 × 900` canvas and it suddenly expands to `40 × 22.5`.

## Pick a Game view size divisible by 288

Pixel Perfect Camera only zooms by integers (1×, 2×, 3×). At `1920 × 1080`, `1080 / 288 = 3.75`, so it drops back down to 3× and pads the extra area with black bars.

For a crisp full-frame workspace in the Editor, open the Game view resolution dropdown, click **+**, create a Fixed Resolution named `Platformer 512x288 x3` at `1536 × 864` (exact 3× multiple of `512 × 288`), and select it:

![Game view top bar with Platformer 512x288 x3 selected](/images/posts/unity-platformer/00/gameview-size.webp)

Game view presets are stored per build target, so when we switch to WebGL in lesson 15 you'll just add this preset one more time.

## Sanity check

Drag `Idle_0` into the scene at `(1, 0, 0)`, duplicate it at `(31, 16, 0)`, and hit Play to check the result:

![Game view in Play mode: one character in the bottom-left with feet touching the bottom edge, one in the top-right with head close to the top edge](/images/posts/unity-platformer/00/verify-corners.webp)

Verify three things (the screenshot also has a center character for reference): the character at `(1, 0)` has their feet flush with the bottom edge of the screen (confirming bottom pivot and `y = 0` alignment); the character at `(31, 16)` has the top of its `2 unit` cell right against `y = 18` (the small gap is just the built-in headroom inside the 32×32 cell); and selecting `Main Camera` in Play mode shows Size `9` and Current Pixel Ratio `3:1`. Zoom in on a sprite edge: each source pixel should be a sharp 3×3 square with zero blur (Point) and zero color bleed (Compression None).

Exit Play mode and delete the two test sprites.

## Numbers we'll carry through the whole series

| Setting | Value | Result |
|---|---|---|
| Pixels Per Unit | 16 | 1 tile = 1 unit, integer coordinates |
| Character Pivot | Bottom Center | `transform.position.y` is foot height |
| Reference Resolution | 512 × 288 | Camera Size 9, 32 × 18 tile viewport |
| Crop Frame | Windowbox | Locked viewport on any window size |
| Game view | 1536 × 864 | Clean 3× integer zoom |

That wraps up our pixel art and camera foundation. In lesson 1, we'll put this exact grid to work and build a 64 × 36 tile room using a RuleTile and a Composite Collider 2D.
