---
title: "Toon Shader for Unity URP: From a Single Sphere to an Entire Map"
date: "2026-09-27"
lang: en
translationKey: shader-toon-urp
series: "shader"
order: 1
excerpt: "Hey everyone, Bill here. In this post we're building a Unity 6 URP toon shader from scratch: ramp shading, shadows, specular, rim lighting, and an inverted hull outline, with step-by-step Unity renders so you can compare as you go."
coverImage: "/images/lab/shaders/toon-map-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Toon"]
published: true
featured: true
---

![Toon shader on a prototype map: Burrow hopping, Cacti swaying, every object sharing the exact same shader](/images/lab/shaders/toon-map.webp)

Hey everyone, Bill here. Today we're going to build a toon shader together, which has honestly been one of my favorite shaders ever since I first got into making games. What you see above is the final result you'll have by the end of this post: the entire map, from the floor, walls, rocks, and trees to both little monsters, is running on one single shader.

We'll start on a plain sphere first before taking it onto the full map, because on a sphere any lighting mistake jumps right out at you. I captured real Unity renders at every single step so you can compare your progress directly as you code.

**My setup:** Unity 6 (6000.3), URP 17.3, Forward+. Remember to enable **Depth Texture** on your URP Asset if you plan to pair this with depth-reading effects like water or fog later on.

