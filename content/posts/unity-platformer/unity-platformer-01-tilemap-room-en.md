---
title: "Platformer #1: Painting an Entire Room With One Tile"
date: "2026-09-28"
lang: en
translationKey: unity-platformer-01-tilemap-room
series: "platformer"
order: 1
excerpt: "Build a 15-rule RuleTile so Unity automatically picks corners and edges, then paint a 64×36 tile room using a single tile. Merge 528 individual box colliders into one seamless outline so the player never snags."
coverImage: "/images/posts/unity-platformer/01/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Tilemap", "RuleTile", "Tutorial"]
published: true
featured: false
---

In lesson 0 we locked down a crisp 32 × 18 tile viewport. Now in lesson 1, we'll build our first room at 64 × 36 tiles (double the screen in both directions so lesson 5's camera has room to move), complete with floor, walls, ceiling, three platforms, steps, a wall-jump shaft, and a seamless collider.

![Full 64 x 36 tile room layout showing platforms, steps, and wall-jump shaft](/images/posts/unity-platformer/01/room-layout.webp)

The yellow rectangle in the bottom-left corner shows what lesson 0's camera sees.

## The 9-tile terrain structure

If you just grab one grass tile for the top row and one dirt tile for everything underneath, every platform end gets sliced off like a brick and the bottom has no border. Zoom into `Tileset.png` and number every cell left-to-right, top-to-bottom to see the terrain block the artist already drew for us:

![First three rows of the tileset numbered, with the 3x3 block on the top left outlined in red](/images/posts/unity-platformer/01/tileset-numbered.webp)

That red 3 × 3 block holds all 9 positions of a complete ground mass:

```
 0   1   2     top-left corner    top edge      top-right corner
16  17  18     left edge          center        right edge
32  33  34     bottom-left corner bottom edge   bottom-right corner
```

Every left edge, rounded grass corner, and underside border has its own tile. Compare the left end of platform 1 painted by hand with 2 tiles versus using all 9 tiles:

![Left end of platform 1: painting with 2 tiles cuts it flat, while RuleTile wraps a dark outline around the edge with a rounded grass corner](/images/posts/unity-platformer/01/edge-two-tiles-vs-ruletile.webp)

The bottom version has a dark outline all the way around, a finished underside edge, and a rounded grass top-left corner; the difference is night and day. This room uses 528 tiles, so painting them by hand means fixing every surrounding tile whenever you nudge a platform by one cell. Unity's **RuleTile** picks the right sprite automatically based on neighboring tiles.

## Slicing the tileset

`Tileset.png` is 256 × 176 pixels (16 × 11 cells). Apply the same import settings from lesson 0 (`Sprite (2D and UI)`, Sprite Mode `Multiple`, PPU `16`, `Point (no filter)`, `Compression None`), click Apply, then open **Sprite Editor > Slice**:

- Type: `Grid By Cell Size`
- Pixel Size: `16` × `16`
- Pivot: `Center`
- **Keep Empty Rects**: enabled

Click Slice, then Apply:

![Sprite Editor of Tileset.png after slicing on a 16x16 grid, with Tileset_0 selected](/images/posts/unity-platformer/01/tileset-sliced.webp)

**Keep Empty Rects** is super easy to miss here. This tileset has plenty of blank cells: if you leave that box unchecked, Unity only numbers non-empty cells and every index shifts off the grid. Turn it on and `Tileset_17` always stays right at row 2, column 2, giving you all 176 sprites cleanly numbered `Tileset_0` through `Tileset_175`. Keep Pivot on `Center` because Tilemap aligns each sprite's center to the center of its 1 × 1 unit grid cell.

## Building a 15-rule RuleTile

A RuleTile checks its neighbors every time a cell is painted or erased, then uses the sprite from the first matching rule. Inside `Assets/_Platformer/Art/Tiles`, create **Create > 2D > Tiles > Rule Tile** and name it `RT_Grass` (if that menu item is missing, install **2D Tilemap Extras** from the Package Manager).

