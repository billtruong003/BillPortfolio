---
title: "Shmup #10: Event-Driven SFX, Hit Flash Shader, Particles, and Camera Shake"
date: "2026-09-23"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-10-audio-juice
series: "shmup"
order: 10
excerpt: "Wire gameplay events to 2D SFX, a URP SpriteFlash shader with MaterialPropertyBlock, pooled explosions, and CameraRig shake."
coverImage: "/images/posts/unity-shmup/10/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Map events to feedback without changing gameplay logic

Welcome to the fun one! Right now the game plays well, sure, but it's completely silent and hits feel a little flat. Today we bring it to life without changing a single damage or wave number.

Save the scene as `SEU_10_Juice`. We'll bolt on four decoupled presentation layers (audio, hit flash, pooled explosions, and camera shake) so you can hear shots, see impacts, register kills, and really feel ship hits. Build and test one stage at a time:

| Event | Sound | Visual | Camera |
|---|---|---|---|
| `Fired` | Soft laser | Projectile | None |
| `Enemy.Damaged` | Optional | 0.08 s white flash | None |
| `Enemy.Killed` | Explosion | Pooled particle burst | Light shake |
| `Player.Damaged` | Impact hit | Ship flash | Stronger shake |
| `Collected` | Pickup chime | Shield visual if applicable | None |
| `GameOver` | Ending sting | Game Over panel | None |

Gameplay scripts only raise events; listeners drive presentation. Disabling every listener leaves gameplay rules 100% intact.

## Stage 1: 2D audio via GameSfx

Add five clips under `Audio/SFX` (`Laser`, `Explosion`, `Hit`, `Pickup`, `GameOver`) from your own library or [Kenney Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds).

Overwrite `PlayerShooting` and `PlayerPowerups` with the lesson 10 versions (adding `Fired` and `Collected`). `Health.Damaged` already fires only on damage, so heals never play hit SFX.

**Assets/_ShootEmUp/Scripts/Audio/GameSfx.cs**

```csharp
using ShootEmUp.Combat;
using ShootEmUp.Core;
using ShootEmUp.Enemies;
using ShootEmUp.FX;
using ShootEmUp.Player;
using UnityEngine;

namespace ShootEmUp.Audio
{
    [RequireComponent(typeof(AudioSource))]
    public sealed class GameSfx : MonoBehaviour
    {
        [Header("Sources")]
        [SerializeField] private PlayerShooting playerShooting;
        [SerializeField] private PlayerPowerups playerPowerups;
        [SerializeField] private Health playerHealth;
        [SerializeField] private GameSession session;
        [SerializeField] private CameraShake cameraShake;

        [Header("Clips")]
        [SerializeField] private AudioClip laser;
        [SerializeField] private AudioClip explosion;
        [SerializeField] private AudioClip hit;
        [SerializeField] private AudioClip pickup;
        [SerializeField] private AudioClip gameOver;

        [Header("Mix")]
        [SerializeField, Range(0f, 1f)] private float laserVolume = 0.35f;

        private AudioSource source;

        private void Awake()
        {
            source = GetComponent<AudioSource>();
        }

        private void OnEnable()
        {
            playerShooting.Fired += OnFired;
            playerPowerups.Collected += OnCollected;
            playerHealth.Damaged += OnPlayerHealthChanged;
            session.GameOver += OnGameOver;
            Enemy.Killed += OnEnemyKilled;
        }

        private void OnDisable()
        {
            playerShooting.Fired -= OnFired;
            playerPowerups.Collected -= OnCollected;
            playerHealth.Damaged -= OnPlayerHealthChanged;
            session.GameOver -= OnGameOver;
            Enemy.Killed -= OnEnemyKilled;
        }

        private void OnFired() => source.PlayOneShot(laser, laserVolume);
        private void OnCollected(Data.PickupData _) => source.PlayOneShot(pickup);
        private void OnGameOver() => source.PlayOneShot(gameOver);

        private void OnEnemyKilled(Enemy _)
        {
            source.PlayOneShot(explosion, 0.8f);
            if (cameraShake != null) cameraShake.Shake(0.12f, 0.15f);
        }

        private void OnPlayerHealthChanged(Health h)
        {
            if (!isActiveAndEnabled) return;

            source.PlayOneShot(hit);
            if (cameraShake != null) cameraShake.Shake();
        }
    }
}
```

