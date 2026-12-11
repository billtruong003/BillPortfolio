---
title: "Platformer #13: Shake, Flash, and Audio Without Touching Gameplay Code"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-13-juice
series: "platformer"
order: 13
excerpt: "Bolt on a feedback layer from the outside: listen to existing gameplay events to drive camera shake, SFX, sprite flashes, and invulnerability blinks. Turn it off and every gameplay rule still works, plus the Awake/OnEnable ordering bug that swallowed the first boss shake."
coverImage: "/images/posts/unity-platformer/13/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Game Feel", "Camera Shake", "Audio", "Tutorial"]
published: true
featured: false
---

By lesson 12, every single gameplay rule works great, yet the game still feels a bit dry and silent: stomping an enemy makes no sound, the boss slamming into a wall barely registers, and our 1.2 seconds of respawn grace are completely invisible. In lesson 13 we're adding the "juice" (camera shake, audio, sprite flash, and invulnerability blinking) in the cleanest way possible: **without modifying a single line of gameplay code from the previous 12 lessons**.

## Listen to events instead of wiring into gameplay

If you drop `GameFeel.OnStomp()` directly inside `PatrolEnemy.Die()` or `PlayerLife.Kill()`, your gameplay scripts immediately become tangled with presentation. Luckily, our scripts from lessons 8 through 12 already emit events (`Died`, `GraceUntil`, `GemChanged`, `BrokenEvent`, `Killed`, `HealthChanged`), so `GameFeel` just sits on the outside and listens:

![Diagram: on the left are gameplay scripts with their events (PlayerMotor with LastJumpAt and IsGrounded, PlayerLife with Died and GraceUntil, RoomState with GemChanged, enemies with Killed, BreakableBox with BrokenEvent, BossBrute with HealthChanged); in the middle is GameFeel strictly listening; on the right are CameraShake, AudioSource, SpriteFlash, and player sprite alpha](/images/posts/unity-platformer/13/event-flow.webp)

## Camera shake

### Two camera layers that never fight

Thanks to the two-layer rig we built in lesson 5, `CameraFollow` writes the **world position** of `CameraRoot` (clamped to the room), while `CameraShake` writes the **local position** of the child `Main Camera` and resets it to `(0, 0, 0)` when done. Neither script ever overwrites the other.

![Two-layer camera rig from lesson 5: CameraRoot follows the player, Main Camera is its child](/images/posts/unity-platformer/05/two-layers.webp)

### CameraShake

