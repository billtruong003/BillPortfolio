---
title: "Platformer #14: Infinite Scrolling Background, Built With a Shader Then Dropped"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-14-background
series: "platformer"
order: 14
excerpt: "An infinitely tiling, auto-drifting parallax background. Attempt one used a world-space UV shader before getting dropped for reimplementing three things the sprite pipeline already handles; the final version uses a Tiled SpriteRenderer snapped back by whole tiles, plus a 'blur' bug that was actually crushed contrast."
coverImage: "/images/posts/unity-platformer/14/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Parallax", "Shader", "Pixel Art", "Tutorial"]
published: true
featured: false
---

Let's keep rolling! Today we're giving our rooms a proper backdrop so they stop feeling like floating boxes in an empty void. The art pack includes 6 seamless `64 × 64` pixel patterns in `Backgrounds`. The brief is simple: fill the entire viewport no matter how huge the room gets, drift gently even when the player stands still, and scroll slower than the foreground (parallax) as the camera moves.

![The room with a blue-gray diagonal-stripe tiled background behind it](/images/posts/unity-platformer/14/cover.webp)

Instead of stretching a giant quad and scrolling `material.mainTextureOffset` tied to room size, I got excited and wrote a custom shader first, then ended up scrapping it completely for a tiled sprite. I'm sharing both attempts so you can see why the simpler approach wins hands down.

## Attempt one: world-space UV shader

The idea: keep a quad pinned to the camera, but compute UVs from world coordinates `worldXY = camPos + s` (where `s` is the pixel offset from screen center). To move the pattern with the camera at factor `p` (`0` = pinned to camera, `1` = pinned to world) plus constant `scroll`:

```hlsl
float2 offset = _Scroll.xy * _Time.y - _WorldSpaceCameraPos.xy * (1.0 - _Parallax);
float2 uv = (i.worldXY + offset) * _Tiling.xy;
```

Plugging in `worldXY = camPos + s` gives `uv = (s + camPos·p + scroll·t) · tiling`. When the camera moves by `d`, the pattern shifts on screen by `d·p`. Moving the camera `+4` units (`192` screen pixels):

| Layer | Screen shift | Measured parallax | Configured value |
|---|---|---|---|
| World | `-192 px` | `1.000` | |
| Far layer | `-48 px` | `0.250` | `0.25` |
| Near layer | `-106 px` | `0.552` | `0.55` |

The shader math worked like a charm, yet in return I had to manually patch three things Unity's standard sprite pipeline already solves for free (including a nasty surprise that only blows up on WebGL):

| Issue hit on the shader version | Impact and workaround |
|---|---|
| `_MainTex_TexelSize` inside `UnityPerMaterial` evaluates to `0` on WebGL (while looking fine in the Editor) | `1 / 0` produces `NaN`, turning the entire backdrop into a flat color; requires a manual `_Texels` property |
| Rounding UVs to texel centers is redundant | Point filtering already snaps UVs; what actually needs snapping is the world-unit offset to match the sprite pixel grid |
| `_Scroll * _Time.y` grows unbounded over time | Long play sessions lose float precision and stutter; you have to wrap the period manually in the shader |

## Attempt two: Tiled SpriteRenderer snapped back by whole tiles

The replacement drops custom shaders completely: use a single `SpriteRenderer` with Draw Mode `Tiled` following the camera so it always covers the viewport, accumulate `Drift` every frame, and subtract 1 whole tile (`4` units) whenever it completes a cycle. Subtracting an exact tile is visually invisible and keeps `Drift` bounded forever.

### Importing the pattern

Select `Backgrounds/1.png`: keep `Sprite Mode = Single`, `Pixels Per Unit = 16` (1 pattern tile = `4 × 4` units), `Filter Mode = Point`, `Compression = None`, and change two mandatory settings for tiled backgrounds: `Mesh Type = Full Rect` (so `Tiled` repeats a clean rectangle instead of `Tight` trimming) and `Wrap Mode = Repeat`.

![Import Settings for Backgrounds/1.png: Sprite Single, Pixels Per Unit 16, Mesh Type Full Rect, Generate Mipmap off, Wrap Mode Repeat, Filter Mode Point, 64x64 RGBA8](/images/posts/unity-platformer/14/bg-import.webp)

### ParallaxLayer

Create `Assets/_Common/Scripts/FX/ParallaxLayer.cs` (placed in `_Common` because it has zero platformer-specific logic):