`PlayOneShot` overlaps rapid SFX on a single `AudioSource` without cutting off active clips. Trust me, keep `laserVolume` down around `0.35`: full-volume rapid fire gets tiring fast and drowns out the player-hit warning.

Create an Empty named **`GameSfx`**, add an `AudioSource` (**Play On Awake = false**, **Spatial Blend = 0** for 2D audio), and wire the five sources and clips (leave `Camera Shake` empty until stage 4):

![GameSfx before wiring five sources and five clips](/images/posts/unity-shmup/10/juice_01_gamesfx-before.webp)

![GameSfx fully wired](/images/posts/unity-shmup/10/juice_02_gamesfx-after.webp)

Verify `Main Camera` has the only active `AudioListener` in the scene. Test every event in Play Mode; doubled audio means a duplicate `GameSfx` instance or double subscription.

## Stage 2: SpriteFlash shader and MaterialPropertyBlock

`SpriteFlash.shader` blends RGB toward `_FlashColor` via `_FlashAmount` while preserving alpha so the silhouette stays crisp. Create `Art/Shaders/SpriteFlash.shader`:

<details><summary>Full shader (open when creating the file)</summary>

**Assets/_ShootEmUp/Art/Shaders/SpriteFlash.shader**

```hlsl
// Sprite shader for URP 2D: same as Sprite-Unlit, plus a _FlashAmount that blends the sprite towards _FlashColor.
// Driven per-instance from HitFlash.cs through a MaterialPropertyBlock, so every enemy shares one material.
Shader "ShootEmUp/SpriteFlash"
{
    Properties
    {
        [MainTexture] _MainTex ("Sprite Texture", 2D) = "white" {}
        [MainColor] _Color ("Tint", Color) = (1,1,1,1)
        _FlashColor ("Flash Color", Color) = (1,1,1,1)
        _FlashAmount ("Flash Amount", Range(0, 1)) = 0
    }

    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "IgnoreProjector"="True" "PreviewType"="Plane" }
        Cull Off
        Lighting Off
        ZWrite Off
        Blend One OneMinusSrcAlpha

        Pass
        {
            Name "Unlit"
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes
            {
                float3 positionOS : POSITION;
                float4 color      : COLOR;
                float2 uv         : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float4 color      : COLOR;
                float2 uv         : TEXCOORD0;
            };

            TEXTURE2D(_MainTex);
            SAMPLER(sampler_MainTex);

            CBUFFER_START(UnityPerMaterial)
                float4 _MainTex_ST;
                half4 _Color;
                half4 _FlashColor;
                half  _FlashAmount;
            CBUFFER_END

            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionCS = TransformObjectToHClip(v.positionOS);
                o.uv = TRANSFORM_TEX(v.uv, _MainTex);
                o.color = v.color * _Color;
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, i.uv) * i.color;
                // lerp towards the flash colour but keep the sprite's alpha so the silhouette stays
                tex.rgb = lerp(tex.rgb, _FlashColor.rgb, _FlashAmount);
                tex.rgb *= tex.a; // premultiplied alpha, matches Blend One OneMinusSrcAlpha
                return tex;
            }
            ENDHLSL
        }
    }
    Fallback "Universal Render Pipeline/2D/Sprite-Unlit-Default"
}
```

</details>

In `frag`, blend RGB first and premultiply by `tex.a` **once** to match `Blend One OneMinusSrcAlpha` without darkening semi-transparent sprite edges.

Create **`Mat_SpriteFlash`** using `ShootEmUp/SpriteFlash` (**Flash Amount = 0**), assign it to `Player` and the enemy prefab's `SpriteRenderer`, and attach `HitFlash` to both:

