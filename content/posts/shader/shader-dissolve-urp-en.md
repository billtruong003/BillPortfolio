---
title: "Dissolve Shader for Unity URP, Part 1: Noise, Burning Edges, and the Shadow That Won't Vanish"
date: "2026-09-27"
lang: en
translationKey: shader-dissolve-urp
series: "shader"
order: 3
excerpt: "Hey everyone, Bill here. Kicking off our Unity 6 URP dissolve series: seam-free triplanar noise, remapping noise so the slider responds evenly, HDR burning edges, dark inner shells, and shadows that dissolve right along with the mesh."
coverImage: "/images/lab/shaders/dissolve-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Dissolve"]
published: true
featured: true
---

![Burrow burning away and reappearing with glowing orange edges and a floor shadow that punches holes to match](/images/lab/shaders/dissolve.webp)

Hey everyone, Bill here. Today we're kicking off a brand new series that folks ask about all the time: building a rock-solid dissolve effect in Unity 6 URP. You've seen dissolve everywhere in games: enemies burning to ash on death, characters teleporting out of a room, or treasure chests fading away once looted. Because the core trick is literally a single `clip` call, dissolve is often the very first custom shader people write. Yet because it's so easy to start, most online snippets stop right at the basics and leave behind a whole pile of ugly bugs: obvious UV seams slicing across characters, dead zones on the first third of the slider, paper-thin hollow holes showing straight through to the background, and the funniest one of all, an enemy that has completely vanished while its shadow is still standing proudly on the floor.

In this post we're going to squash every single one of those issues on Burrow the mole. This is Part 1 of a four-part dissolve series:

1. **Part 1 (this post):** building the foundation. Noise, burning edges, inner shell, and synced shadows.
2. **Part 2:** directional and shaped dissolves. Top-to-bottom teleport, radial burn from a hit point, and shrinking inward.
3. **Part 3:** vertex motion tied to the dissolve edge. Inflating the burning rim and pulling the whole mesh into a portal point.
4. **Part 4:** multi-shape global transitions for level reveals, wall cutouts when characters hide behind obstacles, and X-ray silhouettes.

**My setup:** Unity 6 (6000.3), URP 17.3. Drop a Volume with **Bloom** (Threshold around `1`) into your scene so the HDR burning edges glow properly.

**Base lighting:** for surface shading we're reusing `ToonLighting` from our [toon shader post](/lab/shader-toon-urp-en). That lets us stay 100% focused on the dissolve mechanics here.