```csharp
using UnityEngine;

namespace BillLab.Common.FX
{
    [ExecuteAlways]
    [RequireComponent(typeof(SpriteRenderer))]
    [DefaultExecutionOrder(200)]   // after any camera follow script, so it reads this frame's camera
    public sealed class ParallaxLayer : MonoBehaviour
    {
        [SerializeField] private Camera targetCamera;

        [Header("Drift")]
        [Tooltip("Direction of the constant scroll. Normalised, so only the angle matters.")]
        [SerializeField] private Vector2 direction = Vector2.right;
        [Tooltip("World units per second along that direction.")]
        [SerializeField] private float speed = 0.5f;

        [Header("Depth")]
        [Tooltip("0 = pinned to the camera, 1 = pinned to the world. Lower looks further away.")]
        [SerializeField, Range(0f, 1f)] private float parallax = 0.5f;

        [Header("Coverage")]
        [Tooltip("Extra tiles drawn past the edge of the view, so the wrap never shows.")]
        [SerializeField, Min(1)] private int paddingTiles = 2;

        public Vector2 Drift { get; private set; }
        public Vector2 TileSize => tile;
        public float ResetSeconds => speed <= 0f ? 0f : tile.x / speed;

        private SpriteRenderer sr;
        private Vector2 tile;

        private void OnEnable()
        {
            sr = GetComponent<SpriteRenderer>();
            if (targetCamera == null) targetCamera = Camera.main;
            Rebuild();
        }

        private void OnValidate()
        {
            sr = GetComponent<SpriteRenderer>();
            if (sr != null && sr.sprite != null) Rebuild();
        }

        private void Rebuild()
        {
            if (sr == null || sr.sprite == null || targetCamera == null) return;

            // one repeat of the pattern = the sprite at its native size
            tile = sr.sprite.bounds.size;
            if (tile.x <= 0f || tile.y <= 0f) return;

            sr.drawMode = SpriteDrawMode.Tiled;
            sr.tileMode = SpriteTileMode.Continuous;

            // cover the view plus a margin, rounded UP to whole tiles so the wrap is hidden
            var halfH = targetCamera.orthographicSize;
            var halfW = halfH * targetCamera.aspect;
            sr.size = new Vector2(
                Mathf.Ceil((halfW * 2f) / tile.x + paddingTiles * 2) * tile.x,
                Mathf.Ceil((halfH * 2f) / tile.y + paddingTiles * 2) * tile.y);
        }

        private void LateUpdate()
        {
            if (sr == null || targetCamera == null || tile.x <= 0f) return;

            if (Application.isPlaying)
            {
                Drift += direction.normalized * (speed * Time.deltaTime);
                // The reset. One whole tile looks identical to none, so subtracting tiles is
                // invisible, and it stops Drift growing for as long as the game is open.
                Drift = new Vector2(Wrap(Drift.x, tile.x), Wrap(Drift.y, tile.y));
            }

            Vector2 camPos = targetCamera.transform.position;

            // where the layer wants to be, then pulled back to the camera by whole tiles
            Vector2 want = camPos * (1f - parallax) + Drift;
            Vector2 rel = want - camPos;
            rel.x -= tile.x * Mathf.Round(rel.x / tile.x);
            rel.y -= tile.y * Mathf.Round(rel.y / tile.y);

            transform.position = new Vector3(camPos.x + rel.x, camPos.y + rel.y, transform.position.z);
        }

        private static float Wrap(float v, float period) => v - period * Mathf.Floor(v / period);
    }
}
```

`Rebuild` reads one tile's size from `sr.sprite.bounds.size` (`4 × 4` units), enables `SpriteDrawMode.Tiled`, and expands the sprite rect to `48 × 36` (the `32 × 18` viewport plus 2 padding tiles on every side, rounded up to whole tiles so the snap-back edge never enters view).

`[DefaultExecutionOrder(200)]` ensures `LateUpdate` runs after lesson 5's `CameraFollow` (`100`). Without it, the background reads the previous frame's camera position and lags by one frame whenever the camera starts or stops. The formula `want = camPos * (1 - parallax) + Drift` pins `parallax = 0` to the camera, locks `parallax = 1` to the tilemap, and slides everything in between by `parallax`; subtracting whole multiples of `tile` from `rel` keeps the quad centered right behind the camera. `[ExecuteAlways]` lets you preview it tracking the camera right inside the Scene view.