![The Mat_SpriteFlash material](/images/posts/unity-shmup/10/juice_03_material.webp)

**Assets/_ShootEmUp/Scripts/FX/HitFlash.cs**

```csharp
using System.Collections;
using ShootEmUp.Combat;
using UnityEngine;

namespace ShootEmUp.FX
{
    [RequireComponent(typeof(SpriteRenderer), typeof(Health))]
    public sealed class HitFlash : MonoBehaviour
    {
        private static readonly int FlashAmount = Shader.PropertyToID("_FlashAmount");

        [SerializeField, Min(0.01f)] private float duration = 0.08f;

        private SpriteRenderer spriteRenderer;
        private Health health;
        private MaterialPropertyBlock block;
        private Coroutine routine;

        private void Awake()
        {
            spriteRenderer = GetComponent<SpriteRenderer>();
            health = GetComponent<Health>();
            block = new MaterialPropertyBlock();
            health.Damaged += OnHealthChanged;
        }

        private void OnDestroy()
        {
            health.Damaged -= OnHealthChanged;
        }

        private void OnEnable()
        {
            SetFlash(0f);
        }

        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            routine = null;
            SetFlash(0f);
        }

        private void OnHealthChanged(Health h)
        {
            if (!isActiveAndEnabled) return;

            if (routine != null) StopCoroutine(routine);
            routine = StartCoroutine(Flash());
        }

        private IEnumerator Flash()
        {
            SetFlash(1f);
            yield return new WaitForSeconds(duration);
            SetFlash(0f);
            routine = null;
        }

        private void SetFlash(float amount)
        {
            spriteRenderer.GetPropertyBlock(block);
            block.SetFloat(FlashAmount, amount);
            spriteRenderer.SetPropertyBlock(block);
        }
    }
}
```

Using `MaterialPropertyBlock` instead of `spriteRenderer.material` sets `_FlashAmount` per renderer without silently cloning a new material for every enemy. And resetting `SetFlash(0f)` in both `OnEnable` and `OnDisable` prevents that goofy pooling bug where an enemy killed mid-flash respawns stuck solid white.

![A flash frame on an enemy that just took a hit](/images/posts/unity-shmup/10/juice_04_enemy-prefab-hitflash.webp)

![The white flash lasting 0.08 seconds](/images/posts/unity-shmup/10/juice_05_flash-frame.webp)