We can pull `Assets/_Common/Scripts/FX/CameraShake.cs` straight over from [Shmup #10](/lab/unity-shmup-10-audio-juice-en/) and attach it to `Main Camera` (make sure it goes on `Main Camera`, not `CameraRoot`!):

```csharp
using System.Collections;
using UnityEngine;

namespace BillLab.Common.FX
{
    public sealed class CameraShake : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float defaultStrength = 0.25f;
        [SerializeField, Min(0.01f)] private float defaultDuration = 0.2f;

        private Vector3 restPosition;
        private Coroutine routine;

        private void OnEnable() => restPosition = transform.localPosition;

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

Each frame, the camera offsets to a random point inside a circle of radius `strength × falloff`, decaying linearly to `0` over `duration` seconds. Because `Random.insideUnitCircle` picks any point inside the disc rather than on the rim, `strength` is the maximum possible offset while most individual frames stay smaller.

### Verifying shakeMargin = 0.35

Because `CameraShake` adds its offset on the child (outside `CameraRoot`'s room clamping), lesson 5 reserved `shakeMargin = 0.35` in `CameraFollow`. That margin sets our contract: `GameFeel` never shakes harder than `0.35` (our strongest shake here is `0.32`). Measured at the spawn corner `(6, 2)` where the camera is clamped on both axes:

| Shake strength | Max overshoot outside room bounds |
|---|---|
| `0.10`, `0.18`, `0.30`, `0.32` | `0.000` |
| `0.60` (over margin) | `0.105`, `0.068`, `0.013` across three runs |

An overshoot of `0.105` units is nearly 2 pixels (at 16 PPU), enough to flash a dark seam along the screen edge; staying below `0.35` keeps the room sealed tight.

## Color flash and invulnerability blink

### SpriteFlash

`HitFlash` from the shmup series has `[RequireComponent(typeof(Health))]` and `using ShootEmUp.Combat;`, so it can't move into `_Common`: the rule for `_Common` is zero back-references to any specific game (`CameraShake` could move because it doesn't care who calls it). Write a new `Assets/_Platformer/Scripts/Common/SpriteFlash.cs` decoupled from health, and attach it to `Boss_Brute`:

```csharp
using System.Collections;
using UnityEngine;

namespace Platformer.Common
{
    [RequireComponent(typeof(SpriteRenderer))]
    public sealed class SpriteFlash : MonoBehaviour
    {
        private static readonly int FlashAmountId = Shader.PropertyToID("_FlashAmount");

        [SerializeField, Min(0.01f)] private float duration = 0.08f;
        [Tooltip("Used when the material has no _FlashAmount property: tint the SpriteRenderer colour instead. " +
                 "The default sprite shader multiplies by this colour, so white would change nothing.")]
        [SerializeField] private Color fallbackColor = new Color(1f, 0.35f, 0.35f);

        private SpriteRenderer sr;
        private MaterialPropertyBlock block;
        private Coroutine routine;
        private Color baseColor;
        private bool hasFlashProperty;

        private void Awake()
        {
            sr = GetComponent<SpriteRenderer>();
            block = new MaterialPropertyBlock();
            baseColor = sr.color;
            hasFlashProperty = sr.sharedMaterial != null && sr.sharedMaterial.HasProperty(FlashAmountId);
        }

        private void OnEnable() => SetAmount(0f);

        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            routine = null;
            SetAmount(0f);
        }

        public void Flash()
        {
            if (!isActiveAndEnabled) return;
            if (routine != null) StopCoroutine(routine);
            routine = StartCoroutine(Run());
        }

        private IEnumerator Run()
        {
            SetAmount(1f);
            yield return new WaitForSeconds(duration);
            SetAmount(0f);
            routine = null;
        }

        private void SetAmount(float amount)
        {
            if (sr == null) return;
            if (hasFlashProperty)
            {
                sr.GetPropertyBlock(block);
                block.SetFloat(FlashAmountId, amount);
                sr.SetPropertyBlock(block);
            }
            else
            {
                sr.color = amount > 0.5f ? fallbackColor : baseColor;
            }
        }
    }
}
```

If the material exposes a `_FlashAmount` shader property (like in Shmup #10), `SpriteFlash` flashes pure white via `MaterialPropertyBlock`. On Unity's default sprite shader, it swaps `sr.color` for `0.08s`. Watch out for one super common gotcha here: the default sprite shader multiplies the texture by `sr.color`, so setting `fallbackColor` to white changes literally nothing (because `sr.color` is already white!). Switching it to a light red `(1, 0.35, 0.35)` makes the hit pop immediately.

### Blinking during invulnerability

`GameFeel` reads `PlayerLife.GraceUntil` every frame and toggles the player sprite's alpha between `0.3` and `1` every `0.08s` while invincible. Make sure to change alpha rather than toggling `SpriteRenderer.enabled`, since `PlayerLife` already uses `enabled` to hide the player while dead.

![Two consecutive frames right after respawn: left frame dimmed at alpha 0.3, right frame solid at alpha 1](/images/posts/unity-platformer/13/grace-blink.webp)

## Audio

Generate 5 short wav files (`sfx_jump`, `sfx_land`, `sfx_gem`, `sfx_stomp`, `sfx_death`, easy to whip up with [sfxr.me](https://sfxr.me)) and place them in `Assets/_Platformer/Audio/SFX/`. Since these clips are tiny, set their Import Settings to Load Type `Decompress On Load` and Compression Format `PCM`.

## GameFeel

Create `Assets/_Platformer/Scripts/Core/GameFeel.cs`:

```csharp
using UnityEngine;
using BillLab.Common.FX;

namespace Platformer.Core
{
    [RequireComponent(typeof(AudioSource))]
    public sealed class GameFeel : MonoBehaviour
    {
        [Header("Sources")]
        [SerializeField] private Player.PlayerLife playerLife;
        [SerializeField] private Player.PlayerMotor playerMotor;
        [SerializeField] private Level.RoomState room;
        [SerializeField] private CameraShake cameraShake;
        [SerializeField] private Common.SpriteFlash bossFlash;

        [Header("Shake (strength, duration)")]
        [SerializeField] private Vector2 landShake = new Vector2(0.10f, 0.12f);
        [SerializeField] private Vector2 stompShake = new Vector2(0.18f, 0.15f);
        [SerializeField] private Vector2 deathShake = new Vector2(0.30f, 0.30f);
        [SerializeField] private Vector2 bossHitShake = new Vector2(0.32f, 0.25f);

        [Header("Clips")]
        [SerializeField] private AudioClip jumpClip;
        [SerializeField] private AudioClip landClip;
        [SerializeField] private AudioClip gemClip;
        [SerializeField] private AudioClip stompClip;
        [SerializeField] private AudioClip deathClip;
        [SerializeField, Range(0f, 1f)] private float jumpVolume = 0.4f;