On `RT_Grass`, set **Default Sprite** to `Tileset_17` (the center fill tile used when nothing matches) and **Default Collider** to `Grid` (a clean 1×1 square matching the cell, much tidier than sprite-shape colliders since every ground tile is a solid 16×16 block).

Add 15 entries to **Tiling Rules**. For each rule, assign the output sprite, set `Collider = Grid`, and paint the 3 × 3 neighbor matrix (green arrow means same tile present, red X means empty, blank means don't care):

![Inspector of RT_Grass: Default Sprite Tileset_17, Default Collider Grid, 15 Tiling Rules, first four rules with neighbor grids and output sprites](/images/posts/unity-platformer/01/ruletile-inspector.webp)

Here are all 15 rules for `RT_Grass`:

![Chart of all 15 rules: 9 rules for thick blocks, 6 rules for single-tile rows and columns, each with its neighbor grid and sprite](/images/posts/unity-platformer/01/ruletile-15-rules.webp)

The first 9 rules handle ground masses at least 2 tiles thick in both directions. If you stopped there, a 1-tile-tall platform would be empty both above and below, fail every rule, and fall back to Default Sprite `Tileset_17` (losing all its grass). The next 6 rules cover single rows (left cap, middle, right cap) and single columns (top cap, middle, bottom cap) so you won't have to come back and patch missing tiles when designing your own levels later.

All four diagonal slots stay blank because this art pack doesn't include inner-corner tiles (where a vertical wall meets a floor), which leaves inside corners looking slightly notched:

![Inner corner where the left wall meets the floor: the wall border stops abruptly and grass starts right against the wall](/images/posts/unity-platformer/01/notch-inner-corner.webp)

That's just a limit of the tileset; smooth inner corners require dedicated inner-corner art plus diagonal checks. Unity scans the rule list top to bottom and picks the first match. Since all 15 rules check all four cardinal directions, none of them overlap (if you later add custom rules with blank cardinal slots, put the more specific ones higher up).

## Tilemap and Tile Palette

Create **GameObject > 2D Object > Tilemap > Rectangular**, rename the child object to `Tilemap_Ground`, and keep `Grid` at `(0, 0, 0)` with Cell Size `(1, 1, 0)`.

Open **Window > 2D > Tile Palette**, create a new palette named `PAL_Grass` (Grid `Rectangular`, Cell Size `Automatic`), save it in `Art/Tiles/Palettes`, and drag `RT_Grass` into the palette:

![Tile Palette window: Active Tilemap set to Tilemap_Ground, palette PAL_Grass containing RT_Grass](/images/posts/unity-platformer/01/tile-palette.webp)

The palette preview shows the default sprite `Tileset_17`. Make sure Active Tilemap is set to `Tilemap_Ground`, pick `RT_Grass`, and use the **Box Fill** tool (the dashed rectangle icon) to drag out rectangular blocks quickly in the Scene view.

## Painting the 64 × 36 room

Count cells on the 1-unit Scene grid (origin at bottom-left) and fill them using this table:

| Section | X cells | Y cells | Purpose |
|---|---|---|---|
| Floor | 0 to 63 | 0 to 1 | Floor surface sits at y = 2 |
| Left wall | 0 to 1 | 2 to 33 | Left boundary; lesson 5 camera stops here |
| Right wall | 62 to 63 | 2 to 33 | Right boundary |
| Ceiling | 0 to 63 | 34 to 35 | Top boundary |
| Platform 1 | 8 to 16 | 5 to 6 | Top surface is 5 tiles above floor; lesson 3's normal jump must reach it |
| Platform 2 | 20 to 28 | 10 to 11 | Another 5 tiles above platform 1: one normal jump from platform 1 |
| Platform 3 | 34 to 42 | 15 to 16 | Another 5 tiles above platform 2, forming a big staircase |
| Steps | 30 to 33 and 32 to 33 | 2 and 3 | Two steps, 1 tile and 2 tiles high |
| Two pillars | 48 to 49 and 54 to 55 | 2 to 22 | 4-tile-wide shaft in between for lesson 4's wall jump |

Every dimension ties directly to gameplay: platform 1 sits exactly 5 tiles high so we can eyeball lesson 3's jump math, and the 4-tile shaft gives a ~1-unit-wide character clean clearance to bounce back and forth between walls.

All 528 tiles use nothing but `RT_Grass`. Grab the Eraser tool and knock out one tile in the middle of platform 1's top edge: the two neighbors instantly flip into corners and the tile underneath grows grass. Hit Ctrl+Z to put it back.

## Merging colliders with Composite Collider 2D

Add a **Tilemap Collider 2D** to `Tilemap_Ground`. It reads the `Grid` collider from `RT_Grass` and spawns 528 separate square colliders:

![Collider gizmos before merging: every single tile has its own square outline](/images/posts/unity-platformer/01/gizmo-no-composite.webp)

528 separate boxes cause a classic Unity platformer bug: tiny floating-point inaccuracies along the seam between two flat tiles make the next tile's edge poke up slightly, enough for a running character to snag, stutter, or randomly hop on flat ground.

We merge all of them into one continuous outline in three quick steps:
1. Add **Composite Collider 2D** to `Tilemap_Ground` (Unity adds a **Rigidbody 2D** automatically).
2. Switch Rigidbody 2D's **Body Type** from `Dynamic` to `Static` (skip this and the entire room plummets off the screen the second you hit Play).
3. On Tilemap Collider 2D, change **Composite Operation** from `None` to `Merge` to hand all shapes over to the Composite collider.

![Inspector of Tilemap_Ground: Rigidbody 2D Static, Tilemap Collider 2D with Composite Operation Merge, and Composite Collider 2D](/images/posts/unity-platformer/01/tilemap-ground-inspector.webp)

After merging, the gizmo becomes one smooth outline with zero seams across the floor:

![Collider gizmos after merging: one continuous outline wrapping the floor, walls, and platforms](/images/posts/unity-platformer/01/gizmo-composite.webp)

That diagonal line inside the bottom-left corner is Unity decomposing a concave polygon into convex pieces for physics queries; it lives inside the solid ground, so nothing can ever snag on it.

Finally, create a User Layer named `Ground` and assign it to `Tilemap_Ground` so lesson 2's ground check can filter for it.

## Sanity check

Expand the **Info** section at the bottom of Composite Collider 2D:

![Composite Collider 2D Info section showing Shape Count 14](/images/posts/unity-platformer/01/composite-info.webp)

`Shape Count` here should read `14` (the separate islands plus convex decomposition pieces), while Tilemap Collider 2D's count should be `0` (confirming every tile shape transferred to the Composite). If Tilemap Collider 2D still says `528`, `Composite Operation` is still on `None`.

Run a quick drop test: drag `Tileset_92` (a blue square block) to `(12.5, 14, 0)`, add **Rigidbody 2D** and **Box Collider 2D** (it auto-fits to 1 × 1), and press Play:

![Blue square block resting on top of platform 1's grass](/images/posts/unity-platformer/01/drop-test.webp)

This screenshot uses a light background so the tile borders stand out (against `#1A1C2C`, the dark outlines of both the tile and the block blend into the background and can look slightly gapped even while touching).

Select the block during Play mode and check Position Y: it settles around `7.515`. The bottom of the block sits at `7.0` (top of platform 1) plus a `0.015` buffer because Physics 2D keeps a tiny minimum separation between colliders (`Default Contact Offset = 0.01` under Project Settings > Physics 2D) so they don't interpenetrate. `0.015` units is less than a quarter of a pixel, completely invisible to the eye.

Exit Play mode and delete the test block. Our room is solid and ready to go; in lesson 2, we'll drop the player in with a Dynamic `Rigidbody2D` and build horizontal running with measured acceleration, braking, and skid distance.