**Download the source:** [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip). Full file breakdown is at the [bottom of the post](#files-and-textures-in-this-post).

Alright, let's build the foundation!

## The mental model: every point gets its own vanish time

Before typing any HLSL, here's the cleanest way to picture dissolve: every point on the surface gets a number `t` between `0` and `1`, basically its scheduled "vanish time". Our `_DissolveAmount` slider also travels from `0` to `1`. Any point whose `t` is smaller than the current slider value gets clipped away.

Believe it or not, all four posts in this series revolve around one single question: where does `t` come from? Pull `t` from noise and the object flakes away in spots. Pull it from height and it dissolves from feet to head. Pull it from distance to a hit point and fire spreads outward from the impact. Meanwhile, every bit of clipping, burning edges, inner walls, and shadow syncing stays untouched and reusable.

## Prep work: keep everything inside one CBUFFER

Because our dissolve shader reuses our toon lighting function, it needs all the toon properties plus our new dissolve properties. Everything must live inside **one** `UnityPerMaterial` block shared across every pass. Split it into two blocks, or let one pass declare a slightly different layout, and the SRP Batcher rejects the shader so every object becomes its own separate draw call.

**Shaders/Dissolve/BillDissolveInput.hlsl** (dissolve section, right below the toon properties)

```hlsl
TEXTURE2D(_NoiseMap);       SAMPLER(sampler_NoiseMap);

CBUFFER_START(UnityPerMaterial)
    // ... toon properties in the same order as BillToonInput.hlsl ...
    half   _DissolveAmount;
    half   _NoiseScale;
    half   _NoiseStrength;
    half4  _NoiseRemap;
    half   _EdgeWidth;
    half4  _EdgeColor;
    half4  _InsideColor;
    // ... properties for Part 2 and Part 3 ...
CBUFFER_END
```

We go ahead and declare the properties for Part 2 and Part 3 up front even though we won't touch them yet. Adding fields to a `CBUFFER` piecemeal across parts would cause existing materials to shift layout or need cleanup later.

## Step 1: UV-based noise

Here's the first thing everyone tries: sample a noise texture using the mesh's regular UVs, then clip pixels below the slider.

```hlsl
half noise = SAMPLE_TEXTURE2D(_NoiseMap, sampler_NoiseMap, input.uv * _NoiseScale).r;
clip(noise - _DissolveAmount);
```

`clip(x)` discards the pixel whenever `x` is negative, so the GPU draws nothing there. I'm using **Perlin_02** from the [SBS Noise Texture Pack](https://screamingbrainstudios.itch.io/noise-texture-pack), imported as Single Channel just like the noise tiles in the water post.

![Import settings for Perlin_02: Texture Type Single Channel, Channel Red, Wrap Mode Repeat, Generate Mipmap enabled with Box filtering. Preview shows R8 UNorm format](/images/lab/dissolve/dissolve-p1-noise-import.webp)

Single Channel stores just one channel, one byte per pixel (R8), and Unity reads the raw linear values without applying sRGB gamma conversion, so there isn't even an sRGB checkbox to worry about. Leave Texture Type on Default and sRGB stays enabled by default, warping your noise curve and throwing off every threshold downstream.

![Step 1: Burrow's belly slices into horizontal stripes and both hands get chopped cleanly along UV seams](/images/lab/dissolve/dissolve-01-uvnoise.webp)

On a plain sphere this looks okay. Put it on a real game character and it falls apart immediately. Burrow's UVs are unwrapped into separate islands for painting: one island for the torso, separate islands for the arms and face, each at slightly different scales and orientations. Sampling noise in UV space stretches the pattern across islands, carving weird horizontal bands across his belly and snapping abruptly along straight UV seam lines.

The root cause is simple: UVs are **texture** coordinates, not **3D shape** coordinates. For organic dissolves, noise needs to live in the object's 3D space.

## Step 2: object-space triplanar noise

We have three coordinate spaces to choose from:

- **World space:** the noise pattern stays locked to the world. As a character walks, the holes slide across their body like dappled sunlight through leaves. Great for environment-driven effects, wrong for character dissolve.
- **Object space:** the pattern sticks to the object and moves and rotates with it. Exactly what we want.
- One catch: object space uses the mesh's authored units. A model exported from 3ds Max might be in centimeters while another is in meters, meaning the exact same `_NoiseScale` makes wildly different hole sizes across assets.

So we take object space and multiply by the object's transform scale to normalize everything into meters:

```hlsl
float3 DissolveSpace(float3 positionOS)
{
    float3 scale = float3(length(UNITY_MATRIX_M._m00_m10_m20),
                          length(UNITY_MATRIX_M._m01_m11_m21),
                          length(UNITY_MATRIX_M._m02_m12_m22));
    return positionOS * scale;
}
```

The lengths of the first three columns of the model matrix give the object's scale along X, Y, and Z. Multiplying them in guarantees one unit in `DissolveSpace` is always one real-world meter, so `_NoiseScale` cleanly means "noise tiles per meter".

Now our noise texture is 2D while our position is 3D. Triplanar mapping bridges that gap by projecting the texture from all three axes (X, Y, and Z) and blending them based on which way the surface faces: upward faces use the top-down projection, sideways faces use the side projections.

```hlsl
half SampleDissolveNoise(float2 uv)
{
    return SAMPLE_TEXTURE2D_LOD(_NoiseMap, sampler_NoiseMap, uv, 0).r;
}

half TriplanarNoiseRaw(float3 positionMeters, half3 normalOS)
{
    float3 p = positionMeters * _NoiseScale;
    half3 weights = pow(abs(normalOS), 4.0h);
    weights /= max(weights.x + weights.y + weights.z, 1e-4h);
    return SampleDissolveNoise(p.zy) * weights.x
         + SampleDissolveNoise(p.xz) * weights.y
         + SampleDissolveNoise(p.xy) * weights.z;
}
```

Raising the normal weights to the 4th power tightens the blend zone between projections. Without that exponent, 45-degree slopes mix all three projections equally and wash the noise out into flat gray.

Using `SAMPLE_TEXTURE2D_LOD` with an explicit mip level is deliberate. In Part 3 we'll sample this exact same noise inside the vertex shader to push vertices around, and vertex shaders don't have screen-space derivatives for automatic mip selection. Pixels sample mip `0` for crisp cutouts. In the download package, this function also has an overload taking a `mip` parameter; Part 3 explains why vertices intentionally read a blurrier mip. At 128x128, sampling mip `0` is dirt cheap anyway.

Notice that the position and normal passed here are the mesh's **rest** values before the vertex shader moves anything. In our vertex shader we copy them into dedicated fields:

```hlsl
output.restPositionOS = input.positionOS.xyz;
output.restNormalOS = input.normalOS;
```

We aren't moving vertices yet in Part 1, so it makes no visual difference today, but come Part 3 this is what prevents the noise pattern from swimming across the displaced mesh.

![Step 2: natural rounded holes spread evenly across the body with zero stripes or seams](/images/lab/dissolve/dissolve-02-triplanar.webp)

Rotate the live 3D GLSL sphere below to inspect the noise field driving the surface cutoff:

<div class="glsl-embed" data-demo="lab-dissolve-urp" data-step="0"></div>

## Step 3: remap the noise range

Drag the slider from `0` to `1` right now and something feels immediately off: from `0` to around `0.35` nothing happens at all, then between `0.35` and `0.65` Burrow vanishes completely, and from `0.65` to `1.0` the slider does nothing again.

![Top row: unremapped noise, barely touched at Amount 0.3 and nearly gone at Amount 0.7. Bottom row: remapped noise, opening holes at Amount 0.3 and still partially intact at Amount 0.7](/images/lab/dissolve/dissolve-remap-compare.webp)

The culprit is right inside the noise texture itself. I measured Perlin_02 and found that 98% of its pixels sit between `0.29` and `0.71`, with practically no pure black or pure white pixels. Triplanar blending squeezes that range even tighter because averaging three samples pulls values toward the middle. On Burrow, the actual noise only spans roughly `0.36` to `0.64`.

Almost every Perlin noise texture behaves like this, so before shipping any noise tile, measure its real min and max range. Once you know the range, stretch it back across the full `0` to `1` span:

```hlsl
half noise = /* three triplanar samples as above */;
return saturate((noise - _NoiseRemap.x) / max(_NoiseRemap.y - _NoiseRemap.x, 1e-4h));
```

`_NoiseRemap` is a Vector property on the material, set to `(0.36, 0.64)` here.

![Inspector for Dissolve_Burrow material, Dissolve section: Amount 0.45, Noise Perlin_02, Noise Tiles per Meter 1.6, Noise Range 0.36 and 0.64, Edge Width 0.1, HDR orange Edge Color](/images/lab/dissolve/dissolve-p1-inspector-material.webp)

If you swap in a different noise texture, remember to re-measure its range. You can inspect it right inside Unity by outputting the raw noise to screen, or just run a tiny Python script over the PNG like I do when I'm feeling lazy.

## Step 4: glowing burning edges

Right now the holes look like someone took scissors to paper. To make it feel like burning embers, pixels right on the verge of vanishing need to glow.

Those pixels are the ones whose `t` is just barely above the slider. Look at the difference `t - amount`: it equals `0` right on the cut line and grows as you move deeper into solid surface. Any pixel where that difference is smaller than `_EdgeWidth` belongs to the glowing rim:

```hlsl
half t = DissolveNoise(DissolveSpace(input.restPositionOS), input.restNormalOS) - _DissolveAmount;
clip(t);
half edge = 1.0h - saturate(t / _EdgeWidth);
half3 color = DissolveShade(input, albedo) + _EdgeColor.rgb * edge;
```

`edge` hits `1` right on the cut line and fades cleanly to `0` at distance `_EdgeWidth`. We **add** the edge color after lighting because embers emit their own light instead of reflecting sunlight. Multiplying the burn edge by lighting would make it go dark in shadows, looking like orange paint instead of fire.

`_EdgeColor` is an HDR color set to `(3.2, 1.0, 0.2)`, pushing red well above `1`. Bloom only blooms pixels brighter than its Threshold, so regular colors capped at `1` will never glow. Adding `[HDR]` in front of the property in `Properties` unlocks the HDR color picker in the Inspector.

Our Bloom lives in a scene Volume. Setting Threshold to `1` means only values brighter than pure white bloom, keeping the walls, floor, and Burrow's fur crisp while only the burning rim flares up.

![Inspector for PostProcess object: Global Volume with Bloom Threshold 1, Intensity 0.6, Scatter 0.6](/images/lab/dissolve/dissolve-p1-bloom.webp)

That code works great in the middle of the dissolve, until you drag Amount all the way back to `0` and spot a weird bug:

![Left: at Amount 0 Burrow still has glowing yellow spots. Right: threshold fixed, completely clean at Amount 0](/images/lab/dissolve/dissolve-threshold-compare.webp)

Because remapping stretched our noise all the way down to `0` at a few spots, even when Amount is `0`, `t - amount` is still less than `_EdgeWidth` in those pockets. So Burrow sprouts glowing yellow spots before the dissolve has even started! Logically, Amount `0` should always mean 100% untouched.

The fix is super clean: start the threshold at `-_EdgeWidth` instead of `0`, and finish at `1.001` instead of `1`:

```hlsl
half DissolveThreshold()
{
    return lerp(-_EdgeWidth, 1.001h, _DissolveAmount);
}

half DissolveClip(float3 positionOS, half3 normalOS)
{
    half t = DissolveTime(positionOS, normalOS) - DissolveThreshold();
    clip(t);
    return 1.0h - saturate(t / max(_EdgeWidth, 1e-4h));
}
```

At Amount `0`, the threshold sits at `-_EdgeWidth`, so even a point with `t = 0` is one full edge-width away from glowing. At Amount `1`, the threshold nudges past `1`, ensuring even pixels with `t = 1` get clipped cleanly with zero stray specs left behind. For now `DissolveTime` just calls `DissolveNoise`; Part 2 will plug shapes right into it.

From here on out, every pass calls `DissolveClip`. No pass ever rewrites the cutoff math on its own.

![Step 4: bright glowing orange rims framing every dissolved hole](/images/lab/dissolve/dissolve-04-edge.webp)

Drag `_Cutoff` and `_BurnWidth` in the live 3D GLSL demo below to test the exact clipping and glowing edge math from our HLSL snippet:

<div class="glsl-embed" data-demo="lab-dissolve-urp" data-step="1"></div>

## Step 5: render the inner shell

Zoom into one of the holes on Burrow's face and you'll notice you can see straight through to the wall behind him, making him feel like a hollow paper cutout.

![Left: looking straight through the hole to the background wall. Right: dark inner surface visible with burning edges wrapping the inside rim too](/images/lab/dissolve/dissolve-inside-compare.webp)

Game character meshes are hollow shells. Normally you never see the inside, so the GPU skips back-facing triangles (`Cull Back`) for free performance. Once we punch holes in the shell, those back-facing triangles on the far side of the body are what we SHOULD see through the hole, except culling threw them away.

Fixing this takes two steps. First, set `Cull Off` in the pass so the GPU draws both sides. Second, detect front vs. back faces inside the fragment shader and paint back faces a dark scorched color:

```hlsl
half4 DissolveFragment(DissolveVaryings input, FRONT_FACE_TYPE face : FRONT_FACE_SEMANTIC) : SV_Target
{
    half edge = DissolveClip(input.restPositionOS, input.restNormalOS);
    half3 edgeGlow = _EdgeColor.rgb * edge;

    if (!IS_FRONT_VFACE(face, true, false))
        return half4(MixFog(_InsideColor.rgb + edgeGlow, input.fogFactor), 1.0h);

    half3 color = DissolveShade(input, SampleBaseColor(input.uv).rgb) + edgeGlow;
    return half4(MixFog(color, input.fogFactor), 1.0h);
}
```

`FRONT_FACE_SEMANTIC` and `IS_FRONT_VFACE` are URP macros that smooth over platform differences (some GPUs report front faces as a bool `true`, others as a positive float). We skip lighting on the inner shell because its vertex normals still point outward; lighting it with outward normals would make the dark interior glow just as bright as the outside. A flat dark charred brown sells the hollow scorched interior immediately, while still adding `edgeGlow` so the inside rim glows hot too.

![Step 5: every dissolved opening now reads with real physical depth](/images/lab/dissolve/dissolve-05-inside.webp)

## Step 6: sync shadows, depth, and outlines

Burrow himself looks awesome now, until you crank Amount high and glance down at the floor:

![Left: Burrow has almost completely vanished yet his shadow is still fully intact on the floor. Right: the shadow punches holes in sync with the mesh](/images/lab/dissolve/dissolve-shadow-compare.webp)

This is easily the #1 classic mistake in custom dissolve shaders, mostly because people test on shadowless scenes and never notice. Shadows aren't drawn by your color pass; URP renders shadows in a separate `ShadowCaster` pass from the light's point of view. Up until now we were borrowing our toon shader's shared `ShadowCaster`, which has no idea dissolve even exists.

The exact same thing happens in `DepthOnly` and `DepthNormals`: those passes write to the depth buffer read by SSAO and our water shader. Skip clipping there and SSAO keeps darkening empty air. Even our inverted hull outline pass needs to clip, otherwise you'll see the solid black outline shell peeking through every hole.

So every single pass calls the exact same helper on the exact same rest coordinates:

**Shaders/Dissolve/BillDissolvePasses.hlsl** (ShadowCaster excerpt)

```hlsl
DissolveUtilityVaryings DissolveShadowVertex(DissolveUtilityAttributes input)
{
    DissolveUtilityVaryings output = InitUtilityVaryings(input);
    float3 positionOS = DissolveDisplace(input.positionOS.xyz, input.normalOS, input.smoothNormalOS);
    float3 positionWS = TransformObjectToWorld(positionOS);
    // ... ApplyShadowBias and z clamp same as the toon post ...
    return output;
}

half4 DissolveShadowFragment(DissolveUtilityVaryings input) : SV_Target
{
    UNITY_SETUP_INSTANCE_ID(input);
    DissolveClip(input.restPositionOS, input.restNormalOS);
    return 0;
}
```

`InitUtilityVaryings` copies `restPositionOS` and `restNormalOS` just like the color pass. `DissolveDisplace` is a no-op for now until Part 3. Our `DepthOnly`, `DepthNormals`, and `Outline` passes follow the exact same blueprint: displace in vertex with `DissolveDisplace`, clip in fragment with `DissolveClip`. We also set `Cull Off` on the shadow and depth passes so the exposed inner shell casts shadows and writes depth properly.

In `SubShader`, update the tags as well:

```hlsl
Tags { "RenderType" = "TransparentCutout" "RenderPipeline" = "UniversalPipeline" "Queue" = "AlphaTest" }
```

The `AlphaTest` queue renders after all opaque geometry. Shaders that use `clip` disable early-Z depth rejection on the GPU because the hardware can't know whether a pixel survives until the fragment shader runs. Drawing after opaques lets standard opaque geometry occlude hidden fragments first, keeping the performance hit small.

![Step 6: finished Part 1 dissolve with shadows and outlines vanishing cleanly alongside the mesh](/images/lab/dissolve/dissolve-06-final.webp)

## Driving it from C#

Material sliders are great for testing, but in a real game every enemy dies at its own time and needs its own independent Amount value.

```csharp
static readonly int AmountId = Shader.PropertyToID("_DissolveAmount");
MaterialPropertyBlock block;

void SetAmount(Renderer renderer, float amount)
{
    block ??= new MaterialPropertyBlock();
    renderer.GetPropertyBlock(block);
    block.SetFloat(AmountId, amount);
    renderer.SetPropertyBlock(block);
}
```

`MaterialPropertyBlock` overrides properties per renderer without instantiating new materials. The tradeoff is that renderers using a property block drop out of SRP Batching. For a handful of enemies dying at once, that's completely negligible. If you're dissolving hundreds of objects simultaneously, instantiate per-object materials via `renderer.material` instead (SRP Batcher keeps batching them because they share the same shader), just remember to call `Destroy` on those instances when the object dies so you don't leak memory.

One more production tip: don't leave the dissolve shader sitting on characters for the entire match. As we noted in Step 6, `clip` carries a GPU cost. The cleanest workflow is running regular `Bill/Toon` while characters are alive, then swapping their material to `Bill/Dissolve` the moment the death animation starts. Because both shaders share the exact same toon lighting parameters, the swap is 100% seamless and players will never spot a single frame pop.

The ZIP includes `PropertyPingPong.cs`, the exact script I used to capture the animated header GIF: it smoothly oscillates Amount on a cosine wave using this exact pattern.

That's Part 1 in the bag! Grab the ZIP below, test it on one of your own characters, and make sure the burning edge and shadow sync up nicely. Over in [Part 2](/lab/shader-dissolve-shapes-urp-en), we'll give our dissolve real shapes: sweeping bottom-to-top, burning outward from a hit point, and shrinking inward!

## Files and textures in this post

**[bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip)** (83 KB). Unzip and drop `BillShaderLab` straight into `Assets`. The ZIP also includes `Shaders/Toon` since dissolve reuses our toon lighting function. The `Dissolve_Demo` material has the exact settings used in this post (minus Burrow's character texture).

Individual files are listed below. Folder paths in parentheses are relative to `BillShaderLab`: keep the folder layout intact so relative `#include` paths resolve cleanly.

- **Complete shader** (`Shaders/Dissolve`): [BillDissolve.shader](/downloads/shaders/files/dissolve/BillDissolve.shader) (6 KB), [BillDissolveInput.hlsl](/downloads/shaders/files/dissolve/BillDissolveInput.hlsl) (1 KB), [BillDissolveCore.hlsl](/downloads/shaders/files/dissolve/BillDissolveCore.hlsl) (6 KB), [BillDissolveForwardPass.hlsl](/downloads/shaders/files/dissolve/BillDissolveForwardPass.hlsl) (4 KB), [BillDissolvePasses.hlsl](/downloads/shaders/files/dissolve/BillDissolvePasses.hlsl) (5 KB)
- **Shared toon lighting** (`Shaders/Toon` and `Shaders/Common`): [BillToonForwardPass.hlsl](/downloads/shaders/files/toon/BillToonForwardPass.hlsl) (4 KB), [BillUtilityPasses.hlsl](/downloads/shaders/files/toon/BillUtilityPasses.hlsl) (3 KB)
- **Step-by-step shaders** (`Shaders/Tutorial/Dissolve`): [DissolveTutorialPass.hlsl](/downloads/shaders/files/dissolve/DissolveTutorialPass.hlsl) (3 KB), [Dissolve_01_UVNoise.shader](/downloads/shaders/files/dissolve/Dissolve_01_UVNoise.shader) (5 KB), [Dissolve_02_Triplanar.shader](/downloads/shaders/files/dissolve/Dissolve_02_Triplanar.shader) (5 KB), [Dissolve_03_Remap.shader](/downloads/shaders/files/dissolve/Dissolve_03_Remap.shader) (5 KB), [Dissolve_04_EdgeNaive.shader](/downloads/shaders/files/dissolve/Dissolve_04_EdgeNaive.shader) (5 KB), [Dissolve_05_Edge.shader](/downloads/shaders/files/dissolve/Dissolve_05_Edge.shader) (5 KB), [Dissolve_06_Inside.shader](/downloads/shaders/files/dissolve/Dissolve_06_Inside.shader) (5 KB)
- **Scripts** (`Scripts`): [PropertyPingPong.cs](/downloads/shaders/files/dissolve/PropertyPingPong.cs) (1 KB)

Textures used in this post (click any name to download the original image):

| Preview | Texture | Description |
| --- | --- | --- |
| ![Perlin 02](/downloads/shaders/textures/dissolve/Perlin_02-128x128.png) | [Perlin_02](/downloads/shaders/textures/dissolve/Perlin_02-128x128.png) | Dissolve noise, remapped from 0.36 to 0.64 |
| ![Two-tone ramp](/downloads/shaders/textures/toon/Ramp_TwoTone.png) | [Ramp_TwoTone](/downloads/shaders/textures/toon/Ramp_TwoTone.png) | Ramp texture for toon lighting |

Import Perlin_02 with **Texture Type: Single Channel**, **Channel: Red**, and **Wrap Mode: Repeat** (matching the import screenshot in Step 1).

## References

- [Cyanilux: Dissolve Shader Breakdown](https://www.cyanilux.com/tutorials/dissolve-shader-breakdown/), isolating the burning rim and remapping combined gradients.
- [Harry Alisavakis: Spherical mask dissolve](https://halisavakis.com/my-take-on-shaders-spherical-mask-dissolve/), glowing edges driven by spherical mask softness, which we'll build on in Part 2.
- [Minions Art: Vertical Dissolve / Teleport](https://www.patreon.com/posts/shader-graph-35698820), dissolve with vertex push, inspiration for Part 3.
- [SBS Noise Texture Pack](https://screamingbrainstudios.itch.io/noise-texture-pack), CC0 noise textures.

Burrow is an Asset Store asset (Monsters Ultimate Pack), used only for demonstration and not included in the ZIP.
