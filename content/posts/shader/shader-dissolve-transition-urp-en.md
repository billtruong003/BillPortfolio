---
title: "Dissolve Shader for Unity URP, Part 4: Multi-Shape Transitions, Wall Cutouts, and X-Ray"
date: "2026-09-28"
lang: en
translationKey: shader-dissolve-transition-urp
series: "shader"
order: 6
excerpt: "Hey everyone, welcome to the finale of our dissolve series. Today we build a scene-wide global mask combining spheres, boxes, and capsules with signed distance functions to power level transitions, camera wall cutouts, and glowing X-ray silhouettes."
coverImage: "/images/lab/shaders/dissolve-transition-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Dissolve", "SDF"]
published: true
featured: false
---

![A prototype level revealing and vanishing inside three staggered shapes: a sphere, a rounded box, and a capsule sweeping diagonally across the floor](/images/lab/shaders/dissolve-transition.webp)

Hey everyone, we finally made it to Part 4, the grand finale of our dissolve series! Before touching code, let me give credit to the spark behind this post: Minions Art has a super clever world-position shader trick where a script pushes a single object's position via `Shader.SetGlobalVector`, and every shader in the scene measures pixel distance to that point to swap textures inside vs. outside a radius. Suddenly grass blooms around your character's feet or snow melts around a torch, with the entire level reacting to one shared coordinate.

Across the first three parts we only dissolved **individual objects**, each Burrow owning its own Amount slider and sphere center. Today we're taking that world-position idea to build a shared mask for the **entire scene**, plus two big upgrades:

- Combine **multiple shapes** at once: spheres, rounded boxes, and capsules, as many as you want.
- Put that exact same mask to work in three real production scenarios: **level reveal transitions**, **wall cutouts** when your character walks behind obstacles, and **X-ray silhouettes** glowing through solid walls.

**Download the source:** [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip), still the same all-in-one ZIP from the first three parts.

Alright, let's get into it!

## Step 1: from per-material properties to global uniforms

Back in Part 2, the sphere center lived inside each Burrow's material (or property block). For a full-level transition that falls apart fast: a real level has hundreds of walls, floors, stairs, and crates using dozens of materials. Nobody wants to update sphere positions on hundreds of materials every frame.

Global uniforms hold one single value for the entire scene, and any shader declaring the matching variable name reads it automatically. In HLSL, globals are declared **outside** `UnityPerMaterial`:

**Shaders/Dissolve/BillTransition.hlsl**

```hlsl
#define TRANSITION_MAX_SHAPES 16

float4 _TransitionShapeA[TRANSITION_MAX_SHAPES];
float4 _TransitionShapeB[TRANSITION_MAX_SHAPES];
int    _TransitionShapeCount;
```

Because they sit outside the CBUFFER, they don't disturb SRP Batcher compatibility at all: the batcher only checks whether per-material blocks match across materials.

Each shape packs neatly into two `float4` vectors since shader arrays only hold numeric types:

| | `.xyz` | `.w` |
| --- | --- | --- |
| A | sphere center, box center, or capsule start point | shape type: `0` sphere, `1` box, `2` capsule |
| B | box half-extents, or capsule end point | radius (corner rounding for boxes) |

On the C# side, we upload the arrays using `Shader.SetGlobalVectorArray`. Huge heads-up on a nasty Unity trap here: Unity locks in the size of a global shader array on the **very first call** and will NEVER grow it later. Send a 2-element array once and even if you send 10 shapes later, the shader only ever sees the first 2. Always allocate and send the full 16-element array right from frame one, paired with a separate count integer for how many slots are currently active:

**Scripts/TransitionMask.cs**

```csharp
readonly Vector4[] shapeA = new Vector4[MaxShapes];
readonly Vector4[] shapeB = new Vector4[MaxShapes];

void LateUpdate()
{
    int count = Mathf.Min(TransitionShape.Active.Count, MaxShapes);
    for (int i = 0; i < count; i++)
        TransitionShape.Active[i].Encode(out shapeA[i], out shapeB[i]);

    Shader.SetGlobalVectorArray(ShapeAId, shapeA);
    Shader.SetGlobalVectorArray(ShapeBId, shapeB);
    Shader.SetGlobalInteger(CountId, count);
}
```

