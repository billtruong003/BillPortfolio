---
title: "Dissolve Shader for Unity URP, Part 3: Vertex Push Along the Rim and Portal Pull"
date: "2026-09-27"
lang: en
translationKey: shader-dissolve-vertex-urp
series: "shader"
order: 5
excerpt: "Hey everyone, Bill back with Part 3 of the dissolve series. Today we animate vertices right alongside the dissolve edge: puffing the shell outward as it burns, or stretching the entire body into a funnel pulled toward a point, plus how to squash the classic spiky-mesh bugs."
coverImage: "/images/lab/shaders/dissolve-vertex-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Dissolve"]
published: true
featured: false
---

![Left: Burrow dissolving from the feet up with the burning rim flaring outward like a skirt. Right: Burrow stretched into a funnel and sucked straight into a glowing blue orb](/images/lab/shaders/dissolve-vertex.webp)

Hey everyone, Bill here, back with Part 3 of our dissolve series! Across the first two posts we only clipped pixels. No matter how cool the shapes or glowing edges looked, the mesh itself stayed frozen stiff in place, which still feels a bit like punching holes in cardboard. To make an object truly feel like it's blistering, boiling, or getting yanked through a rift, the actual geometry needs to move right along with the dissolve edge.

In this post we're going to build two distinct vertex animations:

- **Push:** the shell puffs outward right along the burning seam, then relaxes back down once the edge passes. I got this idea from [Minions Art's Vertical Dissolve](https://www.patreon.com/posts/shader-graph-35698820).
- **Pull:** dissolved sections stretch out into ribbons and get sucked straight toward a target point, like being swallowed by a portal.

I'll be honest with you: vertex displacement on dissolve is super easy to mess up. My first test cube exploded into a hedgehog of razor-sharp spikes. So I kept those exact broken steps in this breakdown so you can see WHY each glitch happens and how to fix it step by step.

**Download the source:** [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip), still the exact same ZIP shared with [Part 1](/lab/shader-dissolve-urp-en) and [Part 2](/lab/shader-dissolve-shapes-urp-en).

Alright, ready? Let's jump into Step 1!

## Step 1: tell the vertex shader where the cut edge is

Pixels already know how close they are to vanishing from `t - threshold`: it's `0` right on the cut edge, positive on intact surface, and negative on dissolved surface. The vertex shader computes that exact same number using the exact same `DissolveTime` function from Parts 1 and 2, then displaces the vertex accordingly.

**Shaders/Dissolve/BillDissolveForwardPass.hlsl**

```hlsl
DissolveVaryings DissolveVertex(DissolveAttributes input)
{
    // ...
    float3 positionOS = DissolveDisplace(input.positionOS.xyz, input.normalOS, input.smoothNormalOS);
    VertexPositionInputs positionInputs = GetVertexPositionInputs(positionOS);
    // ...
    output.restPositionOS = input.positionOS.xyz;
    output.restNormalOS = input.normalOS;
    return output;
}
```

Those last two lines are the safeguard we planted way back in Part 1: pixels STILL sample noise using the mesh's **rest** position, NEVER the displaced position. If pixels sampled the moved position instead, pushing a vertex outward would shift it into a different noise value, moving the cut line, which would then push neighboring vertices, making the dissolve seam chase its own tail endlessly. Reading rest coordinates locks the noise pattern firmly onto the surface while the geometry inflates and settles underneath.

Don't forget to call `DissolveDisplace` in the vertex shaders of your shadow, depth, and outline passes too (just like we wired up in Part 1). Skip any pass and that pass stays stuck on the undisplaced mesh, leaving a flat shadow behind an inflated body or an outline buried inside the flared shell.

On the material, you pick the displacement mode under the **Vertex** section. I pair it with Part 2's **Direction** shape (with `DissolveShape` attached), because as we'll see in Step 4, clean vertex pushing really wants a guiding shape.

![Inspector for Dissolve_Burrow_Push material: Shape Direction, Vertex Motion Push, Vertex Band 0.2, Vertex Noise Mip 5, Push Distance 0.1](/images/lab/dissolve/dissolve-p3-inspector-push.webp)

Here's the final result we're working toward across the next few steps: a fiery band climbing from feet to chest while the shell flares outward right along the burn line.

![Burrow at Amount 0.2, 0.35, and 0.5: the burning rim climbs from his feet to his chest, flaring the mesh right along the seam](/images/lab/dissolve/dissolve-p3-push-sequence.webp)

## Step 2: naive one-sided push

Here's the first thing I tried: the closer a vertex gets to the cut line, the farther it pushes out along its normal. Let `d` be the distance to the cut edge in `t` units:

```hlsl
half d = DissolveTime(positionOS, normalOS) - DissolveThreshold();
half w = 1.0h - saturate(d / _VertexBand);
w = w * w * (3.0h - 2.0h * w);
positionOS += normalOS * _PushDistance * w;
```

`w` equals `1` right on the cut line and drops to `0` once a vertex sits deeper than `_VertexBand` inside the solid region. The middle line is a manual smoothstep curve so the bulge eases in smoothly instead of creasing sharply.

Let's throw this onto a cube subdivided 24 times per face, dissolving from the bottom up so every flaw is crystal clear:

![One-sided push: the cube's cut edge shreds into jagged triangular spikes jutting outward](/images/lab/dissolve/dissolve-p3-push-onesided.webp)

Yikes, look at those spiky shards jutting out like a porcupine! The bug lives on the dissolved side. When `d` goes negative, `saturate` clamps it to `0`, pinning `w` at `1`: every already-dissolved vertex gets shoved outward at full strength. Those vertices themselves aren't visible because their pixels get clipped, yet every triangle straddling the cut boundary has one vertex flung way out and another staying put, skewing the surviving half of the triangle into razor-sharp spikes.

## Step 3: turn the push into a smooth bump

If we want the mesh to flare right where it burns and relax afterward, the displacement needs to peak on the cut line and fall back to `0` on BOTH sides. All it takes is `abs(d)`:

```hlsl
half w = 1.0h - saturate(abs(d) / max(_VertexBand, 1e-4h));
```

Now vertices that have dissolved more than `_VertexBand` past the seam slide right back to their rest spots, so triangles straddling the seam stop getting violently yanked sideways.

![Two-sided bump with full-res noise: giant spikes are gone, yet tiny jagged tears still speckle the rim](/images/lab/dissolve/dissolve-p3-push-bump.webp)

Way better, though zoom in and you'll still see little jagged cracks. This time the math curve isn't the problem; **mesh resolution** is. On a cube with 24 subdivisions per side, adjacent vertices sit about 3 cm apart. Meanwhile our mip-0 noise has tiny high-frequency bumps way smaller than 3 cm, so two neighboring vertices can easily sample wildly different `d` values, pushing one out 12 cm while its neighbor barely budges. A mesh simply cannot represent details finer than its own vertex spacing; any frequency higher than that aliases straight into spikes.

## Step 4: sample blurred noise in the vertex shader

The fix is wonderfully simple: let the vertex shader read a pre-blurred version of the noise while the fragment shader keeps reading the crisp full-res version. Our noise texture already has mipmaps generated, and each mip level is a half-resolution blurred copy of the previous level. We just pass a `mip` parameter into our noise sampler:

**Shaders/Dissolve/BillDissolveCore.hlsl**

```hlsl
half SampleDissolveNoise(float2 uv, half mip)
{
    return SAMPLE_TEXTURE2D_LOD(_NoiseMap, sampler_NoiseMap, uv, mip).r;
}
```

`DissolveNoise` and `DissolveTime` forward that mip level down, and `DissolveDisplace` samples with `_VertexNoiseMip`:

```hlsl
half d = DissolveTime(positionOS, normalOS, _VertexNoiseMip) - DissolveThreshold();
```

Looking at three mip levels of Perlin_02 side by side makes this click immediately. Each mip shrinks the image in half using Box filtering (the default under Advanced import settings), shown scaled back up to the same size here:

![Perlin_02 at mip 0 (128 px), mip 3 (16 px), and mip 5 (4 px): stepping from crisp small details, to soft broad blobs, to just four gentle gray tiles](/images/lab/dissolve/dissolve-p3-noise-mips.webp)

You can pick the right mip with quick back-of-the-envelope math. At `_NoiseScale = 2.2`, one noise tile spans `1 / 2.2 = 0.45 m`. On a 128-pixel texture at mip 0, each texel covers 3.5 mm. Every mip level doubles that footprint: mip 3 is 2.8 cm (roughly our vertex spacing, still slightly spiky), while mip 5 hits 11 cm so every noise texel spans roughly four vertices, making the rim flare like smooth cloth. Lower-poly meshes simply bump `_VertexNoiseMip` a notch higher.

![Bump push using blurred vertex noise: the rim flares smoothly like a skirt with zero cracks while the clipped edge stays crisp](/images/lab/dissolve/dissolve-p3-push-blur.webp)

Notice the cutout edge itself stays razor-sharp because pixels still read mip `0`. The vertex bulge simply forms a soft, organic wave rolling along the cut seam instead of chasing every tiny pixel bump. Your eye never notices the mismatch because the glowing cutout edge commands all the attention.

One quick limitation worth knowing up front: with pure noise dissolve (no guiding shape from Part 2), blurring the noise averages almost the entire surface into flat mid-gray, causing the whole mesh to swell at once instead of around individual holes. Vertex pushing shines brightest when paired with a guiding shape like Direction or Sphere, where blurred noise simply adds gentle undulation to the flared rim.

## Step 5: which normal should you push along?

We ran into this exact same snag back in the [toon shader post](/lab/shader-toon-urp-en) with inverted hull outlines: on hard-edged meshes, every sharp edge splits into two or three stacked vertices carrying different face normals. Push along raw mesh normals and every sharp edge splits wide open.

![Three cubes running the same shader. Left: raw face normals tear open black gaps along the corners. Middle: smooth normals baked in UV3 flare seamlessly. Right: Unity's default 24-vertex cube has no middle vertices to bend at all](/images/lab/dissolve/dissolve-p3-mesh-compare.webp)

And the solution is identical to our toon outline: push along the smoothed normals baked into UV3.

```hlsl
half3 direction = dot(smoothNormalOS, smoothNormalOS) > 0.01h ? smoothNormalOS : normalOS;
float3 offsetWS = TransformObjectToWorldDir(direction) * (_PushDistance * w);
positionOS += TransformWorldToObjectDir(offsetWS, false);
```

Any mesh that went through our `SmoothNormalBaker` from the toon post automatically uses its smooth UV3 normal, while meshes without UV3 fall back to their regular normal. `smoothNormalOS` maps to `TEXCOORD3` in every pass's input struct.

Those last two lines transform the direction to world space, scale it by `_PushDistance * w` in real meters, then convert back to object space WITHOUT re-normalizing (`false`). If you instead added `direction * _PushDistance` directly in object space, a 2x-scaled object would puff out twice as far, and a centimeter-authored mesh would explode 100x too huge.

And watch out for the cube on the far right: Unity's default Cube primitive only has 24 vertices sitting strictly at its eight corners, with zero interior vertices across its faces to curve or bend. Whenever you use vertex push, make sure your mesh has enough topology where it bends. Characters usually have plenty of density already; for ultra-low-poly props, either subdivide them or stick to pure pixel clipping.

![Burrow dissolving from the feet up with the burning torso flaring smoothly outward](/images/lab/dissolve/dissolve-p3-burrow.webp)

Spin the live 3D GLSL sphere below and drag `_Displace` to see normal-based vertex displacement working hand in hand with the burning edge:

<div class="glsl-embed" data-demo="lab-dissolve-vertex" data-step="0"></div>

## Step 6: pulling the mesh into a target point

Pull mode reuses almost all of the exact same machinery, changing just two things. First, the curve goes back to one-sided: dissolved vertices should fly all the way into the target instead of bouncing back to rest. Second, instead of offsetting along normals, we `lerp` vertices toward a world-space point:

```hlsl
half w = 1.0h - saturate(d / max(_VertexBand, 1e-4h));
w = w * w * (3.0h - 2.0h * w);
float3 positionWS = TransformObjectToWorld(positionOS);
positionWS = lerp(positionWS, _PullTarget.xyz, w * w);
positionOS = TransformWorldToObject(positionWS);
```

Hilariously, the exact bug that ruined Step 2 (triangles straddling the cut line getting stretched sideways) becomes the exact magic we WANT here: those stretched triangles turn into sleek energy ribbons whipping straight into the target! Squaring `w` (`w * w`) holds vertices near their original positions a split second longer before launching them forward, sculpting a graceful funnel shape instead of rigid straight lines.

![Burrow at Amount 0.3, 0.5, and 0.7: the side nearest the orb begins pointing toward it, then the entire body stretches into a funnel streaming into the orb](/images/lab/dissolve/dissolve-p3-pull-sequence.webp)

To make the side closest to the portal vanish first, switch the material to Part 2's **Sphere** shape with its center placed at the portal. `DissolveShape` automatically forwards that exact sphere center into `_PullTarget`:

```csharp
block.SetFloat(RadiusId, radius);
block.SetVector(PullTargetId, center);
```

Drop your glowing orb into `sphereCenter` and you're done. Move the orb around in real time and the pulled vertex stream bends right after it.

One classic vertex-pull gotcha that pixel-only dissolve never hits: **frustum culling**. Unity only renders an object when its bounding box touches the camera frustum, and that bounding box is computed from the undisplaced mesh. Once vertices stretch all the way out to the orb, they leave the original box behind. Pan the camera slightly so only the orb remains in view and suddenly Burrow (along with the entire vortex streaming into the orb) pops completely out of existence.

![The yellow wireframe shows Burrow's original bounding box that Unity uses for culling, while the pulled vertex stream reaches far outside it toward the orb](/images/lab/dissolve/dissolve-p3-bounds.webp)

For `SkinnedMeshRenderer`, expand its `localBounds`:

```csharp
var bounds = skinned.localBounds;
bounds.Expand(4f);
skinned.localBounds = bounds;
```

For a regular `MeshRenderer`, pad `mesh.bounds` the exact same way we padded our ocean mesh bounds for tall waves in the [stylized water post](/lab/shader-stylized-water-urp-en).

## Step 7: stop the mesh from bulging before dissolve starts

One last tiny detail that's super easy to miss. Back in Part 1 we backed the starting threshold up to `-_EdgeWidth` so Amount `0` stays free of stray glowing dots. Now our vertices have their own `_VertexBand`, which is usually noticeably wider than `_EdgeWidth`. If the threshold only backs up by `_EdgeWidth`, then even at Amount `0`, vertices with `t` near `0` already sit inside `_VertexBand` and puff up awkwardly before a single pixel has been cut:

![Both shots are at Amount 0 with Vertex Band 0.5. Left: threshold only backs up by edge width, bloating Burrow's feet and arms. Right: threshold backs up by the wider band, leaving Burrow completely untouched](/images/lab/dissolve/dissolve-p3-start-compare.webp)

The fix is simply backing up by whichever band is wider:

```hlsl
half DissolveThreshold()
{
#if defined(_VERTEX_PUSH) || defined(_VERTEX_PULL)
    half start = max(_EdgeWidth, _VertexBand);
#else
    half start = _EdgeWidth;
#endif
    return lerp(-start, 1.001h, _DissolveAmount);
}
```

Because both vertex and fragment shaders call this function, the `_VERTEX_` keywords must exist in BOTH stages. That's why we declare them with `shader_feature_local` instead of `shader_feature_local_vertex`. Use the `_vertex` suffix and the fragment shader won't see the keyword, giving it a different threshold from the vertex shader and knocking the bulge out of sync with the burning rim.

## What's next

And that wraps up Part 3 with two super playful vertex deformations! Grab the ZIP below, test them on your own meshes, and tweak `Vertex Noise Mip` until the flare feels buttery smooth. In [Part 4](/lab/shader-dissolve-transition-urp-en), our grand finale, we break free from individual characters and build a scene-wide multi-shape SDF mask for level transitions, dynamic wall cutouts when characters duck behind walls, and X-ray silhouettes. Catch you in the finale!

## Files in this post

Everything is inside [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip). Files relevant to Part 3:

- **Shaders** (`Shaders/Dissolve`): [BillDissolveCore.hlsl](/downloads/shaders/files/dissolve/BillDissolveCore.hlsl) (6 KB), [BillDissolveForwardPass.hlsl](/downloads/shaders/files/dissolve/BillDissolveForwardPass.hlsl) (4 KB), [BillDissolvePasses.hlsl](/downloads/shaders/files/dissolve/BillDissolvePasses.hlsl) (5 KB)
- **Step-by-step shaders** (`Shaders/Tutorial/Dissolve`): [Dissolve_08_PushOneSided.shader](/downloads/shaders/files/dissolve/Dissolve_08_PushOneSided.shader) (7 KB), [Dissolve_11_VertexStartNaive.shader](/downloads/shaders/files/dissolve/Dissolve_11_VertexStartNaive.shader) (7 KB)
- **Scripts** (`Scripts` and `Editor`): [DissolveShape.cs](/downloads/shaders/files/dissolve/DissolveShape.cs) (5 KB), [SmoothNormalBaker.cs](/downloads/shaders/files/toon/SmoothNormalBaker.cs) (1 KB)

Quick setup to try Push mode: on `Dissolve_Demo`, set **Shape: Direction**, **Vertex Motion: Push**, **Vertex Band** `0.2`, **Push Distance** `0.1`, **Vertex Noise Mip** `5`, and attach `DissolveShape` to the object.

## References

- [Minions Art: Vertical Dissolve / Teleport](https://www.patreon.com/posts/shader-graph-35698820), inspiration for pushing vertices in a soft band around the dissolve seam.
- [Ronja: Vertex Displacement](https://www.ronja-tutorials.com/post/015-wobble-displacement/), solid fundamentals on moving vertices in shaders.
- [Unity: SkinnedMeshRenderer.localBounds](https://docs.unity3d.com/ScriptReference/SkinnedMeshRenderer-localBounds.html).

Burrow is an Asset Store asset (Monsters Ultimate Pack), used only for demonstration and not included in the ZIP.