**Download the source:** [bill-toon-urp.zip](/downloads/shaders/bill-toon-urp.zip). I packed the finished shader, every step-by-step shader, all textures, materials, and the smooth normal baker script inside. You can find the full file breakdown at the [bottom of the post](#files-and-textures-in-this-post).

Alright, no more stalling. Let's jump right in!

## Prep work: put all variables in one shared input file

A URP shader usually has multiple passes: a color pass, a shadow caster pass, and depth passes. When I first started writing shaders, I used to lazily declare properties separately in each pass, then open the Frame Debugger and wonder why the SRP Batcher refused to batch anything. The reason is that the SRP Batcher only combines draw calls when **every pass** sees the exact same `UnityPerMaterial` block.

So right from the start, we'll pull all our properties into one shared input file and simply `#include` it in every pass that needs it.

**Shaders/Toon/BillToonInput.hlsl**

```hlsl
#ifndef BILL_TOON_INPUT_INCLUDED
#define BILL_TOON_INPUT_INCLUDED

#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

TEXTURE2D(_BaseMap);        SAMPLER(sampler_BaseMap);
TEXTURE2D(_RampMap);        SAMPLER(sampler_RampMap);
TEXTURE2D(_EmissionMap);    SAMPLER(sampler_EmissionMap);

CBUFFER_START(UnityPerMaterial)
    float4 _BaseMap_ST;
    half4  _BaseColor;
    half   _Cutoff;
    half   _RampOffset;
    half4  _SpecularColor;
    half   _Glossiness;
    half   _SpecularSoftness;
    half4  _RimColor;
    half   _RimSize;
    half   _RimLightAlign;
    half4  _EmissionColor;
    half4  _OutlineColor;
    half   _OutlineWidth;
CBUFFER_END

half4 SampleBaseColor(float2 uv)
{
    return SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, uv) * _BaseColor;
}

#endif
```

Quick rule of thumb: textures stay outside the `CBUFFER`, while numeric and color properties (including `_BaseMap_ST` for tiling and offset) all go inside. A few properties like `_EmissionColor` and `_OutlineWidth` won't be used until the end of the post, but declaring them up front saves us from editing this block back and forth later.

## Step 1: flat color just to get something on screen

Let's start with the simplest possible thing: multiply the base texture by a tint color and output it straight to the screen, with zero lighting.

**Shaders/Toon/BillToon.shader** (initial skeleton)

```hlsl
Shader "Bill/Toon"
{
    Properties
    {
        [MainTexture] _BaseMap ("Base Map", 2D) = "white" {}
        [MainColor] _BaseColor ("Base Color", Color) = (1, 1, 1, 1)
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #include "BillToonInput.hlsl"
        ENDHLSL

        Pass
        {
            Name "ToonForward"
            Tags { "LightMode" = "UniversalForward" }

            HLSLPROGRAM
            #pragma vertex ToonVertex
            #pragma fragment ToonFragment
            #include "BillToonForwardPass.hlsl"
            ENDHLSL
        }
    }
}
```

**Shaders/Toon/BillToonForwardPass.hlsl**

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

struct Attributes
{
    float4 positionOS : POSITION;
    float3 normalOS   : NORMAL;
    float2 uv         : TEXCOORD0;
};

struct Varyings
{
    float4 positionCS : SV_POSITION;
    float2 uv         : TEXCOORD0;
    float3 positionWS : TEXCOORD1;
    half3  normalWS   : TEXCOORD2;
};

Varyings ToonVertex(Attributes input)
{
    Varyings output;
    VertexPositionInputs positionInputs = GetVertexPositionInputs(input.positionOS.xyz);
    output.positionCS = positionInputs.positionCS;
    output.positionWS = positionInputs.positionWS;
    output.normalWS = TransformObjectToWorldNormal(input.normalOS);
    output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
    return output;
}

half4 ToonFragment(Varyings input) : SV_Target
{
    half3 albedo = SampleBaseColor(input.uv).rgb;
    return half4(albedo, 1);
}
```

In `ToonVertex`, we already compute `positionWS` and `normalWS` so the next steps can use them right away. URP gives us `GetVertexPositionInputs`, which computes object, world, view, and clip coordinates in one clean call instead of multiplying matrices by hand.

![Step 1: a flat-colored sphere that looks like a paper circle pasted onto the screen](/images/lab/toon/toon-01-unlit.webp)

Right now our sphere looks pretty sad, basically a flat orange sticker pasted onto the viewport. Without light and shadow, your brain can't read any 3D form at all. Let's bring in some light.

## Step 2: add Lambert for basic light and shadow

The most fundamental lighting model is Lambert: surfaces facing straight toward the light are brightest, grazing angles get dimmer, and faces pointing away get no direct light. We compute the dot product `dot(N, L)` between the surface normal and the light direction: `1` means facing the light directly, `0` is perpendicular, and negative numbers mean facing away.

```hlsl
half4 ToonFragment(Varyings input) : SV_Target
{
    half3 albedo = SampleBaseColor(input.uv).rgb;
    half3 normalWS = normalize(input.normalWS);
    Light light = GetMainLight();
    half nDotL = dot(normalWS, light.direction);

    half3 color = albedo * saturate(nDotL) * light.color;
    return half4(color, 1);
}
```

Don't forget to re-`normalize` `normalWS` inside the fragment shader, because interpolating normals across a triangle slightly shortens the vector. `saturate` clamps any negative values cleanly to `0`.

![Step 2: Lambert shading, with the back half of the sphere pitch black](/images/lab/toon/toon-02-lambert.webp)

Much better, now it actually reads as a 3D ball! The back half is pitch black though, because this is smooth physical-style falloff. Toon shading wants the exact opposite: crisp bands of light and shadow, and the shadow side should still carry rich color instead of crushing to pure black.

Drag the 3D GLSL sphere below to inspect the live Lambert math (same formula as the HLSL snippet above):

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="0"></div>

## Step 3: split into two crisp tones

To get distinct bands, we threshold the lighting value. Before thresholding, let's switch to **half-Lambert**: `nDotL * 0.5 + 0.5`. Valve popularized this trick back in Half-Life; it remaps the entire sphere smoothly from `0` to `1` instead of squashing the whole back hemisphere flat to `0`, which makes dialing in our shadow cutoff much nicer later.

```hlsl
half halfLambert = nDotL * 0.5h + 0.5h;
half lit = smoothstep(0.49h, 0.51h, halfLambert);
half3 color = albedo * lerp(0.35h, 1.0h, lit) * light.color;
```

You'll often see `step(0.5, halfLambert)` used for two-tone splits, and it works, except the terminator line gets jagged and aliased because `step` jumps from `0` to `1` across a single pixel. Using `smoothstep(0.49, 0.51, ...)` gives us a razor-thin transition that stays crisp without the stair-stepping.

![Step 3: clean two-tone bands, though the shadow side is just a muddy darkened version of the base color](/images/lab/toon/toon-03-twotone.webp)

Now it's starting to look like a toon shader! Notice how the shadow side feels a bit muddy, though. That's because we're just multiplying the orange albedo by `0.35`. In great cel-shaded games, shadows shift hue toward purple, cool blue, or warm brick red so the colors stay lively. And since artists should be able to pick those shadow hues without editing shader code, Step 4 introduces a ramp texture.

## Step 4: use a ramp texture to control shadow colors

A ramp is a tiny horizontal strip texture. The U axis represents light amount: the left side is deep shadow and the right side is full light. The shader just takes the half-Lambert value and looks up the color from the ramp.

```hlsl
half lightAmount = nDotL * 0.5h + 0.5h;
half3 ramp = SAMPLE_TEXTURE2D_LOD(_RampMap, sampler_RampMap, half2(saturate(lightAmount + _RampOffset), 0.5h), 0).rgb;
half3 color = albedo * ramp * light.color;
```

Add these two lines to `Properties`:

```hlsl
[NoScaleOffset] _RampMap ("Ramp (U = light amount)", 2D) = "white" {}
_RampOffset ("Ramp Offset", Range(-0.5, 0.5)) = 0
```

Adding `_RampOffset` lets you slide the light/shadow boundary right from the Inspector without ever repainting the ramp texture.

My ramp texture is only 256x4 pixels: soft purple on the left, white on the right, with a 3-pixel smooth transition down the middle. When you import a ramp into Unity, make sure you set these three import options right:

- **Wrap Mode: Clamp.** If you leave it on Repeat, the brightest spot (near `1.0`) wraps around and samples the dark left edge, leaving an ugly dark dot right where the sphere should be brightest.
- **Generate Mipmaps: off.** With mipmaps enabled, moving the camera back blends the two tones into muddy gray and kills the cel-shaded look.
- **Compression: None.** Texture compression smears the crisp edge between bands. The image is tiny anyway, so leaving it uncompressed costs practically nothing.

Because mipmaps are off, we sample with `SAMPLE_TEXTURE2D_LOD` at level `0` instead of `SAMPLE_TEXTURE2D`. It's slightly cheaper on the GPU and avoids gradient compiler errors once we put our lighting function inside a Forward+ light loop (especially for shaders that use `clip`, like the dissolve posts coming up next).

![Step 4: the shadow side now has a rich reddish-purple hue driven by the ramp](/images/lab/toon/toon-04-ramp.webp)

Way better, right? Swapping the ramp texture completely transforms the mood of your game: a three-step ramp gives an anime look, a warm ramp feels like sunset. I included all three ramps in the ZIP so you can play around with them.

Orbit the sphere below and tweak `_Threshold` and `_Smoothness` in the live GLSL preview to see how the cool-tinted shadow band separates cleanly:

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="1"></div>

## Step 5: add real shadows

Right now our sphere doesn't cast a shadow onto the floor, nor does it receive shadows from anything else. To get proper URP shadows we need two pieces: a `ShadowCaster` pass to **write** into the shadow map, and an update to our color pass to **read** from it.

First, add URP's shadow `#pragma` directives. Forget these and `GetMainLight` will happily tell you there are no shadows anywhere:

```hlsl
#pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
#pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
```

In the fragment shader, pass the shadow coordinates into `GetMainLight` and multiply by `shadowAttenuation` **before** sampling the ramp:

```hlsl
Light light = GetMainLight(TransformWorldToShadowCoord(input.positionWS));
half nDotL = dot(normalWS, light.direction);
half lightAmount = (nDotL * 0.5h + 0.5h) * light.shadowAttenuation;
half3 ramp = SAMPLE_TEXTURE2D_LOD(_RampMap, sampler_RampMap, half2(saturate(lightAmount + _RampOffset), 0.5h), 0).rgb;
```

Watch out for a super common mistake here: multiplying shadows **after** the ramp (`color *= shadowAttenuation`). Do that and cast shadows turn pitch black while self-shading stays purple, and the two clash horribly. Feeding `shadowAttenuation` in before the ramp lookup ensures cast shadows and terminator shadows share the exact same purple ramp tone, so everything blends naturally.

For casting shadows, we add a `ShadowCaster` pass. I split it into a shared utility file so we don't have to rewrite it from scratch in every future shader post.

**Shaders/Common/BillUtilityPasses.hlsl** (shadow excerpt)

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

float3 _LightDirection;
float3 _LightPosition;

UtilityVaryings ShadowCasterVertex(UtilityAttributes input)
{
    UtilityVaryings output = (UtilityVaryings)0;
    float3 positionWS = TransformObjectToWorld(input.positionOS.xyz);
    float3 normalWS = TransformObjectToWorldNormal(input.normalOS);

#if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
    float3 lightDirectionWS = normalize(_LightPosition - positionWS);
#else
    float3 lightDirectionWS = _LightDirection;
#endif

    float4 positionCS = TransformWorldToHClip(ApplyShadowBias(positionWS, normalWS, lightDirectionWS));
#if UNITY_REVERSED_Z
    positionCS.z = min(positionCS.z, UNITY_NEAR_CLIP_VALUE);
#else
    positionCS.z = max(positionCS.z, UNITY_NEAR_CLIP_VALUE);
#endif

    output.positionCS = positionCS;
    output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
    return output;
}
```

URP automatically fills `_LightDirection` and `_LightPosition` during shadow rendering as long as you declare them with those exact names. `ApplyShadowBias` nudges vertices slightly so objects don't self-shadow, and the `z` clamp preserves shadows from geometry sitting behind the light's near plane.

![Step 5: the sphere casts a shadow on the floor with a clean terminator edge](/images/lab/toon/toon-05-shadows.webp)

Quick tip: if you spot jagged dark bands along the shadow edge, that's **shadow acne**. Because toon ramps have such a sharp cutoff, shadow acne stands out way more than in a standard lit shader. Select your Directional Light, switch **Bias** to Custom, and bump both Depth and Normal bias up to around `1` to clean it right up.

## Step 6: add ambient lighting

Look back at Step 5 and you'll notice the shadow side is completely flat. In real environments, surfaces facing the sky pick up subtle sky bounce light, while undersides catch bounce light from the ground. URP stores this in Spherical Harmonics (SH), and we get it in a single line:

```hlsl
color += SampleSH(normalWS) * albedo;
```

![Step 6: the shadow side lifts slightly and shifts tint based on surface direction](/images/lab/toon/toon-06-ambient.webp)

On a single sphere it's subtle, but once you drop this onto a real map the difference is huge: under a blue sky, shadow areas take on a gentle blue lift that immediately grounds every prop in the world.

## Step 7: add a crisp specular highlight

For the highlight we'll use Blinn-Phong, taking the dot product between the surface normal and `halfDir` (the halfway vector between the light direction and camera view direction).

```hlsl
half3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);
half3 halfDir = SafeNormalize(light.direction + viewDirWS);
half specular = pow(saturate(dot(normalWS, halfDir)), _Glossiness);
specular = smoothstep(0.5h - _SpecularSoftness, 0.5h + _SpecularSoftness, specular) * step(0.0h, nDotL) * light.shadowAttenuation;
color += _SpecularColor.rgb * specular * light.color;
```

Instead of leaving a soft realistic sheen, we run `smoothstep` around `0.5` to carve out a punchy cartoon highlight. `_Glossiness` controls the size of the spot, and the final two multipliers keep the highlight from showing up on unlit back faces or inside cast shadows.

![Step 7: a crisp specular spot near the top-left](/images/lab/toon/toon-07-specular.webp)

## Step 8: add rim lighting to make silhouettes pop

Rim light traces a bright edge along the silhouette of an object, helping characters pop cleanly off the background. Along the silhouette, the surface normal is nearly perpendicular to the camera view vector, so `1 - dot(V, N)` peaks right at the rim.

```hlsl
half rimDot = 1.0h - saturate(dot(viewDirWS, normalWS));
half rim = rimDot * pow(saturate(nDotL), _RimLightAlign);
rim = smoothstep(_RimSize - 0.01h, _RimSize + 0.01h, rim) * light.shadowAttenuation;
color += _RimColor.rgb * rim * light.color;
```

If you only use `rimDot`, the bright outline wraps all 360 degrees around the object, which makes characters look like they're glowing on their own. Multiplying by `nDotL` (raised to `_RimLightAlign` to tune how far it wraps) restricts the rim to the lit side, which feels way more natural. I picked up this neat trick from [Roystan's classic toon shader article](https://roystan.net/articles/toon-shader/).

![Step 8: a crisp thin rim highlight along the lit left edge](/images/lab/toon/toon-08-rim.webp)

Spin the 3D sphere below and play with `_RimPower` in the live GLSL embed to watch the crisp specular dot and light-aligned rim interact:

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="2"></div>

## Step 9: draw outlines with an inverted hull

There are two classic ways to draw toon outlines: full-screen post-processing (edge detection over depth and normals) or an **inverted hull** (rendering a slightly inflated, inside-out copy of the mesh in a solid dark color). I prefer the inverted hull here because you get per-material control: black outlines on characters, red outlines on a boss, and zero outlines on the floor so the scene doesn't turn into visual noise.

The outline pass sets `Cull Front` so only the back faces of the inflated shell get drawn. Everything behind the mesh is occluded by the mesh itself, leaving just the extruded rim peeking out around the silhouette.

```hlsl
Pass
{
    Name "Outline"
    Tags { "LightMode" = "SRPDefaultUnlit" }
    Cull Front

    HLSLPROGRAM
    #pragma vertex OutlineVertex
    #pragma fragment OutlineFragment
    #include "BillToonOutlinePass.hlsl"
    ENDHLSL
}
```

Setting `LightMode` to `SRPDefaultUnlit` tells URP to automatically draw this extra pass right alongside the main pass, with no custom Renderer Feature needed.

The first instinct for an outline is to push vertices along their object-space normals: `positionOS + normalOS * width`. Try that and you'll immediately notice the outline gets massive up close and vanishes at a distance. To keep a consistent pixel width regardless of camera distance, we extrude in clip space instead:

```hlsl
float4 OutlineVertex(OutlineAttributes input) : SV_POSITION
{
    float4 positionCS = TransformObjectToHClip(input.positionOS.xyz);
    float3 normalCS = TransformWorldToHClipDir(TransformObjectToWorldNormal(input.normalOS));

    // Clip space spans 2 units across the screen: 1 pixel = 2 / resolution.
    float2 offset = normalize(normalCS.xy) * _OutlineWidth * 2.0 / _ScaledScreenParams.xy;
    positionCS.xy += offset * positionCS.w;
    return positionCS;
}
```

Multiplying by `positionCS.w` cancels out the perspective divide that happens later in the pipeline, locking the outline to a steady pixel thickness at any distance.

On a sphere this looks super smooth. Drop a Cube next to it, though, and things fall apart immediately:

![Left: outline extruded along raw mesh normals splits open at the corners. Right: outline extruded along smoothed normals wraps seamlessly](/images/lab/toon/toon-outline-compare.webp)

Because a cube has hard edges, every corner is actually three overlapping vertices, each carrying its own face's normal. Pushing them outward sends the three faces in three different directions and tears the outline wide open at every corner (left image). The fix is to average (smooth) the normals of all vertices sharing the same position, store that smoothed normal in UV3, and read UV3 in the outline pass.

I wrote a small `AssetPostprocessor` so Unity bakes those smoothed normals automatically whenever a model is imported:

**Editor/SmoothNormalBaker.cs**

```csharp
using System.Collections.Generic;
using UnityEditor;
using UnityEngine;