        [Header("Landing")]
        [Tooltip("Only shake on landing when the fall was at least this fast.")]
        [SerializeField, Min(0f)] private float hardLandSpeed = 18f;

        [Header("Respawn grace")]
        [SerializeField, Min(0.02f)] private float blinkPeriod = 0.16f;
        [SerializeField, Range(0f, 1f)] private float blinkAlpha = 0.3f;

        private AudioSource source;
        private bool wasGrounded;
        private float lastFallSpeed;
        private float lastJumpAt = -1f;
        private int bossHealth;
        private Enemies.BossBrute boss;
        private SpriteRenderer playerSprite;

        private void Awake()
        {
            source = GetComponent<AudioSource>();
            if (playerLife != null) playerSprite = playerLife.GetComponent<SpriteRenderer>();
        }

        private void OnEnable()
        {
            if (playerLife != null) playerLife.Died += OnDied;
            if (room != null) room.GemChanged += OnGemChanged;
            BindEnemies(true);
        }

        private void OnDisable()
        {
            if (playerLife != null) playerLife.Died -= OnDied;
            if (room != null) room.GemChanged -= OnGemChanged;
            BindEnemies(false);
            SetPlayerAlpha(1f);
        }

        private void BindEnemies(bool bind)
        {
            foreach (var e in FindObjectsByType<Enemies.PatrolEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnPatrolKilled; else e.Killed -= OnPatrolKilled; }

            foreach (var e in FindObjectsByType<Enemies.ChargerEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnChargerKilled; else e.Killed -= OnChargerKilled; }

            foreach (var e in FindObjectsByType<Enemies.FlyerEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnFlyerKilled; else e.Killed -= OnFlyerKilled; }

            foreach (var e in FindObjectsByType<Enemies.CannonEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnCannonKilled; else e.Killed -= OnCannonKilled; }

            foreach (var b in FindObjectsByType<Enemies.BossBrute>(FindObjectsSortMode.None))
            {
                if (bind) { boss = b; b.HealthChanged += OnBossHealth; }
                else b.HealthChanged -= OnBossHealth;
            }

            foreach (var b in FindObjectsByType<Level.BreakableBox>(FindObjectsSortMode.None))
            { if (bind) b.BrokenEvent += OnBoxBroken; else b.BrokenEvent -= OnBoxBroken; }
        }

        private void Start()
        {
            // Read the boss's health here, not in OnEnable: see "Cú rung bị nuốt" below.
            if (boss != null) bossHealth = boss.Health;
        }

        private void Update()
        {
            Blink();
            if (playerMotor == null) return;

            // jump: the motor stamps LastJumpAt every time one is consumed
            if (!Mathf.Approximately(playerMotor.LastJumpAt, lastJumpAt))
            {
                lastJumpAt = playerMotor.LastJumpAt;
                if (lastJumpAt >= 0f) Play(jumpClip, jumpVolume);
            }

            // landing: remember how fast we were falling, then react on touchdown
            if (!playerMotor.IsGrounded)
                lastFallSpeed = Mathf.Max(lastFallSpeed, -playerMotor.Velocity.y);

            if (playerMotor.IsGrounded && !wasGrounded)
            {
                Play(landClip);
                if (lastFallSpeed >= hardLandSpeed) Shake(landShake);
                lastFallSpeed = 0f;
            }
            wasGrounded = playerMotor.IsGrounded;
        }

        private void OnPatrolKilled(Enemies.PatrolEnemy _) => Stomped();
        private void OnChargerKilled(Enemies.ChargerEnemy _) => Stomped();
        private void OnFlyerKilled(Enemies.FlyerEnemy _) => Stomped();
        private void OnCannonKilled(Enemies.CannonEnemy _) => Stomped();
        private void OnBoxBroken(Level.BreakableBox _) => Stomped();

        private void Stomped()
        {
            Play(stompClip);
            Shake(stompShake);
        }

        private void OnBossHealth(int current, int max)
        {
            // the boss also announces on spawn and on reset: only a DROP is a hit
            if (current >= bossHealth) { bossHealth = current; return; }
            bossHealth = current;
            Play(stompClip);
            Shake(bossHitShake);
            if (bossFlash != null) bossFlash.Flash();
        }

        private void OnDied(string reason)
        {
            Play(deathClip);
            Shake(deathShake);
        }

        private void OnGemChanged(int collected, int total)
        {
            if (collected > 0) Play(gemClip);
        }

        private void Blink()
        {
            if (playerLife == null) return;
            var inGrace = Time.time < playerLife.GraceUntil;
            var off = inGrace && Mathf.Repeat(Time.time, blinkPeriod) < blinkPeriod * 0.5f;
            SetPlayerAlpha(off ? blinkAlpha : 1f);
        }