Make sure you call `SetGlobalInteger`, NOT `SetGlobalInt`! The older `SetGlobalInt` actually writes a float under the hood, which corrupts an HLSL `int` uniform into garbage. I definitely stared at a pitch-black screen for a while before remembering that gem.

The payoff is one unified mask slicing cleanly across every object in the level. Below, the floor, back wall, stairs, platform, and crates are five completely separate objects with five separate materials, all sharing one continuous cutout seam. The orange wireframes show the gizmos of our three active shapes.

![Scene view: three orange wireframe shapes (sphere, box, capsule) slicing cleanly across floor, walls, stairs, and crates simultaneously](/images/lab/dissolve/dissolve-p4-sceneview-shapes.webp)

## Step 2: signed distance functions (SDFs)

For a single sphere, checking whether a pixel sits inside is just comparing distance-to-center against radius. To combine different shape types cleanly, we need one unified language for all shapes. That's exactly what a Signed Distance Function (SDF) gives us: a function returning the distance from any point to the shape's **surface**, negative inside, positive outside, and exactly `0` on the surface itself.

```hlsl
float SdSphere(float3 p, float3 center, float radius)
{
    return length(p - center) - radius;
}

float SdBox(float3 p, float3 center, float3 halfSize, float rounding)
{
    float3 q = abs(p - center) - halfSize;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - rounding;
}

float SdCapsule(float3 p, float3 a, float3 b, float radius)
{
    float3 pa = p - a;
    float3 ba = b - a;
    float h = saturate(dot(pa, ba) / max(dot(ba, ba), 1e-6));
    return length(pa - ba * h) - radius;
}
```

- **Sphere:** distance to the center minus radius.
- **Box:** folds the point into the positive octant via `abs` thanks to symmetry, measures how far outside the box faces it sits, and subtracts `rounding` to smoothly bevel the corners.
- **Capsule:** every point within `radius` of a line segment. `h` finds the closest point along segment `a` to `b`, clamped to `0..1` so it never slides off the ends.

Reading raw math formulas can feel abstract, so I dropped a dedicated SDF debug shader (`Dissolve_10_SdfDebug`) into the ZIP too. It paints every surface by its SDF distance: red inside, blue outside, crisp contour rings every 25 cm, and a bright white band right at distance `0`.

![Four debug views. Sphere: concentric rings. Box: rings parallel to faces with rounded corners. Capsule: straight band with rounded caps. Combined: all three merged seamlessly where they meet](/images/lab/dissolve/dissolve-p4-sdf-debug.webp)

