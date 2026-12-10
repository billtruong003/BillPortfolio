---
title: "Dissolve Shader for Unity URP, Part 2: Directional, Radial Outward, and Shrinking Inward"
date: "2026-09-27"
lang: en
translationKey: shader-dissolve-shapes-urp
series: "shader"
order: 4
excerpt: "Hey everyone, welcome back to Part 2 of our dissolve series. Today we give dissolve clear storytelling shapes: sweeping from the feet up like a teleport, burning outward from a hit point, shrinking inward from the edges, plus a script that auto-measures bounds for you."
coverImage: "/images/lab/shaders/dissolve-shapes-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Dissolve"]
published: true
featured: false
---

![Three Burrows dissolving side by side: left sweeping feet-to-head in blue, middle burning outward from the chest, right shrinking inward in purple](/images/lab/shaders/dissolve-shapes.webp)

Hey everyone, welcome back to the dissolve series! In [Part 1](/lab/shader-dissolve-urp-en), we nailed the core foundation: every surface point got a vanish time `t` sampled from noise, causing Burrow to flake away evenly across his body. It looks cool, sure, yet inside a real game random holes don't tell the player WHY something is disappearing. Good gameplay VFX tells a story in a split second:

- A **teleporting** character dissolves from feet to head, like a beam of light sweeping upward.
- A monster **hit by a fireball** burns outward from the exact spot the projectile struck.
- An object being **drained of energy** shrinks inward from its outer limbs toward its core.

The beauty of our Part 1 architecture is that all three effects differ in one single place: where `t` comes from. All the clipping, glowing edges, inner shell, and shadow syncing stay completely untouched.

**Download the source:** same [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip) package from Part 1, everything for this post is already packed inside.

Alright, let's jump right into Step 1!

## Step 1: adding height to noise

Almost everyone's first instinct for a bottom-to-top dissolve is simple: take the point's world height, add some noise to rough up the edge, and subtract `_DissolveAmount`.

```hlsl
float height = TransformObjectToWorld(input.restPositionOS).y;
half t = height + DissolveNoise(DissolveSpace(input.restPositionOS), input.restNormalOS) - _DissolveAmount;
clip(t);
```

Push the Amount slider all the way to `1` and watch what happens:

![Step 1: even with Amount maxed out at 1, only Burrow's feet vanished while his upper body is still standing there](/images/lab/dissolve/dissolve-p2-01-naive.webp)

Yeah, something is clearly broken here! Burrow is about 1.2 meters tall. Add remapped noise (`0` to `1`) and `t` now spans from `0` to `2.2`, while our slider tops out at `1`. So Burrow's upper half just sits there refusing to vanish no matter how hard you drag.

Some folks patch this by widening the slider range to `2.2`. That works for about five minutes until you put the shader on a 5-meter-tall tree and have to hunt for a new magic number all over again. The real rule is simple: `t` must ALWAYS stay strictly within `0` to `1`, regardless of how tall the object is or how strong the noise is, so Amount `0` to `1` always means "completely intact to completely gone".

## Step 2: build a clean 0-to-1 gradient

To normalize height into `0` to `1`, we need to know where the object starts and ends along our chosen direction. Let's call those two endpoints `min` and `max`, stored in `_DissolveRange.x` and `_DissolveRange.y`:

```hlsl
float along = dot(TransformObjectToWorld(positionOS), normalize(_DissolveDirection.xyz));
half shape = saturate((along - _DissolveRange.x) / max(_DissolveRange.y - _DissolveRange.x, 1e-4));
```

Taking `dot` with the direction vector projects each point onto that axis. With direction `(0, 1, 0)`, `along` is just world Y height. With `(1, 0, 0)`, the object sweeps away from left to right. Subtract `min` and divide by the span, and the lowest point hits `0` while the highest point hits `1`.

Notice we compute this gradient in **world space**, unlike Part 1's noise which stayed in object space. Noise needs to cling to the mesh so the pattern doesn't swim when the character runs around. A teleport beam, on the other hand, belongs to the world: whether the character is standing, lying down, or mid-flip, the beam still sweeps cleanly from ground to sky.

Let's test the pure gradient without any noise first to verify the bounds:

![Step 2: razor-flat horizontal slice with a thick glowing belt around Burrow's chest](/images/lab/dissolve/dissolve-p2-02-gradient.webp)

The gradient is spot-on: at Amount `0.5`, Burrow is sliced cleanly right at the halfway mark. Notice the glowing edge looks like a thick belt right now. That's because `_EdgeWidth` is measured in `t` units, and since `t` is currently pure normalized height, an edge width of `0.1` spans 10% of his entire height. With pure noise, `t` changes rapidly across the surface so the edge stays thin; with a smooth gradient, `t` changes slowly so the band widens. Once we blend noise back in next step, that band breaks up naturally.

## Step 3: blend noise into the gradient

In [Cyanilux's dissolve breakdown](https://www.cyanilux.com/tutorials/dissolve-shader-breakdown/), the gradient and noise are added together and then remapped back to `0..1`. That works well, except every time you tweak noise strength you also have to recalculate the remap range. Instead, we can just use `lerp`:

```hlsl
return lerp(shape, noise, _NoiseStrength);
```

Because both `shape` and `noise` are already guaranteed to sit inside `0..1`, `lerp` between them is guaranteed to stay inside `0..1` for ANY `_NoiseStrength`. Zero extra remapping, zero dead zones on the slider. `_NoiseStrength` at `0` gives a pure smooth gradient, `1` gives pure Part 1 noise, and anything in between blends smoothly.

![Noise Strength at 0.12, 0.3, and 0.7 all at Amount 0.5: moving from nearly flat, to nicely jagged, to scattered holes all over](/images/lab/dissolve/dissolve-p2-strength-compare.webp)

I like `0.3` for a teleport effect: it still clearly reads as sweeping upward while breaking up the seam enough that it doesn't look like a laser scanner. Higher noise values widen the jagged transition band without losing the overall direction.

Our `DissolveTime` function from Part 1 now branches cleanly by shape:

**Shaders/Dissolve/BillDissolveCore.hlsl**

```hlsl
half DissolveTime(float3 positionOS, half3 normalOS)
{
    float3 p = DissolveSpace(positionOS);
    half noise = DissolveNoise(p, normalOS);

#if defined(_SHAPE_DIRECTION)
    float along = dot(TransformObjectToWorld(positionOS), normalize(_DissolveDirection.xyz));
    half shape = saturate((along - _DissolveRange.x) / max(_DissolveRange.y - _DissolveRange.x, 1e-4));
#elif defined(_SHAPE_SPHERE)
    float3 positionWS = TransformObjectToWorld(positionOS);
    half shape = saturate(distance(positionWS, _SphereCenter.xyz) / max(_SphereRadius, 1e-4));
    shape = _SphereInvert > 0.5h ? 1.0h - shape : shape;
#else
    half shape = noise;
#endif

    return lerp(shape, noise, _NoiseStrength);
}
```

We pick the shape using a shader keyword. In `Properties`:

```hlsl
[KeywordEnum(Noise, Direction, Sphere)] _Shape ("Shape", Float) = 0
```

And inside every pass:

```hlsl
#pragma shader_feature_local _SHAPE_NOISE _SHAPE_DIRECTION _SHAPE_SPHERE
```

`KeywordEnum` draws a nice dropdown in the Inspector and automatically toggles the matching `_SHAPE_` keyword.

![Inspector for Dissolve_Burrow_Direction material: Shape set to Direction, Noise Strength 0.3, glowing blue edge](/images/lab/dissolve/dissolve-p2-inspector-material.webp)

Using keywords instead of runtime `if` branches means each material compiles only the shape it actually uses without paying for the other two branches. And `shader_feature` (unlike `multi_compile`) only strips in variants actually used by your materials, keeping build sizes lean.

One super easy trap to avoid: remember to put that `#pragma` inside **every single pass**, including `ShadowCaster` and `DepthOnly`. Miss even one pass and that pass silently falls back to the default noise branch, leaving you with a character teleporting upward while their shadow randomly turns to Swiss cheese on the floor.

Orbit the 3D sphere below and slide `_Progress` to try out the upward planar sweep with noise right in your browser (same math as our HLSL snippet):

<div class="glsl-embed" data-demo="lab-dissolve-shapes" data-step="0"></div>

## Step 4: stop typing ranges by hand

`_DissolveRange` holds two numbers: `min` and `max`. Typing them manually into the material works for exactly one object standing in exactly one spot. Set Burrow on top of a 0.8-meter crate and watch it break immediately:

![Left: hardcoded range 0 to 1.2 leaves Burrow mostly untouched at Amount 0.5 while standing on a crate. Right: auto-measured range cuts cleanly at the halfway point](/images/lab/dissolve/dissolve-p2-crate-compare.webp)

That `0` to `1.2` range was only valid while Burrow stood on the floor. Up on the crate he spans `0.8` to `2.0`, shoving the gradient toward `1` and making the first half of the slider do nothing. Because our gradient is in world space, the range has to track the object's live position every frame.

To automate this cleanly, I wrote `DissolveShape`. My first attempt used `Renderer.bounds`, Unity's axis-aligned bounding box. Seemed smart at first, and it worked fine for directional sweeps, then completely blew up on the sphere shape in Step 5: the bounding box radius reached all the way out to the empty corners of the box. Since Burrow spreads his arms wide, his bounding box is mostly empty air, nearly doubling the calculated radius and leaving half the slider clipping thin air. So instead, we sample a few hundred vertices directly off the actual mesh:

**Scripts/DissolveShape.cs** (excerpt)

```csharp
public void Refit()
{
    var points = new List<Vector3>();
    var baked = new Mesh();
    foreach (var r in renderers)
    {
        Vector3[] vertices;
        Matrix4x4 toWorld;
        if (r is SkinnedMeshRenderer skinned)
        {
            skinned.BakeMesh(baked, true);
            vertices = baked.vertices;
            toWorld = Matrix4x4.TRS(r.transform.position, r.transform.rotation, Vector3.one);
        }
        else if (r.TryGetComponent<MeshFilter>(out var filter) && filter.sharedMesh != null)
        {
            vertices = filter.sharedMesh.vertices;
            toWorld = r.transform.localToWorldMatrix;
        }
        else continue;

        int stride = Mathf.Max(1, vertices.Length / Mathf.Max(1, samplePoints / renderers.Length));
        for (int i = 0; i < vertices.Length; i += stride)
            points.Add(transform.InverseTransformPoint(toWorld.MultiplyPoint3x4(vertices[i])));
    }
    // ... destroy temporary mesh ...
    localPoints = points.ToArray();
}
```

Characters use `SkinnedMeshRenderer`, whose base mesh lives in a T-pose rather than its animated pose. Calling `BakeMesh` snapshots the live pose. Passing `true` bakes the transform scale right into the vertices, so converting to world space only needs position and rotation.

We cache those sampled points in the object's own local space once. Then each frame, `LateUpdate` transforms them into world space and finds the exact tight range:

```csharp
for (int i = 0; i < localPoints.Length; i++)
{
    world[i] = transform.TransformPoint(localPoints[i]);
    float along = Vector3.Dot(world[i], dir);
    min = Mathf.Min(min, along);
    max = Mathf.Max(max, along);
    sum += world[i];
}
```

A couple hundred point transforms per frame is practically free, and wherever the object moves or rotates, its dissolve range stays locked tight. We push the results via `MaterialPropertyBlock`, just like Amount in Part 1.

The script also carries `[ExecuteAlways]` so you can scrub sliders right inside Edit Mode and see live feedback. If a character shifts into a wildly different pose (like a huge outstretched lunge), just call `Refit()` right before starting the dissolve. For typical idles or deaths, one snapshot is plenty.

![Step 4: sweeping upward from the feet with jagged edges and a cool teleport-blue glow](/images/lab/dissolve/dissolve-p2-03-direction.webp)

## Step 5: burning outward from a hit point

Our second shape is a sphere: `t` is simply the distance from each point to a center, divided by a radius.

```hlsl
float3 positionWS = TransformObjectToWorld(positionOS);
half shape = saturate(distance(positionWS, _SphereCenter.xyz) / max(_SphereRadius, 1e-4));
```

Points right at the center have `t` near `0` and vanish first; the farthest point has `t = 1` and vanishes last. I drew inspiration for this from [Harry Alisavakis's spherical mask dissolve](https://halisavakis.com/my-take-on-shaders-spherical-mask-dissolve/). That post uses a single global sphere for the whole scene; here each object gets its own center, and in Part 4 we'll come back to global scene-wide masks.

Our script computes the exact radius as the distance from the center to the farthest sampled mesh vertex, guaranteeing Amount `1` always finishes dissolving the entire object:

```csharp
Vector3 center = sphereCenter != null ? sphereCenter.position : sum / world.Length;
float radius = 0f;
foreach (var p in world) radius = Mathf.Max(radius, Vector3.Distance(center, p));
```

The center comes from any `Transform`. When a projectile hits an enemy, just spawn a child object at the hit position and hand it to `sphereCenter`:

```csharp
void OnHit(RaycastHit hit, DissolveShape shape)
{
    var point = new GameObject("HitPoint").transform;
    point.SetParent(shape.transform, true);
    point.position = hit.point;
    shape.sphereCenter = point;
    shape.Refit();
}
```

Parenting it to the enemy ensures that as the enemy staggers or topples over, the burning hole travels right along with the wound. If you stored a static world `hit.point` instead, the enemy would fall over while the hole stayed floating in midair.

In the demo scene, `HitPoint` is a child Transform parked right on Burrow's chest and dragged into the Sphere Center slot:

![Inspector for BurrowSphereOut: Property Ping Pong drives _DissolveAmount from 0 to 1 over 4 seconds, Dissolve Shape points Sphere Center at HitPoint with 512 Sample Points](/images/lab/dissolve/dissolve-p2-inspector-shape.webp)

![Step 5: a fiery hole opens straight out from Burrow's chest while the rest of him stays intact](/images/lab/dissolve/dissolve-p2-04-sphere-out.webp)

Rotate the 3D sphere below and slide `_Progress` to watch the spherical mask expand outward from an energy origin:

<div class="glsl-embed" data-demo="lab-dissolve-shapes" data-step="1"></div>

## Step 6: shrinking inward from the outside

Flip the gradient upside down and the entire order reverses: the farthest extremities vanish first while the core hangs on until the very end.

```hlsl
shape = _SphereInvert > 0.5h ? 1.0h - shape : shape;
```

I kept `_SphereInvert` as a plain float rather than a keyword because flipping a single subtraction is way cheaper than compiling another full shader variant. If you leave `sphereCenter` unassigned, the script automatically falls back to the centroid of the sampled points. This looks awesome for energy-drain effects or spirits collapsing inward into a tiny spark before vanishing.

![Step 6: Burrow's arms and outer edges dissolve first with a purple rim while his core remains](/images/lab/dissolve/dissolve-p2-05-sphere-in.webp)

Notice how the blue, orange, and purple effects at the top of the post are literally just different `_EdgeColor` and `_InsideColor` values across three materials. Color tells just as much of the story as shape: cool cyan instantly reads as sci-fi tech, bright orange reads as fire, and glowing purple screams arcane magic.

Beyond planes and spheres, you can also test a Box SDF cutout right in the 3D GLSL demo below (which sets the stage for our multi-shape scene masks in Part 4):

<div class="glsl-embed" data-demo="lab-dissolve-shapes" data-step="2"></div>

## What's next

And that wraps up Part 2! Grab the ZIP below, flip between Direction and Sphere, and mix up your edge colors to see how many distinct looks you can pull out of one shader. So far we've only clipped pixels while the mesh itself stays frozen in place. In [Part 3](/lab/shader-dissolve-vertex-urp-en), we'll drive vertex motion straight from the dissolve rim: puffing the shell outward right where it burns, and stretching the whole character into a funnel sucked straight into a portal point. See you there!

## Files in this post

Everything is inside [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip). Files relevant to Part 2:

- **Shaders** (`Shaders/Dissolve`): [BillDissolveCore.hlsl](/downloads/shaders/files/dissolve/BillDissolveCore.hlsl) (6 KB), [BillDissolve.shader](/downloads/shaders/files/dissolve/BillDissolve.shader) (6 KB)
- **Step-by-step shaders** (`Shaders/Tutorial/Dissolve`): [DissolveTutorialPass.hlsl](/downloads/shaders/files/dissolve/DissolveTutorialPass.hlsl) (3 KB), [Dissolve_07_HeightNaive.shader](/downloads/shaders/files/dissolve/Dissolve_07_HeightNaive.shader) (5 KB)
- **Scripts** (`Scripts`): [DissolveShape.cs](/downloads/shaders/files/dissolve/DissolveShape.cs) (5 KB)

We're still using Perlin_02 for noise; check import settings in [Part 1](/lab/shader-dissolve-urp-en#files-and-textures-in-this-post).

## References

- [Cyanilux: Dissolve Shader Breakdown](https://www.cyanilux.com/tutorials/dissolve-shader-breakdown/), height-based dissolve and keeping gradient plus noise properly normalized.
- [Harry Alisavakis: Spherical mask dissolve](https://halisavakis.com/my-take-on-shaders-spherical-mask-dissolve/), spherical masks and edge glow.
- [Unity: SkinnedMeshRenderer.BakeMesh](https://docs.unity3d.com/ScriptReference/SkinnedMeshRenderer.BakeMesh.html).

Burrow is an Asset Store asset (Monsters Ultimate Pack), used only for demonstration and not included in the ZIP.