        private void SetPlayerAlpha(float a)
        {
            if (playerSprite == null) return;
            var c = playerSprite.color;
            if (Mathf.Approximately(c.a, a)) return;
            c.a = a;
            playerSprite.color = c;
        }

        private void Shake(Vector2 sd)
        {
            if (cameraShake != null) cameraShake.Shake(sd.x, sd.y);
        }

        private void Play(AudioClip clip, float volume = 1f)
        {
            if (clip != null && source != null) source.PlayOneShot(clip, volume);
        }
    }
}
```

`BindEnemies` funnels every enemy and breakable crate into one `Stomped()` handler. Jump audio watches `playerMotor.LastJumpAt`; landing tracks peak downward velocity, always plays the landing thud, and only triggers shake when `lastFallSpeed >= hardLandSpeed` (`18` units/s) so tiny short hops don't rattle the screen:

| Jump type | Height | Touchdown speed | Feedback |
|---|---|---|---|
| Full hold `0.4 s` | `5.22` | `31.6` units/s | Sound + `0.10` shake |
| Light tap `0.03 s` | `1.22` | `13.8` units/s | Sound only |

### The swallowed first boss shake

Here is a classic Unity initialization-order bug that the Console will never complain about: `BossBrute` fires `HealthChanged` both on startup and when damaged, so `OnBossHealth` only reacts when `current < bossHealth`. Both of my first two attempts to initialize `bossHealth` quietly swallowed the first boss shake (3 stomps produced only 2 shakes):

1. Initializing `bossHealth = -1` and skipping the first event: if `BossBrute.OnEnable` ran before `GameFeel.OnEnable`, the startup event had already fired before we subscribed, so stomp #1 got mistaken for the startup event.
2. Reading `boss.Health` inside `GameFeel.OnEnable`: if `GameFeel.OnEnable` ran before `BossBrute.Awake`, it read `0`, so stomp #1 (dropping health to `2`) looked like healing (`2 >= 0`) and got ignored.

Unity makes no guarantee about `Awake`/`OnEnable` order across different GameObjects; only `Start` is guaranteed to run after every `Awake` and `OnEnable` in the scene. Moving `bossHealth = boss.Health` into `Start` fixes it regardless of scene order. Quick debugging tip for silent bugs like this: add two temporary counters inside `GameFeel` to separate "boss events received" from "shakes fired", and you'll immediately know whether the event never arrived or your own filter dropped it.

### Wiring GameFeel in the scene

Create a root `GameFeel` GameObject with an `Audio Source` (uncheck Play On Awake, set Spatial Blend to `0` for 2D sound) and `Game Feel`. Assign `Player`, `Room`, `Main Camera` (`CameraShake`), `Boss_Brute` (`SpriteFlash`, leave empty in scenes without a boss), and all 5 wav clips.

![Inspector of GameFeel: Player Life, Player Motor, Room, Camera Shake on Main Camera, Boss Flash on Boss_Brute, four strength/duration pairs 0.1/0.12, 0.18/0.15, 0.3/0.3, 0.32/0.25, five sfx clips, Jump Volume 0.4, Hard Land Speed 18, Blink Period 0.16, Blink Alpha 0.3](/images/posts/unity-platformer/13/gamefeel-inspector.webp)

| Event | Shake (strength, duration) | Purpose |
|---|---|---|
| Hard landing | `0.10`, `0.12 s` | Gives jumps real weight |
| Enemy stomp, box break | `0.18`, `0.15 s` | Confirms the impact |
| Death | `0.30`, `0.30 s` | Clear rhythmic break |
| Boss hit | `0.32`, `0.25 s` | Strongest hit while staying under the `0.35` margin |

## Verification

- Stand at the spawn corner and fire a `0.32` shake: viewport overshoot outside the room is `0.000`.
- Full `0.4s` jump plays sound + shake; light `0.03s` tap plays sound only.
- Fight the boss in `Room_Boss`: all 3 stomps trigger `0.32` shakes and 3 red flashes; `GameFeel` automatically wires all 7 event sources in the room (2 jumpers, charger, flyer, boss, 2 crates).
- Die and respawn: the player blinks 7 times over `1.2s` and turns solid right as grace ends. Disable the `GameFeel` component and every gameplay mechanic still runs identically.
- Want to see those boundaries break in real time? In Play mode, bump `Boss Hit Shake` to `(0.6, 0.6)` near a room corner and watch the dark edge peek in, or set `Hard Land Speed` to `0` to feel how tiring tiny landing shakes get (just remember to reset them afterward).

Bolting on `GameFeel` completely transforms how the controls feel, right? See you in lesson 14, where we build an infinitely scrolling parallax background and walk through why I wrote a custom shader only to throw it away in favor of a tiled sprite.