These three standard formulas come straight from [Inigo Quilez's distance functions reference](https://iquilezles.org/articles/distfunctions/). That page has dozens of other shapes (torus, cylinder, cone, hex prism) that plug right in the exact same way.

Combining multiple SDFs is ridiculously cheap: a boolean union (inside **any** shape) is literally just `min`:

```hlsl
float TransitionDistance(float3 positionWS)
{
    float d = 1e5;
    [loop]
    for (int i = 0; i < _TransitionShapeCount; i++)
    {
        float4 a = _TransitionShapeA[i];
        float4 b = _TransitionShapeB[i];
        float shape = a.w < 0.5 ? SdSphere(positionWS, a.xyz, b.w)
                    : a.w < 1.5 ? SdBox(positionWS, a.xyz, b.xyz, b.w)
                    :             SdCapsule(positionWS, a.xyz, b.xyz, b.w);
        d = min(d, shape);
    }
    return d;
}
```

`[loop]` tells the compiler to keep a true dynamic loop instead of unrolling all 16 iterations, since the active shape count varies at runtime. And because there are zero texture reads inside this loop, we never hit the mip-gradient compiler errors we talked about in the [toon shader post](/lab/shader-toon-urp-en).

## Step 3: clipping with the global mask

Once we have the combined distance, clipping works just like regular dissolve, except everything is now measured directly in meters (`_EdgeWidth` and noise displacement are both real-world meters):

```hlsl
half TransitionClip(float3 positionOS, half3 normalOS)
{
    float3 positionWS = TransformObjectToWorld(positionOS);
    half3 normalWS = TransformObjectToWorldNormal(normalOS);
    half noise = DissolveNoise(positionWS, normalWS) - 0.5h;

    float d = TransitionDistance(positionWS) + noise * _NoiseStrength;
    d = _SphereInvert > 0.5h ? -d : d;
    clip(d);
    return 1.0h - saturate(d / max(_EdgeWidth, 1e-4h));
}
```

We subtract `0.5` from noise so it oscillates evenly around zero: some spots nudge inward, others outward, keeping the average boundary aligned with the true SDF surface. `_NoiseStrength` is literally how many meters the jagged rim can wander.

![Left: Noise Strength 0 leaves razor-clean geometric circles and lines. Right: Noise Strength 0.35 adds an organic ragged burning rim](/images/lab/dissolve/dissolve-p4-noise-compare.webp)

Notice that here we sample noise in **world space**, the exact opposite of [Part 1](/lab/shader-dissolve-urp-en) where we used object space. That switch is completely intentional: walls, floors, and stairs are separate static props. When a transition rim crosses from a floor mesh onto an adjoining wall mesh, the jagged edge needs to flow seamlessly across the seam. If each prop sampled its own object space, the pattern would snap awkwardly at every corner. And since static level geometry doesn't walk around, world space has zero downsides here.

`_SphereInvert` flips the sign of the distance. Unflipped, everything **inside** the shapes gets clipped away (great for wall cutouts). Flipped, ONLY geometry **inside** the shapes stays visible (perfect for revealing a level).

![Same three shapes. Left: unflipped, punching holes out of the level. Right: flipped, keeping only the geometry inside the shapes](/images/lab/dissolve/dissolve-p4-invert-compare.webp)

Rotate the 3D torus below and slide `_Transition` in the live GLSL embed to watch the noise-edged transition mask sweep cleanly across the surface:

<div class="glsl-embed" data-demo="lab-dissolve-transition" data-step="0"></div>

## Step 4: plug it right into our dissolve shader

We don't even need a brand-new shader. Our global mask simply becomes the fourth shape option inside `Bill/Dissolve`:

```hlsl
[KeywordEnum(Noise, Direction, Sphere, Global)] _Shape ("Shape", Float) = 0
```

On any material, pick **Shape: Global** and check **Invert** if you want to keep the inside instead of cutting it out. Direction, Sphere Center, and Sphere Radius are ignored; the mask comes 100% from our global SDF shapes.

![Inspector for GlobalKeep_Light material: Shape set to Global, Invert checked, Noise Strength 0.35, Edge Width 0.08](/images/lab/dissolve/dissolve-p4-inspector-material.webp)

Inside our central clip helper:

**Shaders/Dissolve/BillDissolveCore.hlsl**

```hlsl
#include "BillTransition.hlsl"

half DissolveClip(float3 positionOS, half3 normalOS)
{
#if defined(_SHAPE_GLOBAL)
    return TransitionClip(positionOS, normalOS);
#else
    half t = DissolveTime(positionOS, normalOS) - DissolveThreshold();
    clip(t);
    return 1.0h - saturate(t / max(_EdgeWidth, 1e-4h));
#endif
}
```

Because every single pass (forward color, outline, shadows, and depth) funnels through `DissolveClip`, every bit of polish we built in Part 1 works automatically without writing another line of code: carved walls cast matching holey shadows, inner wall faces show the dark interior color, and SSAO stops darkening cut-away air. This is where keeping a clean single-function architecture from Part 1 really pays off!

## Step 5: shapes as regular GameObject components

Each mask volume in the scene is just a normal GameObject with a `TransitionShape` component. Move, scale, and tweak it right inside the Scene view like any other object, complete with wireframe Gizmos when selected.

![Inspector for the Box object: Transition Shape set to Kind Box with Radius 0.25, plus Shape Pulse driving the demo animation](/images/lab/dissolve/dissolve-p4-inspector-shape.webp)

**Scripts/TransitionShape.cs** (excerpt)

```csharp
internal void Encode(out Vector4 a, out Vector4 b)
{
    Vector3 p = transform.position;
    switch (kind)
    {
        case Kind.Box:
            a = new Vector4(p.x, p.y, p.z, 1f);
            Vector3 half = transform.lossyScale * 0.5f;
            b = new Vector4(half.x, half.y, half.z, radius);
            break;
        case Kind.Capsule:
            Vector3 end = capsuleEnd != null ? capsuleEnd.position : p;
            if (stopShortOfEnd && capsuleEnd != null)
                end -= (end - p).normalized * radius;
            a = new Vector4(p.x, p.y, p.z, 2f);
            b = new Vector4(end.x, end.y, end.z, radius);
            break;
        default:
            a = new Vector4(p.x, p.y, p.z, 0f);
            b = new Vector4(0f, 0f, 0f, radius);
            break;
    }
}
```

Boxes pull their size directly from `transform.lossyScale` so you can resize them with Unity's regular Scale tool, though they stay axis-aligned for simplicity. Supporting arbitrary box rotations would require uploading an inverse rotation matrix per box, which we didn't need for transitions.

Each component automatically registers itself into a static list on `OnEnable` and unregisters on `OnDisable`, while a single `TransitionMask` manager in the scene uploads the active list each frame. Toggling a mask shape on or off is literally just toggling its GameObject.

![Static shot of the mask: only the floor inside the sphere and box stays visible, with a glowing blue rim tracing the back wall along the box edge](/images/lab/dissolve/dissolve-p4-shapes.webp)

The animated banner at the top adds `ShapePulse` to grow each shape from `0` to full size on staggered phases. The level uses materials with `_SphereInvert` enabled (keep inside) resting above a dark base floor using plain `Bill/Toon`. Stage intros, unlocking a new room, or casting a reality-warping spell all use this exact same rig with different shape animations.

And you don't even have to call `clip`: feed that exact same transition mask into a `lerp` and you can morph smoothly between two completely different materials (like stone turning into gleaming gold with a glowing border wave). Slide `_Transition` in the 3D GLSL embed below to try it out:

<div class="glsl-embed" data-demo="lab-dissolve-transition" data-step="1"></div>

## Step 6: camera wall cutouts (see-through walls)

Anyone who has built a top-down or isometric game knows this classic headache: your player steps behind a tall wall and disappears completely from sight.

![Burrow standing behind a dark wall, completely hidden from view](/images/lab/dissolve/dissolve-p4-hidden.webp)

With our new SDF toolkit, solving this takes about ten seconds: stretch a single capsule straight from the camera to the character's chest. Every frame the capsule tracks both ends, automatically punching a clean glowing window through any wall standing between camera and player. You only assign `Shape: Global` materials to potential occluders (walls, pillars); the floor stays on normal `Bill/Toon`, so even when the capsule grazes the ground, the floor stays 100% solid.

Just attach `TransitionShape` straight onto your Main Camera, set Kind to Capsule, and point `Capsule End` at a child Transform sitting on your character's chest:

![Inspector for Main Camera: Transition Shape set to Kind Capsule, Radius 0.75, Capsule End set to Chest, Stop Short Of End checked](/images/lab/dissolve/dissolve-p4-inspector-capsule.webp)

![The foreground wall cleanly opens a burning circular window around Burrow while the orange wall behind him stays untouched](/images/lab/dissolve/dissolve-p4-seethrough.webp)

Watch out for one sneaky geometry quirk on that capsule endpoint. Even though the line segment stops right at the character's chest, the capsule's rounded end cap bulges another 0.75 m BEYOND the chest. If your character stands with their back against a rear wall, that rounded cap pokes right through them and takes a chunk out of the wall BEHIND them too:

![Left: capsule ending at the chest bites a dark chunk out of the orange wall behind Burrow. Right: pulling the endpoint back by one radius leaves the rear wall untouched](/images/lab/dissolve/dissolve-p4-capsule-compare.webp)

A wall behind your character can never block the camera, so there's zero reason to cut into it. Pulling the capsule's end point back toward the camera by exactly `radius` solves it cleanly (that's the `stopShortOfEnd` check in `TransitionShape.cs` above): now the outer skin of the rounded cap kisses the character's chest without ever poking past their back.

![Burrow walking back and forth behind the wall as the glowing cutout tracks smoothly with him](/images/lab/shaders/dissolve-seethrough.webp)

[Daniel Ilett's Wall Cutout tutorial](https://danielilett.com/2021-03-19-tut5-15-wall-cutout/) tackles this problem from a different angle using a **screen-space** circle centered on the player. Because a screen-space circle slices everything inside its 2D radius (including rear walls), that approach raycasts from camera to player to flag only blocking walls. Our world-space capsule naturally handles that filtering for free because it only exists physically between camera and character. The tradeoff is that a world-space hole stays a fixed meter radius (so walls closer to the camera appear to have slightly bigger cutouts), though in top-down games where walls sit at roughly similar camera distances, it looks completely consistent.

## Step 7: X-ray silhouettes through walls

Sometimes carving a literal hole out of a wall feels too destructive, because players still need to read the solid wall as a gameplay blocker. That's where X-ray shines: leave the wall completely untouched and paint a glowing silhouette of the character ONLY where they're occluded behind geometry.

![The wall stays completely solid while Burrow's glowing blue silhouette shines cleanly through it](/images/lab/dissolve/dissolve-p4-xray.webp)

The core trick is flipping the depth test. Normally a pixel only draws when it's **closer** to the camera than what's already there (`ZTest LEqual`). Flip it to `ZTest Greater` and a pixel ONLY draws when something closer is **blocking** it, which is literally every pixel hidden behind a wall.

We assign our X-ray material as a second material slot right after the character's main material so Unity renders the mesh twice. My first version only had one `ZTest Greater` pass, and look what happened:

![Left: without stencil, Burrow's own overlapping parts (tuft of hair, hands, feet) paint blue X-ray right over his visible body. Right: with stencil masking, visible parts stay clean and only wall-occluded areas glow blue](/images/lab/dissolve/dissolve-p4-xray-compare.webp)

`ZTest Greater` can't tell whether the blocker is a brick wall or the character's own limbs. Whenever Burrow's hair tuft or hands sit in front of his head, the head pixels behind them count as "occluded" and light up with blue X-ray right in plain sight.

The stencil buffer (a companion byte-per-pixel mask alongside the depth buffer) fixes this cleanly in two passes:

**Shaders/Dissolve/BillXRay.shader**

```hlsl
Pass
{
    Name "XRayMark"
    Tags { "LightMode" = "SRPDefaultUnlit" }
    ZWrite Off
    ZTest LEqual
    ColorMask 0
    Stencil { Ref [_StencilRef] Comp Always Pass Replace }
    // fragment returns 0, purely marking the stencil buffer
}

Pass
{
    Name "XRay"
    Tags { "LightMode" = "UniversalForward" }
    ZWrite Off
    ZTest Greater
    Blend One One
    Stencil { Ref [_StencilRef] Comp NotEqual }
    // fragment: Fresnel-weighted X-ray color, brightest along the rim
}
```

Pass 1 draws the character with normal depth testing (`ZTest LEqual`) and `ColorMask 0` (no color output), simply stamping `_StencilRef` into the stencil buffer wherever the character is **currently visible**. Pass 2 draws the `ZTest Greater` X-ray silhouette, skipping any pixel already stamped with `_StencilRef`. Now when Burrow's hair blocks his own head, that pixel already got stamped as "visible character" in Pass 1, so Pass 2 politely ignores it.

Pass ordering relies on LightMode tags: on the same object, URP renders `SRPDefaultUnlit` before `UniversalForward`. We put the X-ray material in queue `Transparent-50`, right after all opaques and after `AlphaTest` dissolve walls, guaranteeing wall depth is already in place before X-ray runs.

For the actual silhouette color, a classic Fresnel term keeps the outline bright and the center subtle:

```hlsl
half rim = pow(1.0h - saturate(dot(normalize(input.normalWS), viewDirWS)), _XRayRimPower);
return half4(_XRayColor.rgb * (_XRayFill + rim), 1.0h);
```

Through a solid wall, a crisp glowing contour reads far more clearly than a flat solid blob. `Blend One One` adds the glow cleanly on top without erasing the wall's texture detail underneath.

## Performance notes

Every pixel on a `Shape: Global` material loops through the active SDF list. Up to 16 SDF checks is only a couple hundred ALU ops, which modern GPUs chew through effortlessly, yet since the pass still executes `clip`, don't slap `Shape: Global` onto every single mesh in your level blindly. Keep it on actual camera blockers or transition props (walls, pillars, roofs), and whenever zero shapes are active (`_TransitionShapeCount == 0`), the loop exits immediately on iteration zero.

And that's a wrap on all four parts of our URP dissolve series! We went from one humble `clip` line all the way through seam-free triplanar noise, HDR burning rims, directional and spherical masks, smooth vertex pushing and portal pulling, right up to global multi-shape SDF level transitions, wall cutouts, and stencil-masked X-ray. Grab the ZIP below, mess around with everything, and try plugging in a few extra shapes from Inigo Quilez's SDF page. Thanks so much for sticking through all four posts, and I'll catch you in the next shader breakdown!

## Files in this post

Everything is inside [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip). Materials `Global_Dark` (cut inside) and `GlobalKeep_Light` (keep inside) use the bundled prototype textures; drop `XRay_Burrow` into the second material slot on any character.

- **Shaders** (`Shaders/Dissolve`): [BillTransition.hlsl](/downloads/shaders/files/dissolve/BillTransition.hlsl) (3 KB), [BillDissolveCore.hlsl](/downloads/shaders/files/dissolve/BillDissolveCore.hlsl) (6 KB), [BillDissolve.shader](/downloads/shaders/files/dissolve/BillDissolve.shader) (6 KB), [BillXRay.shader](/downloads/shaders/files/dissolve/BillXRay.shader) (3 KB)
- **Step-by-step shaders** (`Shaders/Tutorial/Dissolve`): [Dissolve_09_XRayNoStencil.shader](/downloads/shaders/files/dissolve/Dissolve_09_XRayNoStencil.shader) (3 KB), [Dissolve_10_SdfDebug.shader](/downloads/shaders/files/dissolve/Dissolve_10_SdfDebug.shader) (3 KB)
- **Scripts** (`Scripts`): [TransitionShape.cs](/downloads/shaders/files/dissolve/TransitionShape.cs) (2 KB), [TransitionMask.cs](/downloads/shaders/files/dissolve/TransitionMask.cs) (1 KB), [ShapePulse.cs](/downloads/shaders/files/dissolve/ShapePulse.cs) (1 KB), [PathPingPong.cs](/downloads/shaders/files/dissolve/PathPingPong.cs) (1 KB)

## References

- [Minions Art: World Position Shader](https://minionsart.github.io/tutorials/), pushing world coordinates via global uniforms to drive scene-wide shader masks.
- [Inigo Quilez: distance functions](https://iquilezles.org/articles/distfunctions/), exact SDF formulas for spheres, boxes, capsules, and dozens more.
- [Daniel Ilett: Wall Cutout in Shader Graph and URP](https://danielilett.com/2021-03-19-tut5-15-wall-cutout/), screen-space wall cutout combined with camera raycasting.
- [Unity: ShaderLab Stencil](https://docs.unity3d.com/Manual/SL-Stencil.html).

Burrow is an Asset Store asset (Monsters Ultimate Pack), used only for demonstration and not included in the ZIP.