### Setting up the background in the scene

Create a root `Background` GameObject (`z = 10` to keep the Scene view tidy). In **Tags and Layers**, add a `Background` Sorting Layer and drag it to the very top (above `Default`) so it draws behind everything else. Attach `Sprite Renderer` (sprite `1`, Sorting `Background`, Color `(0.42, 0.47, 0.64)`) and `Parallax Layer` (Target Camera `Main Camera`, Direction `(1, 0)`, Speed `0.6`, Parallax `0.35`, Padding Tiles `2`). The `48 × 36` size and `Tiled` Draw Mode populate automatically; at `0.6` units/s, it wraps once every `6.67` seconds.

![Inspector of Background: Sprite Renderer with sprite 1, Draw Mode Tiled 48 x 36, Tile Mode Continuous, Sorting Layer Background; Parallax Layer with Main Camera, Direction 1 0, Speed 0.6, Parallax 0.35, Padding Tiles 2](/images/posts/unity-platformer/14/parallax-inspector.webp)

### Shader vs. tiled sprite

| Aspect | Shader version | Sprite version |
|---|---|---|
| Pixel grid alignment | Hand-rolled snapping, easy to place in the wrong space | `Pixel Perfect Camera` handles it identically to every other sprite |
| Texture size | Manual `_Texels` property because `_MainTex_TexelSize` breaks on WebGL | Sprite knows its own size via `bounds.size` |
| Preventing float drift | Wrap `_Time` inside the shader | One-line `Wrap` on `Drift` |

Staying on the regular sprite rendering path means the background automatically shares point filtering and pixel snapping with the tilemap and player, so there's really no reason to maintain an extra shader file.

## "Blurry" turned out to be crushed contrast

Here is a fun debugging story: when I handed the first version to a playtester, they immediately said the background looked blurry, even though every import setting was textbook perfect (`Point`, mipmaps off, no compression, RGBA32). Inspecting the source palette of both patterns gave away the culprit:

| File | Color count | RGB values and delta |
|---|---|---|
| `1.png` | 2 | `(188, 203, 213)` and `(170, 186, 206)`, delta ~18 |
| `5.png` | 2 | `(187, 184, 208)` and `(181, 169, 201)`, delta ~6 |

In the first pass I multiplied the tint by `0.24` to darken the backdrop, squeezing the two colors down to a ~4-unit difference per channel (barely perceptible), and then stacked `5.png` on top at `0.35` alpha drifting the opposite way:

![Left: two stacked background layers tinted at 0.24 blending into a muddy dark-gray slab where the pattern almost disappears. Right: a single layer tinted at 0.42 with crisp diagonal stripes](/images/posts/unity-platformer/14/tint-two-vs-one.webp)

A quick way to distinguish filtering/mipmap blur from crushed contrast is counting unique colors inside a `200 × 100` pixel crop of the Game view: Bilinear filtering generates dozens of intermediate shades, whereas my two-layer setup had only 4 exact colors separated by ~3 units. Dropping the second layer and lifting the tint to `0.42` gave 2 crisp colors with an 8-unit delta and razor-sharp pixel edges. With low-contrast pixel art, one clean layer beats two muddy stacked layers every time; if you want a second layer, start with higher-contrast artwork.

![8x zoom on a diagonal background stripe edge: clean pixel staircase with exactly 2 colors](/images/posts/unity-platformer/14/pixel-zoom.webp)

## Verification

| Check | Measurement method | Result |
|---|---|---|
| Drift speed | Read `Drift` over `5.02s` (shorter than the `6.67s` wrap period) | Grew `0 -> 3.024`, exact `0.600` units/s |
| Parallax | Disable drift, shift camera `+4` units | Layer shifted `-1.400` units relative to camera, matching `4 × 0.35` |
| Sharpness | Count unique colors in a `200 × 100` px Game view crop | Exactly `2` colors, zero intermediate shades |

Notice that the speed measurement window has to stay shorter than the `6.67s` wrap cycle: measure over `8s` and `Drift` wraps around and loses `4` units, making the reading falsely look like `0.1` units/s. Try tweaking `Direction` to `(1, 0.5)` in Play mode to watch it drift diagonally, or set `Parallax = 0` to lock it right to the screen.

That gives us a crisp, infinite backdrop! In lesson 15 we'll tie three levels together with `LevelCatalog`, save progress, build the character select screen, assemble a pixel-perfect HUD, and ship to WebGL.
