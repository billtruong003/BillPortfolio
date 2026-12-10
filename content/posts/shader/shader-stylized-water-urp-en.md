---
title: "Stylized Water for Unity URP: Depth, Foam, Refraction, and Waves"
date: "2026-09-27"
lang: en
translationKey: shader-stylized-water-urp
series: "shader"
order: 2
excerpt: "Hey everyone, Bill here. Today we're building a stylized water shader for Unity 6 URP across ten steps: vertical depth from the depth texture, artifact-free refraction, shoreline foam, surface foam, specular highlights, and Gerstner waves."
coverImage: "/images/lab/shaders/water-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Water"]
published: true
featured: true
---

![Stylized water: a small island, shallow rings around the shore, foam hugging the rocks, and rolling Gerstner waves](/images/lab/shaders/water.webp)

Hey everyone, Bill here! Today we're building one of my absolute favorite effects to write: stylized water for Unity 6 URP. What makes water shaders so fun is that water has no fixed shape of its own. How the surface looks depends entirely on what sits underneath and around it: a gentle sandy slope reveals a bright shallow band, a rock poking through gets wrapped in white shoreline foam, and deep areas grow darker and murkier. Our shader is going to read all of that straight from the camera's depth texture and decide the color of every single pixel.

Our test scene is a tiny island surrounded by a few rocks. Burrow the mole is just hanging out on the beach for fun; the real star of this post is the water. I kept the exact same camera angle for every single screenshot so you can watch the water come alive step by step as we teach the shader each new trick.