Verify on a 2 HP enemy: hit 1 flashes white; hit 2 kills it (signaled by stage 3's explosion). Blocked hits under a shield emit no `Damaged` event and do not flash.

## Stage 3: pooled particle explosions

Create **`FX_Explosion`** with a `ParticleSystem`:

| Module | Configuration |
|---|---|
| Main | Duration `0.5`, Looping `false`, Play On Awake `false` |
| Main | Lifetime `0.35–0.7`, Speed `2.5–6`, Size `0.25–0.55` |
| Main | Simulation Space `World`, Stop Action `Callback` |
| Emission | Rate `0`, Burst at `0`, Count `22` |
| Shape | Circle, Radius `0.15` |
| Size over Lifetime | Ramp `1 → 0` |
| Color over Lifetime | Yellow/orange, alpha `1 → 0` |
| Renderer | Sorting Layer `FX`, Transparent Unlit particle material |

![The FX_Explosion ParticleSystem](/images/posts/unity-shmup/10/juice_06_particle-inspector.webp)

Set **Simulation Space = World** so particles stay at the kill site rather than tracking a recycled pool object, and **Stop Action = Callback** so `OnParticleSystemStopped` triggers pool release. Build the material with **Universal Render Pipeline/Particles/Unlit** (Transparent) and preview it in Scene view before scripting.

Attach `PooledObject` and `PooledParticle`, then save as a prefab:

**Assets/_ShootEmUp/Scripts/FX/PooledParticle.cs**

```csharp
using BillLab.Common.Pooling;
using UnityEngine;

namespace ShootEmUp.FX
{
    [RequireComponent(typeof(ParticleSystem), typeof(PooledObject))]
    public sealed class PooledParticle : MonoBehaviour
    {
        private ParticleSystem system;
        private PooledObject pooled;

        private void Awake()
        {
            system = GetComponent<ParticleSystem>();
            pooled = GetComponent<PooledObject>();
        }

        private void OnEnable()
        {
            system.Play(true);
        }

        private void OnParticleSystemStopped()
        {
            pooled.Release();
        }
    }
}
```

Create **`ExplosionPool`** (`Prefab = FX_Explosion`, `Prewarm = 8`, `Max Size = 30`), attach `ExplosionOnKill` (from the lesson 10 package) to a scene object, and wire the pool. Because `PrefabPool.Get` positions the GameObject before enabling it, bursts always spawn at the new death position.

![An explosion at the position of a dead enemy](/images/posts/unity-shmup/10/juice_07_explosion-frame.webp)

Confirm each explosion returns to inactive after playing and replays cleanly on subsequent kills.

## Stage 4: CameraRig and CameraShake

Shaking `Main Camera` directly shifts `ScreenBounds`, causing player clamp bounds and spawn bounds to jitter on every hit (remember back in lesson 2 when I mentioned we'd add a camera rig later? This is why). Create an Empty named **`CameraRig`** at `(0, 0, 0)`, parent `Main Camera` under it at local `(0, 0, −10)`, and overwrite `PlayerMovement` and `ScreenBounds` with the lesson 10 package versions so gameplay coordinates read from `CameraRig`.

Attach `CameraShake` to **`Main Camera`** (not the rig):

**Assets/_ShootEmUp/Scripts/FX/CameraShake.cs**

```csharp
using System.Collections;
using UnityEngine;

namespace ShootEmUp.FX
{
    public sealed class CameraShake : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float defaultStrength = 0.25f;
        [SerializeField, Min(0.01f)] private float defaultDuration = 0.2f;

        private Vector3 restPosition;
        private Coroutine routine;

        private void OnEnable()
        {
            restPosition = transform.localPosition;
        }

        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            transform.localPosition = restPosition;
        }

        public void Shake() => Shake(defaultStrength, defaultDuration);

        public void Shake(float strength, float duration)
        {
            if (routine != null) StopCoroutine(routine);
            routine = StartCoroutine(Run(strength, duration));
        }

        private IEnumerator Run(float strength, float duration)
        {
            var elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                var falloff = 1f - elapsed / duration;
                transform.localPosition = restPosition + (Vector3)(Random.insideUnitCircle * (strength * falloff));
                yield return null;
            }
            transform.localPosition = restPosition;
            routine = null;
        }
    }
}
```

Linear `falloff` (`1 → 0`) gives a punchy impact decay, `StopCoroutine` prevents overlapping shakes from stacking, and `OnDisable` always restores `restPosition`.

Wire `CameraShake` into `GameSfx`. Enemy kills trigger a light shake `(0.12, 0.15)`, while player damage uses the stronger default `(0.25, 0.2)`.

## Full verification pass

Play a complete run through Game Over and Restart and confirm five invariants:
1. Healing pickups never trigger hit SFX or flash.
2. Recycled enemies never spawn mid-flash.
3. Explosions spawn at each enemy's exact death position.
4. `Main Camera` returns cleanly to `(0, 0, −10)` after every shake.
5. Player movement bounds stay rock-steady during screen shake.

![A run with sound, flash, explosions, and shake all active](/images/posts/unity-shmup/10/juice_08_juice.webp)

Disabling `GameSfx`, `HitFlash`, and `ExplosionOnKill` should revert presentation back to lesson 9 with zero gameplay regressions.

Throw on headphones, play a full run, and enjoy the night-and-day difference. That's the entire game built! Save `SEU_10_Juice`, and let's ship it to the browser in our final lesson.

## Source for this stage

[Download the lesson 10 scripts](/downloads/shmup/lesson-10.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #11](/lab/unity-shmup-11-build-webgl-en).