public class SmoothNormalBaker : AssetPostprocessor
{
    void OnPostprocessModel(GameObject root)
    {
        foreach (var filter in root.GetComponentsInChildren<MeshFilter>())
            Bake(filter.sharedMesh);
        foreach (var skinned in root.GetComponentsInChildren<SkinnedMeshRenderer>())
            Bake(skinned.sharedMesh);
    }

    public static void Bake(Mesh mesh)
    {
        if (mesh == null) return;
        var vertices = mesh.vertices;
        var normals = mesh.normals;
        if (normals == null || normals.Length != vertices.Length) return;

        var sums = new Dictionary<Vector3Int, Vector3>();
        Vector3Int Key(Vector3 v) => Vector3Int.RoundToInt(v * 10000f);
        for (int i = 0; i < vertices.Length; i++)
        {
            sums.TryGetValue(Key(vertices[i]), out var sum);
            sums[Key(vertices[i])] = sum + normals[i];
        }

        var smooth = new Vector3[vertices.Length];
        for (int i = 0; i < vertices.Length; i++)
            smooth[i] = sums[Key(vertices[i])].normalized;
        mesh.SetUVs(3, smooth);
    }
}
```

In the shader, the outline pass prefers UV3 and falls back to the regular mesh normal if UV3 is empty:

```hlsl
struct OutlineAttributes
{
    float4 positionOS     : POSITION;
    float3 normalOS       : NORMAL;
    float3 smoothNormalOS : TEXCOORD3;
};