**My setup:** Unity 6 (6000.3), URP 17.3. Make sure you turn on both **Depth Texture** and **Opaque Texture** on your URP Asset (or enable them individually under the camera's Rendering settings).

**Download the source:** [bill-stylized-water-urp.zip](/downloads/shaders/bill-stylized-water-urp.zip).

**Noise textures:** [SBS Noise Texture Pack](https://screamingbrainstudios.itch.io/noise-texture-pack) by Screaming Brain Studios, licensed CC0 so you can use it freely in commercial projects. I used the 128x128 versions to keep things lightweight.

Alright, let's dive right into Step 1!

## Step 1: a flat blue plane

Let's start with the bare minimum: a flat mesh painted one solid deep blue color.

```hlsl
half4 WaterFragment(Varyings input) : SV_Target
{
    return half4(_DeepColor.rgb, 1);
}
```

![Step 1: water looks like a sheet of blue plastic slicing straight through the island](/images/lab/water/water-01-flat.webp)

Everyone who has ever written a water shader starts right here: it looks like a sheet of blue plastic jammed straight across the scene. The island and rocks get sliced off sharply with zero hint of what's shallow and what's deep. To fix that, our shader needs to know **how much water sits beneath every pixel on the surface**.

## Step 2: measure true water depth

URP's camera can capture a depth texture, which is basically an image storing the distance to the nearest opaque surface at every pixel, captured right before transparent objects are drawn. Because our water lives in the Transparent queue (drawn after opaques), the depth texture is already waiting for us when the water shader runs, telling us exactly where the seabed, rock bases, and island shores are sitting underneath.

A shortcut you see all over the web is subtracting the water's eye-space depth from the seabed's eye-space depth along the camera ray. That sort of works, except what you're measuring is the length of the view ray passing through the water, not the actual vertical depth. Drop the camera to a low grazing angle and that ray stretches out, making the shallow shoreline shrink and the whole ocean darken even though the seabed hasn't moved an inch.

Instead, we'll measure true vertical depth: reconstruct the seabed's world position from the depth buffer, then subtract its Y height from the water surface's Y height.

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"

float3 SceneWorldPosition(float2 screenUV)
{
    float rawDepth = SampleSceneDepth(screenUV);
#if !UNITY_REVERSED_Z
    rawDepth = lerp(UNITY_NEAR_CLIP_VALUE, 1.0, rawDepth);
#endif
    return ComputeWorldSpacePosition(screenUV, rawDepth, UNITY_MATRIX_I_VP);
}
```

`ComputeWorldSpacePosition` takes screen UVs and raw depth, multiplies by the inverse view-projection matrix, and hands back a world-space coordinate. The `lerp` handles platforms like OpenGL where depth runs from `-1` to `1` instead of `0` to `1`.

Inside the fragment shader:

```hlsl
float2 screenUV = GetNormalizedScreenSpaceUV(input.positionCS);
float surfaceHeight = input.positionWS.y;
float waterDepth = surfaceHeight - SceneWorldPosition(screenUV).y;

half depthFade = 1.0h - exp(-max(waterDepth, 0.0) / _DepthDistance);
return half4(depthFade.xxx, 1);
```

`depthFade` runs from `0` right at the shore up toward `1` in deep water. I use an exponential curve rather than linear division because water absorbs light exponentially: the first meter shifts color the most, and each meter after that changes less and less. `_DepthDistance` is the depth where the water hits roughly 63% of its full absorption.

![Step 2: depth visualized as grayscale, pitch black along the shore fading to white further out](/images/lab/water/water-02-depthgray.webp)

This grayscale debug view is the single most important checkpoint in the whole post, so I kept it as its own step. Look at how the shoreline and the base of every rock show up pure black, fading smoothly into white as the floor drops away. If your screen turns out solid white, your depth texture is empty. Check two things right away: first, is Depth Texture enabled on your URP Asset? Second, do your underwater objects use a shader with a `DepthNormals` pass? I got burned hard by that second one once, which I mentioned back in the [toon shader post](/lab/shader-toon-urp-en).

## Step 3: shallow to deep color

Once the depth readout is rock-solid, swapping the grayscale debug for actual water colors takes one line:

```hlsl
half4 waterColor = lerp(_ShallowColor, _DeepColor, depthFade);
return half4(waterColor.rgb, 1);
```

![Step 3: a lighter shallow band naturally hugs the island shoreline and every rock](/images/lab/water/water-03-depthcolor.webp)

One single line and the whole scene transforms! The shallow band automatically wraps around the island and every rock without anyone painting a single mask by hand.

We aren't using the alpha channel of either color just yet. That comes right up in Step 4 to control transparency.

Spin the live 3D GLSL water demo below to see this shallow-to-deep color blend running in real time (same logic as our HLSL snippet):

<div class="glsl-embed" data-demo="lab-stylized-water" data-step="1"></div>

## Step 4: seeing down to the seabed

In shallow water, players expect to see the sandy floor underneath. The obvious instinct is to turn on standard alpha blending and let the GPU blend our semi-transparent water over the background. The catch is that once you rely on hardware blending, the shader never gets its hands on the background color itself, which makes the refraction step coming up next impossible.

So instead, we leave blending off (no `Blend` command) and sample the background ourselves from URP's opaque texture, which is the snapshot URP captures right after finishing all opaque geometry:

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareOpaqueTexture.hlsl"

half3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);
half horizon = pow(1.0h - saturate(viewDirWS.y), _HorizonPower);
waterColor = lerp(waterColor, _HorizonColor, horizon);

half3 color = lerp(SampleSceneColor(screenUV), waterColor.rgb, waterColor.a);
return half4(color, 1);
```

Now the alpha values of `_ShallowColor` and `_DeepColor` drive clarity. I keep shallow water very clear (alpha `0.2`) and deep water mostly opaque (`0.9`).

That `horizon` term shifts distant water toward a separate tint. When you look almost parallel to the surface, `viewDirWS.y` approaches `0` and `horizon` approaches `1`. In real life that's Fresnel sky reflection; here I tint it teal to cleanly separate far water from foreground water.

In the `SubShader`, we set the queue to `Transparent-100` so water renders after all opaques yet before other transparent VFX, paired with `ZWrite Off`.

![Step 4: the submerged sand shows clearly through the shallows while distant water shifts teal](/images/lab/water/water-04-seethrough.webp)

## Step 5: ripples and refraction

Our surface is still dead flat like a pane of glass. To add lively ripples, we scroll two normal maps in different directions and blend them so they never repeat in sync.

Both normal maps come straight from the SBS pack: pick two tiles from the Perlin folder, import them with **Texture Type: Normal map**, and check **Create from Grayscale**. Unity converts the grayscale height data into normal maps automatically.

```hlsl
half3 SampleRippleNormal(float2 worldXZ)
{
    float2 uvA = worldXZ / _NormalTiling + _Time.y * _NormalSpeed.xy / _NormalTiling;
    float2 uvB = worldXZ / (_NormalTiling * 1.37) + _Time.y * _NormalSpeed.zw / _NormalTiling;
    half3 a = UnpackNormalScale(SAMPLE_TEXTURE2D(_NormalMapA, sampler_NormalMapA, uvA), _NormalStrength);
    half3 b = UnpackNormalScale(SAMPLE_TEXTURE2D(_NormalMapB, sampler_NormalMapB, uvB), _NormalStrength);
    return BlendNormal(a, b);
}
```

Sampling UVs from world XZ divided by tile size in meters keeps ripples the exact same real-world scale no matter how big your water plane is. Multiplying the second tiling by `1.37` offsets its scale from the first layer so patterns never line up. `BlendNormal` is URP's built-in helper for combining two tangent-space normals without flattening them out the way naive addition plus normalize does.

Refraction bends what you see underwater along those ripples. We fake it by nudging the screen UV before sampling the underwater scene color and depth:

```hlsl
half3 normalTS = SampleRippleNormal(input.positionWS.xz);
float2 refractedUV = screenUV + normalTS.xy * _RefractionStrength * saturate(waterDepth);
float refractedDepth = surfaceHeight - SceneWorldPosition(refractedUV).y;
```

Multiplying by `saturate(waterDepth)` fades refraction out right at the shoreline so the water's edge doesn't jitter. From this point onward, anywhere we used `screenUV` and `waterDepth` to read the underwater color and depth, we swap in `refractedUV` and `refractedDepth`.

![Step 5: the seabed gently distorts beneath the scrolling ripples](/images/lab/water/water-05-refractionnaive.webp)

From a distance this already looks pretty sweet. Zoom in around the island shore and rocks, though, and you'll spot a nasty glitch.

## Step 6: fix above-water bleeding artifacts

![Left: refraction smears yellow island sand and gray rock down into the water. Right: fixed cleanly](/images/lab/water/water-refraction-compare.webp)

Look closely at the left image and you'll see yellow and gray blotches floating down in the water. What happened is our offset UV accidentally landed on pixels belonging to the island or rocks **above** the waterline, and the shader happily copied them underwater. The opaque texture has no clue what sits above or below the water; to it, the scene is just a flat picture.

Thankfully, the depth buffer DOES know! If the depth at our refracted UV comes back negative, that pixel is sitting higher than the water surface, so we simply discard the refraction offset for that pixel and fall back to the clean original UV:

```hlsl
if (refractedDepth < 0.0)
{
    refractedUV = screenUV;
    refractedDepth = waterDepth;
}
```

I picked up this trick from [Catlike Coding's water tutorial](https://catlikecoding.com/unity/tutorials/flow/looking-through-water/). The only tweak here is comparing world Y height so it stays consistent with our vertical depth math from Step 2.

![Step 6: refraction stays lively with zero above-water smearing](/images/lab/water/water-06-refractionfixed.webp)

## Step 7: surface foam streaks

Stylized water almost always features crisp white streaks gliding across the surface, think Zelda: Wind Waker or A Short Hike. We get those by scrolling a noise texture and cutting it with a tight threshold: wherever noise crosses the cutoff, we paint foam.

```hlsl
float2 foamUV = input.positionWS.xz / _SurfaceFoamTiling + _Time.y * _SurfaceFoamSpeed
              + normalTS.xy * _SurfaceFoamDistortion;
half surfaceNoise = SAMPLE_TEXTURE2D(_SurfaceFoamMap, sampler_SurfaceFoamMap, foamUV).r;
half foam = smoothstep(_SurfaceFoamCutoff, _SurfaceFoamCutoff + 0.03h, surfaceNoise);

Light mainLight = GetMainLight();
color = lerp(color, _FoamColor.rgb * (mainLight.color * 0.8h + 0.2h), foam * _FoamColor.a);
```

For this noise I grabbed **SuperPerlin_03** from the SBS pack. The Super Perlin tiles already have nice wavy, elongated shapes, so a clean cutoff turns them straight into stylized foam streaks. Quick import tip: set your noise texture to **Single Channel** (Channel **Red**) instead of Default. Default turns sRGB on, which makes Unity apply gamma conversion like a color image and skews all your noise thresholds. Switching to Single Channel reads raw linear values (R8 format) with no sRGB toggle to trip over.

Adding `normalTS.xy * _SurfaceFoamDistortion` lets the underlying ripples wobble the foam streaks so they feel like they're actually riding the water instead of sliding like a flat decal. We also tint the foam by the main light color so it warms up naturally during sunset lighting.

![Step 7: crisp white foam streaks drifting across the water surface](/images/lab/water/water-07-surfacefoam.webp)

## Step 8: shoreline intersection foam

Where water meets sand or rocks, we want a thicker foamy collar. We already have `waterDepth` from Step 2, so we just mask out everything shallow enough:

```hlsl
half shoreMask = saturate(1.0h - waterDepth / _IntersectionDistance);
float2 shoreUV = input.positionWS.xz / _IntersectionTiling + _Time.y * _IntersectionSpeed;
half shoreNoise = SAMPLE_TEXTURE2D(_IntersectionMap, sampler_IntersectionMap, shoreUV).r;
foam = saturate(foam + smoothstep(0.5h, 0.53h, shoreMask - (1.0h - shoreNoise) * _IntersectionNoise));
```

If you threshold `shoreMask` by itself, you get a uniform ring around every object that looks more like a selection outline than ocean foam. Subtracting a bit of scrolling noise chews naturally into the outer edge while keeping the foam locked tight right against the shore. `_IntersectionNoise` lets you dial in how ragged that outer edge gets.

For shoreline foam I picked SuperPerlin_09, a completely different tile from the surface foam. Resist the temptation to reuse one noise texture for both layers; your eye will spot the matching shapes right away.

Also, make sure you use the un-refracted `waterDepth` here instead of `refractedDepth`, so the foam stays glued to the real shoreline rather than drifting with the refraction offset.

![Step 8: ragged foam bands hugging the island shore and the base of every rock](/images/lab/water/water-08-intersectionfoam.webp)

Orbit the 3D water demo below and slide `_FoamAmount` to watch the scrolling caustics blend with shallow shoreline foam and wave crests:

<div class="glsl-embed" data-demo="lab-stylized-water" data-step="2"></div>

## Step 9: sunlit specular sparkles

Sunlit water needs crisp glints dancing on the surface. We reuse the exact same Blinn-Phong setup from the toon post, except this time the normal comes from our animated ripples, breaking the highlight into lively sparkles:

```hlsl
half3 normalWS = normalize(half3(normalTS.x, normalTS.z, normalTS.y));
half3 halfDir = SafeNormalize(mainLight.direction + viewDirWS);
half specular = pow(saturate(dot(normalWS, halfDir)), _SpecularPower);
specular = smoothstep(_SpecularThreshold, _SpecularThreshold + 0.02h, specular) * (1.0h - foam);
color += _SpecularColor.rgb * mainLight.color * specular;
```

Normal maps live in tangent space with Z pointing out of the surface. Since our water plane lies flat horizontally, converting to world space is just swapping Y and Z. Multiplying by `(1 - foam)` keeps specular sparkles off the foam patches so white foam plus white specular doesn't blow out into a solid hotspot.

![Step 9: crisp sunlit sparkles dancing across the distant ripples](/images/lab/water/water-09-specular.webp)

## Step 10: Gerstner waves

By Step 9 the shading has tons of personality, yet the mesh silhouette is still ruler-flat. Adding a `sin` wave to vertex Y is the quickest hack, except sine waves have soft rounded crests and troughs that look more like a waving tablecloth than water. Real ocean waves have sharper peaks and broader troughs because water particles travel in circular orbits rather than just bobbing straight up and down. Gerstner waves capture that motion cleanly.

```hlsl
float3 GerstnerWave(float4 wave, float3 positionWS, inout float3 tangent, inout float3 binormal)
{
    float steepness = wave.z;
    float k = TWO_PI / max(wave.w, 0.001);
    float c = sqrt(9.81 / k);
    float2 d = normalize(wave.xy);
    float f = k * (dot(d, positionWS.xz) - c * _Time.y);
    float a = steepness / k;

    float sinF = sin(f);
    float cosF = cos(f);

    tangent += float3(-d.x * d.x * steepness * sinF,
                       d.x * steepness * cosF,
                      -d.x * d.y * steepness * sinF);
    binormal += float3(-d.x * d.y * steepness * sinF,
                        d.y * steepness * cosF,
                       -d.y * d.y * steepness * sinF);

    return float3(d.x * a * cosF, a * sinF, d.y * a * cosF);
}
```

Each wave packs four parameters into one `float4`: travel direction (`xy`), steepness (`z`), and wavelength in meters (`w`). We don't even need a separate speed parameter: the deep-water dispersion formula `c = sqrt(g / k)` naturally makes longer waves travel faster than short ripples, just like the real ocean.

Taking the partial derivatives of displacement along X and Z gives us two tangent vectors, and their cross product hands us the exact displaced normal. If you want to see the full derivation step by step, Catlike Coding breaks it down clearly in [Waves](https://catlikecoding.com/unity/tutorials/flow/waves/).

I stack three waves with different directions and wavelengths so the motion feels organic. One golden rule to remember: keep the sum of all wave steepness values below `1`. Push past `1` and the wave crests start folding backward through themselves, tearing the mesh apart.

Since waves displace vertices directly, your water plane needs enough subdivisions to curve cleanly. My test scene uses a 36-meter plane subdivided 240 times per side (about 15 cm per quad). Also remember to expand your mesh bounds vertically: Unity frustum-culls using the original flat bounds, so without padding, tall wave crests near screen edges can pop out of existence.

Because the surface normal is no longer straight up, we now transform our ripple normal into world space using the wave's tangent basis:

```hlsl
half3x3 tangentToWorld = half3x3(input.tangentWS, input.binormalWS, input.normalWS);
half3 normalWS = normalize(mul(normalTS, tangentToWorld));
```

We also switch the horizon tint from fixed world Y to the wave normal, so wave slopes facing toward the camera tint differently from slopes facing away:

```hlsl
half horizon = pow(1.0h - saturate(dot(input.normalWS, viewDirWS)), _HorizonPower);
```

Finally, call `MixFog` so the water fades smoothly into scene fog along with everything else. The complete code lives in `BillWaterPass.hlsl` and `BillGerstner.hlsl` inside the ZIP.

![Step 10: the finished water with rolling Gerstner waves, foam, refraction, and specular glints](/images/lab/water/water-10-waves.webp)

You can rotate the live 3D GLSL demo below and drag `_WaveHeight` to isolate the vertex wave step (or switch straight to Step 3 inside the widget to see waves combined with depth and foam):

<div class="glsl-embed" data-demo="lab-stylized-water" data-step="0"></div>

## Practical notes for shipping in a real game

- A dense 240x240 grid out on the far horizon is overkill. In production, swap to lower-density LOD meshes at a distance, or toggle waves off completely on mobile using the `_WAVES` keyword and rely purely on the scrolling normal maps.
- Reading both the depth texture and opaque texture does carry some memory bandwidth cost. On mobile, try dropping Opaque Downsampling on your URP Asset to 2x: since refraction already distorts the background, players can barely tell the difference.
- Want boats or floating crates to bob accurately with the waves? Copy the exact same `GerstnerWave` math onto the CPU with the same parameters and sample the surface height at each object's position. [Alexander Ameye's article](https://ameye.dev/notes/stylized-water-shader/) has a great section walking through buoyancy.

That wraps up the full stylized water shader! Grab the ZIP below, play around with the shallow, deep, and horizon color palette until it matches your game's vibe, and I'll see you in the dissolve series next!

## Files and textures in this post

**[bill-stylized-water-urp.zip](/downloads/shaders/bill-stylized-water-urp.zip)** (133 KB). Unzip and drop `BillShaderLab` straight into `Assets`. The included `.meta` files keep all import settings and material references intact. The `StylizedWater` material comes pre-tuned with the exact settings used in the screenshots.

| Folder | Contents |
| --- | --- |
| `Shaders/Water` | Full `Bill/StylizedWater` shader with Gerstner waves toggled via `_WAVES` |
| `Shaders/Tutorial/Water` | Individual shaders for every step from `01 Flat` through `09 Specular` (Step 10 is the complete shader) |
| `Textures` | Two ripple normal maps and two foam noise tiles, plus the SBS pack license |
| `Materials` | `StylizedWater` |

Remember that smooth waves require a subdivided water mesh. This scene uses a 36 m plane with 240 divisions per side. Unity's default Plane only has 10 divisions per side, so waves will look blocky on it.

Individual files are listed below. Folder paths in parentheses are relative to `BillShaderLab`: keep the folder layout intact so relative `#include` paths resolve cleanly.

- **Complete shader** (`Shaders/Water`): [BillWater.shader](/downloads/shaders/files/water/BillWater.shader) (3 KB), [BillWaterInput.hlsl](/downloads/shaders/files/water/BillWaterInput.hlsl) (1 KB), [BillWaterPass.hlsl](/downloads/shaders/files/water/BillWaterPass.hlsl) (6 KB), [BillGerstner.hlsl](/downloads/shaders/files/water/BillGerstner.hlsl) (2 KB)
- **Step-by-step shaders** (`Shaders/Tutorial/Water`): [WaterTutorialPass.hlsl](/downloads/shaders/files/water/WaterTutorialPass.hlsl) (5 KB), [Water_01_Flat.shader](/downloads/shaders/files/water/Water_01_Flat.shader) (3 KB), [Water_02_DepthGray.shader](/downloads/shaders/files/water/Water_02_DepthGray.shader) (3 KB), [Water_03_DepthColor.shader](/downloads/shaders/files/water/Water_03_DepthColor.shader) (3 KB), [Water_04_SeeThrough.shader](/downloads/shaders/files/water/Water_04_SeeThrough.shader) (3 KB), [Water_05_RefractionNaive.shader](/downloads/shaders/files/water/Water_05_RefractionNaive.shader) (3 KB), [Water_06_RefractionFixed.shader](/downloads/shaders/files/water/Water_06_RefractionFixed.shader) (3 KB), [Water_07_SurfaceFoam.shader](/downloads/shaders/files/water/Water_07_SurfaceFoam.shader) (3 KB), [Water_08_IntersectionFoam.shader](/downloads/shaders/files/water/Water_08_IntersectionFoam.shader) (3 KB), [Water_09_Specular.shader](/downloads/shaders/files/water/Water_09_Specular.shader) (3 KB)

Textures used in this post (click any name to download the original image):

| Preview | Texture | Description |
| --- | --- | --- |
| ![Ripple A](/downloads/shaders/textures/water/Water_Ripple_A.png) | [Water_Ripple_A](/downloads/shaders/textures/water/Water_Ripple_A.png) | First ripple normal map, from Perlin_02 |
| ![Ripple B](/downloads/shaders/textures/water/Water_Ripple_B.png) | [Water_Ripple_B](/downloads/shaders/textures/water/Water_Ripple_B.png) | Second ripple normal map, from Perlin_07 |
| ![SuperPerlin 03](/downloads/shaders/textures/water/SuperPerlin_03-128x128.png) | [SuperPerlin_03](/downloads/shaders/textures/water/SuperPerlin_03-128x128.png) | Surface foam |
| ![SuperPerlin 09](/downloads/shaders/textures/water/SuperPerlin_09-128x128.png) | [SuperPerlin_09](/downloads/shaders/textures/water/SuperPerlin_09-128x128.png) | Shoreline foam |

Both ripple textures are grayscale heightmaps. Unity converts them into normal maps when imported with **Texture Type: Normal map** and **Create from Grayscale** checked. Import both noise tiles with **Texture Type: Single Channel** and **Channel: Red**. Set **Wrap Mode: Repeat** on all four.

## References

- [Alexander Ameye: Stylized Water Shader](https://ameye.dev/notes/stylized-water-shader/), easily the most thorough URP stylized water breakdown I've read.
- [Catlike Coding: Looking Through Water](https://catlikecoding.com/unity/tutorials/flow/looking-through-water/), refraction and preventing above-water bleed.
- [Catlike Coding: Waves](https://catlikecoding.com/unity/tutorials/flow/waves/), Gerstner wave math and normal derivation.
- [SBS Noise Texture Pack](https://screamingbrainstudios.itch.io/noise-texture-pack), CC0 noise textures.

The rocks, island, and Burrow are Asset Store assets (Low Poly Desert, Monsters Ultimate Pack), used only for demonstration and not included in the ZIP.