float3 normalOS = dot(input.smoothNormalOS, input.smoothNormalOS) > 0.01 ? input.smoothNormalOS : input.normalOS;
```

Quick heads-up on a trap I walked right into while making this post: Unity's built-in Sphere and Cube primitives **don't have a UV3 channel**, so reading `TEXCOORD3` can return garbage values instead of zero. I stared at a sphere with broken outline chunks for way too long before running `SmoothNormalBaker.Bake` on the primitive mesh too. If you use primitives or procedural meshes, remember to bake them as well.

![Step 9: both the sphere and the cube now have clean, unbroken outlines](/images/lab/toon/toon-09b-outlinesmoothnormals.webp)

Here is the complete 3D GLSL demo with the Inverted Hull Outline pass included. Drag to rotate and tweak `_OutlineWidth` to see it in action:

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="3"></div>

## Two easy-to-forget passes: DepthOnly and DepthNormals

By Step 9 the shader looks completely done on screen, which is exactly why it's so easy to forget two invisible passes. Whenever your project uses SSAO or shaders that sample the depth buffer (like stylized water), URP runs the `DepthNormals` pass first to build the scene depth texture. Leave it out and your objects become completely invisible to depth-based effects.

I once burned an entire afternoon debugging a water shader, only to realize the underwater rocks were using an old toon shader with no `DepthNormals` pass, making the water read uniform depth everywhere. Dropping this pass in fixes it cleanly:

```hlsl
Pass
{
    Name "DepthNormals"
    Tags { "LightMode" = "DepthNormals" }
    ZWrite On

    HLSLPROGRAM
    #pragma vertex DepthVertex
    #pragma fragment DepthNormalsFragment
    #pragma multi_compile_fragment _ _GBUFFER_NORMALS_OCT
    #include "../Common/BillUtilityPasses.hlsl"
    ENDHLSL
}
```

`DepthOnly` follows the exact same pattern, just writing depth without normals. Both fragment functions are already included inside `BillUtilityPasses.hlsl` in the download ZIP.

## Taking it to the full map!

In the finished shader, I wrapped the lighting math into a reusable `ToonLighting(light, ...)` function, called it for the main light, and looped over additional lights. Because Forward+ iterates additional lights by screen-space cluster, the loop looks like this:

```hlsl
#if defined(_ADDITIONAL_LIGHTS)
    InputData inputData = (InputData)0;
    inputData.positionWS = input.positionWS;
    inputData.normalizedScreenSpaceUV = screenUV;
    uint lightCount = GetAdditionalLightsCount();

    #if USE_CLUSTER_LIGHT_LOOP
    for (uint lightIndex = 0; lightIndex < min(URP_FP_DIRECTIONAL_LIGHTS_COUNT, MAX_VISIBLE_LIGHTS); lightIndex++)
    {
        Light light = GetAdditionalLight(lightIndex, input.positionWS, half4(1, 1, 1, 1));
        color += ToonLighting(light, baseColor.rgb, normalWS, viewDirWS);
    }
    #endif

    LIGHT_LOOP_BEGIN(lightCount)
        Light light = GetAdditionalLight(lightIndex, input.positionWS, half4(1, 1, 1, 1));
        color += ToonLighting(light, baseColor.rgb, normalWS, viewDirWS);
    LIGHT_LOOP_END
#endif
```

`LIGHT_LOOP_BEGIN` is URP's built-in macro: under Forward+ it automatically loops over the current cluster's lights, and under classic Forward it compiles down to a standard `for` loop. Just make sure you fill in `positionWS` and `normalizedScreenSpaceUV` on `inputData` so the cluster lookup works.

The finished version in the ZIP also includes alpha clipping for foliage, an emission map, SSAO, and fog. Each one is only a few extra lines, so grab the package and pop it open to inspect everything in context.

![Toon shader on the prototype map](/images/lab/shaders/toon-map-still.webp)

The demo map uses prototype grid textures where each big square is exactly 1 meter. Every block's UVs are scaled in world meters during mesh creation so resizing blocks never stretches the grid. The rocks, cacti, and trees all run on this exact same shader with different base maps; for leaves, we just enable alpha clip, turn off outlines, and render double-sided.

And that wraps up our toon shader! Grab the ZIP below, swap in a few different ramps to find the vibe you like, and I'll catch you in the stylized water post next!

## Files and textures in this post

**[bill-toon-urp.zip](/downloads/shaders/bill-toon-urp.zip)** (49 KB). Unzip and drop the entire `BillShaderLab` folder straight into `Assets`. All `.meta` files are included, so every material and texture wires itself up automatically with zero manual re-linking.

| Folder | Contents |
| --- | --- |
| `Shaders/Toon` | Full `Bill/Toon` shader plus its 3 HLSL files: input, forward pass, and outline pass |
| `Shaders/Common` | Shared ShadowCaster, DepthOnly, and DepthNormals passes |
| `Shaders/Tutorial/Toon` | Separate shaders for every step from `01 Unlit` to `09b Outline Smooth Normals` so you can compare side by side |
| `Editor` | `SmoothNormalBaker.cs` to auto-bake smooth normals into UV3 on model import |
| `Materials` | `Toon_Studio` for the sphere plus 5 prototype map materials |

If you'd rather grab individual files, here they are. The folder in parentheses is relative to `BillShaderLab`; keep the folder layout intact so relative `#include` paths resolve properly:

- **Complete shader** (`Shaders/Toon`): [BillToon.shader](/downloads/shaders/files/toon/BillToon.shader) (5 KB), [BillToonInput.hlsl](/downloads/shaders/files/toon/BillToonInput.hlsl) (1 KB), [BillToonForwardPass.hlsl](/downloads/shaders/files/toon/BillToonForwardPass.hlsl) (4 KB), [BillToonOutlinePass.hlsl](/downloads/shaders/files/toon/BillToonOutlinePass.hlsl) (2 KB)
- **Shared passes** (`Shaders/Common`): [BillUtilityPasses.hlsl](/downloads/shaders/files/toon/BillUtilityPasses.hlsl) (3 KB)
- **Editor script** (`Editor`): [SmoothNormalBaker.cs](/downloads/shaders/files/toon/SmoothNormalBaker.cs) (1 KB)
- **Step-by-step shaders** (`Shaders/Tutorial/Toon`): [ToonTutorialPass.hlsl](/downloads/shaders/files/toon/ToonTutorialPass.hlsl) (3 KB), [ToonTutorialOutline.hlsl](/downloads/shaders/files/toon/ToonTutorialOutline.hlsl) (1 KB), [Toon_01_Unlit.shader](/downloads/shaders/files/toon/Toon_01_Unlit.shader) (2 KB), [Toon_02_Lambert.shader](/downloads/shaders/files/toon/Toon_02_Lambert.shader) (2 KB), [Toon_03_TwoTone.shader](/downloads/shaders/files/toon/Toon_03_TwoTone.shader) (2 KB), [Toon_04_Ramp.shader](/downloads/shaders/files/toon/Toon_04_Ramp.shader) (2 KB), [Toon_05_Shadows.shader](/downloads/shaders/files/toon/Toon_05_Shadows.shader) (3 KB), [Toon_06_Ambient.shader](/downloads/shaders/files/toon/Toon_06_Ambient.shader) (3 KB), [Toon_07_Specular.shader](/downloads/shaders/files/toon/Toon_07_Specular.shader) (3 KB), [Toon_08_Rim.shader](/downloads/shaders/files/toon/Toon_08_Rim.shader) (3 KB), [Toon_09a_OutlineMeshNormals.shader](/downloads/shaders/files/toon/Toon_09a_OutlineMeshNormals.shader) (3 KB), [Toon_09b_OutlineSmoothNormals.shader](/downloads/shaders/files/toon/Toon_09b_OutlineSmoothNormals.shader) (3 KB)

Textures used in this post (click any name to download the original image):

| Preview | Texture | Description |
| --- | --- | --- |
| ![Two-tone ramp](/downloads/shaders/textures/toon/Ramp_TwoTone.png) | [Ramp_TwoTone](/downloads/shaders/textures/toon/Ramp_TwoTone.png) | Ramp used for the sphere and map: light purple shadow, white lit side |
| ![Three-tone ramp](/downloads/shaders/textures/toon/Ramp_ThreeTone.png) | [Ramp_ThreeTone](/downloads/shaders/textures/toon/Ramp_ThreeTone.png) | Adds a midtone band between shadow and light |
| ![Warm ramp](/downloads/shaders/textures/toon/Ramp_Warm.png) | [Ramp_Warm](/downloads/shaders/textures/toon/Ramp_Warm.png) | Dusty rose shadow, warm cream lit side |
| ![Dark prototype grid](/downloads/shaders/textures/toon/Proto_Dark.png) | [Proto_Dark](/downloads/shaders/textures/toon/Proto_Dark.png) | Back and side walls |
| ![Light prototype grid](/downloads/shaders/textures/toon/Proto_Light.png) | [Proto_Light](/downloads/shaders/textures/toon/Proto_Light.png) | Map floor |
| ![Orange prototype grid](/downloads/shaders/textures/toon/Proto_Orange.png) | [Proto_Orange](/downloads/shaders/textures/toon/Proto_Orange.png) | Stairs and both wooden crates |
| ![Teal prototype grid](/downloads/shaders/textures/toon/Proto_Teal.png) | [Proto_Teal](/downloads/shaders/textures/toon/Proto_Teal.png) | Platforms and ramp |
| ![Purple prototype grid](/downloads/shaders/textures/toon/Proto_Purple.png) | [Proto_Purple](/downloads/shaders/textures/toon/Proto_Purple.png) | Pillars |

Quick reminder on import settings: for Ramps use **Wrap Mode: Clamp**, turn off **Generate Mip Maps**, and set **Compression: None**; for Prototype grids use **Wrap Mode: Repeat** so tiles connect seamlessly.

## References

- [Roystan: Toon Shader](https://roystan.net/articles/toon-shader/), inspiration for light-aligned rim lighting and hard-edged specular.
- [Catlike Coding: Rendering, Part 4](https://catlikecoding.com/unity/tutorials/rendering/part-4/), solid fundamentals on Lambert and Blinn-Phong.
- [Alexander Ameye: 5 ways to draw an outline](https://alexanderameye.github.io/notes/rendering-outlines/), comparison of outline approaches.
- [Minions Art](https://minionsart.github.io/tutorials/), endless inspiration for stylized art and toon tricks.
- [Unity: URP Shader Structure](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/writing-shaders-urp-basic-unlit-structure.html).

The characters, trees, and rocks in the screenshots are Asset Store assets (Monsters Ultimate Pack, LuxArt's Stylized Vegetation, Low Poly Desert) used only for illustration, so they aren't bundled in the ZIP.
