---
title: "Platformer #8: Death and Respawn Without Reloading the Scene"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-08-death-respawn
series: "platformer"
order: 8
excerpt: "Traps, checkpoints, and a 0.8-second death-and-respawn sequence that never reloads the scene. Measure trap colliders straight from the artwork, and add 1.2 seconds of respawn grace to prevent death loops."
coverImage: "/images/posts/unity-platformer/08/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Checkpoint", "Respawn", "Tutorial"]
published: true
featured: false
---

From lesson 1 through lesson 7, our room has been a completely safe playground where it is impossible to lose. In lesson 8, we add traps, checkpoints, and a snappy death/respawn loop: touch a trap to trigger a disappear VFX, reappear `0.8 s` later at the latest flag with `1.2 s` of invulnerability, and never once call `SceneManager.LoadScene`.

![Four frames: running into the stomper trap, dying and disappearing in place, reappearing at the respawn point, regaining control](/images/posts/unity-platformer/08/death-sequence.webp)

Unlike a shmup (where dying restarts the stage from scratch), platformer players die dozens of times inside a single room. Calling `LoadScene` introduces nearly half a second of hitching and wipes out hard-earned progress (activated flags and collected gems from lesson 9). Instead, we keep the scene alive, freeze the `Player` object, move it back to the respawn point, and re-enable it.

## SpriteSequence: lightweight sprite playback without an Animator

A looping 7-frame trap, a checkpoint flag transitioning from raising to waving, and disappear/appear VFX all just need to step through an array of sprites. Building a dedicated Animator Controller for every tiny prop is overkill, so let's write one reusable script at `Assets/_Platformer/Scripts/Common/SpriteSequence.cs`:

```csharp
using UnityEngine;

namespace Platformer.Common
{
    [RequireComponent(typeof(SpriteRenderer))]
    public sealed class SpriteSequence : MonoBehaviour
    {
        [SerializeField] private Sprite[] frames;
        [SerializeField, Min(1f)] private float fps = 20f;
        [SerializeField] private bool loop = true;
        [SerializeField] private bool playOnEnable = true;

        public bool IsPlaying { get; private set; }
        public bool Finished { get; private set; }
        public System.Action Completed;

        private SpriteRenderer sr;
        private float t;
        private int index;

        private SpriteRenderer Renderer => sr != null ? sr : (sr = GetComponent<SpriteRenderer>());

        private void Awake() { sr = GetComponent<SpriteRenderer>(); }
        private void OnEnable() { if (playOnEnable) Play(); }

        public void Play(Sprite[] newFrames = null, float? newFps = null, bool? newLoop = null)
        {
            if (newFrames != null) frames = newFrames;
            if (newFps.HasValue) fps = newFps.Value;
            if (newLoop.HasValue) loop = newLoop.Value;
            if (frames == null || frames.Length == 0) { IsPlaying = false; return; }
            t = 0f; index = 0; IsPlaying = true; Finished = false;
            Renderer.sprite = frames[0];
        }

        public void Stop() { IsPlaying = false; }

        private void Update()
        {
            if (!IsPlaying) return;
            t += Time.deltaTime;
            var next = Mathf.FloorToInt(t * fps);
            if (next == index) return;
            if (next >= frames.Length)
            {
                if (loop) { t -= frames.Length / fps; next %= frames.Length; }
                else { index = frames.Length - 1; Renderer.sprite = frames[index]; IsPlaying = false; Finished = true; Completed?.Invoke(); return; }
            }
            index = next;
            Renderer.sprite = frames[index];
        }
    }
}
```

`Play` can either replay the Inspector-assigned frames or accept a new array, FPS, and loop flag at runtime, firing a `Completed` callback when a non-looping sequence reaches its last frame (the checkpoint uses this to chain flag-out into flag-idle).

Notice how the `Renderer` property lazily fetches `SpriteRenderer` instead of relying solely on `Awake`. On the same GameObject, if another script calls `Play()` inside its `OnEnable()` before `SpriteSequence.Awake()` has run, `sr` would still be null and throw a `NullReferenceException` without that lazy lookup.

## Adding `Hazard`, `Interactable`, and Sorting Layer `FX`

Open **Edit > Project Settings > Tags and Layers** and add two User Layers: `Hazard` (lethal objects) and `Interactable` (checkpoint flags and the lesson 9 level exit). Under **Sorting Layers**, add `FX` below `Player` so disappear/appear bursts draw on top of both tiles and the character.

![Tags and Layers: Ground, Interactable, and Hazard in the User Layer list](/images/posts/unity-platformer/08/tags-layers.webp)

Separating layers ensures `PlayerLife` only kills the player when touching a trigger on `Hazard` (so you never accidentally die to a camera trigger or audio zone later), and sets us up cleanly for the Physics 2D Layer Collision Matrix in lesson 9.

## Stomper trap and measuring colliders from the artwork

Slice `Traps/1.png` (`48 × 48`, `Bottom Center`) into 7 frames `1_0` through `1_6`. Create the marker script `Assets/_Platformer/Scripts/Level/Hazard.cs`:

```csharp
using UnityEngine;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D))]
    public sealed class Hazard : MonoBehaviour
    {
        public string label = "trap";

        private void Reset()
        {
            GetComponent<Collider2D>().isTrigger = true;
        }
    }
}
```

`Hazard` simply carries a `label` for death logging, and `Reset()` automatically turns on `isTrigger = true` the moment you attach the component in the Editor so you cannot forget.

Create an empty GameObject named `Level` to group room props, then create a child `Trap_A` at `(44.5, 2, 0)` sitting right on the floor with 5 settings: Layer `Hazard`, `SpriteRenderer` using `1_0` with `Order in Layer = 30` so it draws above the tiles, `SpriteSequence` with the 7 sprites `1_0..1_6` looping at 12 fps, `BoxCollider2D`, and the `Hazard` script (which flips `Is Trigger` on).

### Measure the collider from the pixels, do not eyeball it

A default `BoxCollider2D` covers the entire 48 × 48 cell (`3 × 3 units`). If you drag it by eye (say `2.2 × 1.6`, top edge at `1.9 u`), players who clearly jump over the trap still get killed unfairly. Measure the actual visible pixel height across all 7 frames of the trap:

![7 frames of the stomper trap: visible heights 16, 14, 13, 24, 26, 24, 20 pixels; green box shows the 2.0 x 0.9 collider](/images/posts/unity-platformer/08/trap-frames.webp)

The trap is always `32 px` wide (`2.0 units`), while its height varies from `13 px` (`0.81 u`) when compressed to `26 px` (`1.62 u`) when extended. For a static collider, we fit it to the low posture: **Size `(2.0, 0.9)`**, **Offset `(0, 0.5)`** (lethal zone from `0.05` to `0.95 u` above the floor). In platformers, a damage hitbox slightly smaller than the art makes narrow escapes feel awesome and fair, whereas an oversized hitbox immediately feels like the game is cheating:

![Same exact frame: left uses a 2.2 x 1.6 collider clipping the player's hip while the trap is still low underneath; right uses a 2.0 x 0.9 collider hugging the trap](/images/posts/unity-platformer/08/trap-collider-wrong-vs-right.webp)

On the exact same jump (lowest foot height clearing the trap is `1.5 u`, while the trap surface on that frame is only `1.25 u` tall), the eyeballed `2.2 × 1.6` box kills the player in mid-air, whereas `2.0 × 0.9` lets them sail over safely. Unity will never warn you about this kind of bug because the trap is technically working as configured. The only way to catch it is selecting the trap in Play mode and comparing the green collider gizmo directly against the sprite.

![Inspector for Trap_A: layer Hazard, Sprite Sequence with 7 frames at 12 fps looping, Box Collider 2D Is Trigger, Offset 0 0.5, Size 2 0.9, Hazard label Trap_A](/images/posts/unity-platformer/08/trap-inspector.webp)

Duplicate `Trap_A` as `Trap_B` at `(24.5, 12, 0)` on platform 2 and update its `label`.

## Checkpoint

Slice `Checkpoint_Flag_Out1.png` and `Checkpoint_Flag_Idle1.png` (`48 × 48`, `Bottom Center`, 7 frames each); keep `Checkpoint_No_Flag.png` as `Single` with pivot `Bottom`:

![Four checkpoint frames: No_Flag bare pole, Flag_Out raising on frames 2 and 5, Flag_Idle waving](/images/posts/unity-platformer/08/checkpoint-states.webp)

Create `Assets/_Platformer/Scripts/Level/Checkpoint.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D), typeof(SpriteSequence))]
    public sealed class Checkpoint : MonoBehaviour
    {
        [Header("Looks")]
        [SerializeField] private Sprite noFlag;
        [SerializeField] private Sprite[] flagOut;
        [SerializeField] private Sprite[] flagIdle;
        [SerializeField, Min(1f)] private float fps = 20f;

        [Header("Respawn")]
        [SerializeField] private Vector2 respawnOffset = Vector2.zero;

        public bool IsActive { get; private set; }
        public Vector2 RespawnPoint => (Vector2)transform.position + respawnOffset;
        public static System.Action<Checkpoint> Activated;

        private SpriteSequence seq;
        private SpriteRenderer sr;

        private void Awake()
        {
            seq = GetComponent<SpriteSequence>();
            sr = GetComponent<SpriteRenderer>();
            GetComponent<Collider2D>().isTrigger = true;
        }

        private void Start()
        {
            seq.Stop();
            if (noFlag != null) sr.sprite = noFlag;
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (IsActive) return;
            var life = other.GetComponentInParent<Player.PlayerLife>();
            if (life == null) return;
            Activate(life);
        }

        public void Activate(Player.PlayerLife life)
        {
            IsActive = true;
            life.SetRespawnPoint(RespawnPoint, this);
            Activated?.Invoke(this);
            seq.Completed = null;
            seq.Completed += () => seq.Play(flagIdle, fps, true);
            seq.Play(flagOut, fps, false);
        }

        public void Deactivate()
        {
            IsActive = false;
            seq.Stop();
            if (noFlag != null) sr.sprite = noFlag;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = Color.green;
            Gizmos.DrawWireSphere(RespawnPoint, 0.25f);
        }
    }
}
```

When you touch a new flag, `Activate` plays `flagOut` once and chains it into looping `flagIdle` via `Completed`, while `PlayerLife` calls `Deactivate()` on the previous flag so you can always tell at a glance which checkpoint is active. Because both the flag and the player use bottom pivots, `respawnOffset = (0, 0)` places the player's feet flush on the floor with zero fudge numbers.

Create `Level/Checkpoint_1` at `(12, 2, 0)` with Layer `Interactable`, `SpriteRenderer` using `Checkpoint_No_Flag` (`Order in Layer = 20`), `BoxCollider2D` Size `(1.5, 2.6)` Offset `(0, 1.5)` covering the pole from just above the base to the tip, `SpriteSequence` with **Play On Enable** unchecked and Frames empty (since `Checkpoint` drives `Play` on activation), and finally `Checkpoint` wired with `No Flag`, the 7 `Flag Out` frames, and the 7 `Flag Idle` frames.

The green circle drawn by `OnDrawGizmos` at the base of the pole marks `RespawnPoint` and should sit right on the floor surface. Duplicate it as `Checkpoint_2` at `(22, 2, 0)`, and create an empty GameObject `Level/Spawn` at `(6, 2, 0)` as the default respawn point before the player touches any flag.

![Left: Checkpoint_2 Inspector with layer Interactable, Box Collider 2D trigger offset 0 1.5 size 1.5 2.6, Checkpoint with No Flag, 7 Flag Out frames, 7 Flag Idle frames, Respawn Offset 0 0; Right: Scene view showing collider around pole and green respawn sphere at base](/images/posts/unity-platformer/08/checkpoint-inspector.webp)

![Scene view of Checkpoint_2: collider wrapping the flagpole and green gizmo circle resting flush on the floor](/images/posts/unity-platformer/08/checkpoint-gizmo.webp)

## PlayerLife: the death and respawn sequence

Add an immediate ground-refresh helper right above `CheckGround()` in `PlayerMotor.cs`:

```csharp
public void RefreshGround() { IsGrounded = CheckGround(); }
```

Create `Assets/_Platformer/Scripts/Player/PlayerLife.cs`:

```csharp
using System.Collections;
using UnityEngine;
using Platformer.Common;
using Platformer.Level;

namespace Platformer.Player
{
    [RequireComponent(typeof(PlayerMotor), typeof(Rigidbody2D), typeof(Collider2D))]
    public sealed class PlayerLife : MonoBehaviour
    {
        [Header("Layers")]
        [SerializeField] private LayerMask hazardMask;

        [Header("Respawn")]
        [SerializeField] private RoomBounds room;
        [SerializeField] private Transform initialSpawn;
        [SerializeField] private Vector2 vfxOffset = new Vector2(0f, 0.85f);
        [SerializeField, Min(0f)] private float deathDelay = 0.45f;
        [SerializeField, Min(0f)] private float appearDelay = 0.35f;
        [SerializeField, Min(0f)] private float fallOutMargin = 2f;
        [SerializeField, Min(0f)] private float respawnGrace = 1.2f;

        [Header("VFX (from the pack)")]
        [SerializeField] private Sprite[] disappearFrames;
        [SerializeField] private Sprite[] appearFrames;
        [SerializeField, Min(1f)] private float vfxFps = 20f;
        [SerializeField] private int vfxSortingOrder = 20;

        public bool IsDead { get; private set; }
        public int Deaths { get; private set; }
        public bool Invulnerable { get; set; }
        public float GraceUntil { get; private set; }
        public Vector2 RespawnPoint { get; private set; }
        public Checkpoint ActiveCheckpoint { get; private set; }
        public System.Action<string> Died;
        public System.Action Respawned;

        private PlayerMotor motor;
        private Rigidbody2D body;
        private Collider2D col;
        private SpriteRenderer sr;
        private CameraRig.CameraFollow follow;
        private SpriteSequence vfx;

        private void Awake()
        {
            motor = GetComponent<PlayerMotor>();
            body = GetComponent<Rigidbody2D>();
            col = GetComponent<Collider2D>();
            sr = GetComponent<SpriteRenderer>();
            var cam = Camera.main;
            if (cam != null && cam.transform.parent != null) follow = cam.transform.parent.GetComponent<CameraRig.CameraFollow>();
            RespawnPoint = initialSpawn != null ? (Vector2)initialSpawn.position : body.position;
        }

        public void SetRespawnPoint(Vector2 point, Checkpoint source = null)
        {
            if (ActiveCheckpoint != null && ActiveCheckpoint != source) ActiveCheckpoint.Deactivate();
            RespawnPoint = point;
            ActiveCheckpoint = source;
        }

        private void FixedUpdate()
        {
            if (IsDead || room == null) return;
            if (body.position.y < room.Rect.yMin - fallOutMargin) Kill("fell out of the room");
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (IsDead) return;
            if ((hazardMask.value & (1 << other.gameObject.layer)) == 0) return;
            var hz = other.GetComponent<Hazard>();
            Kill(hz != null ? hz.label : other.name);
        }

        public void Kill(string reason)
        {
            if (IsDead || Invulnerable || !enabled) return;
            IsDead = true; Deaths++;
            Died?.Invoke(reason);
            StartCoroutine(DeathRoutine());
        }

        private IEnumerator DeathRoutine()
        {
            var deathPos = body.position;
            body.linearVelocity = Vector2.zero;
            body.simulated = false;
            motor.enabled = false;
            col.enabled = false;
            sr.enabled = false;
            PlayVfx(disappearFrames, deathPos);

            yield return new WaitForSeconds(deathDelay);

            body.position = RespawnPoint;
            transform.position = RespawnPoint;
            body.simulated = true;
            motor.RefreshGround();
            if (follow != null) follow.SnapTo(RespawnPoint + vfxOffset);
            PlayVfx(appearFrames, RespawnPoint);

            yield return new WaitForSeconds(appearDelay);

            sr.enabled = true;
            col.enabled = true;
            motor.enabled = true;
            IsDead = false;
            Respawned?.Invoke();

            if (respawnGrace > 0f)
            {
                Invulnerable = true;
                GraceUntil = Time.time + respawnGrace;
                yield return new WaitForSeconds(respawnGrace);
                Invulnerable = false;
            }
        }

        private void PlayVfx(Sprite[] frames, Vector2 at)
        {
            if (frames == null || frames.Length == 0) return;
            if (vfx == null)
            {
                var go = new GameObject("PlayerVFX");
                var r = go.AddComponent<SpriteRenderer>();
                r.sortingLayerName = "FX";
                r.sortingOrder = vfxSortingOrder;
                vfx = go.AddComponent<SpriteSequence>();
            }
            vfx.transform.position = at + vfxOffset;
            vfx.gameObject.SetActive(true);
            vfx.Completed = null;
            vfx.Completed += () => vfx.gameObject.SetActive(false);
            vfx.Play(frames, vfxFps, false);
        }
    }
}
```

### How `DeathRoutine` runs

Every cause of death (a trigger on `hazardMask`, falling below `room.Rect.yMin - 2`, and enemy hits from lessons 10 and 11 calling in externally) funnels through `Kill()`:
1. Zero velocity, set `body.simulated = false`, and disable `motor`, `col`, and `sr` to block input and prevent double-death triggers.
2. Play `disappearFrames` at the death spot using a single reusable `PlayerVFX` object (Sorting Layer `FX`, offset by `vfxOffset = (0, 0.85)` because the VFX sits at the center of a `96 × 96` cell while the player's pivot is at the feet), then wait `0.45 s` (7 frames at 20 fps = `0.35 s` plus a `0.1 s` beat).
3. Move both `body.position` and `transform.position` to `RespawnPoint`, turn `simulated` back on, call `motor.RefreshGround()` so the motor immediately knows it is standing on solid ground, and call `follow.SnapTo(...)` so the camera snaps straight to the spawn point instead of panning across half the room. Play `appearFrames` and wait `0.35 s`.
4. Re-enable `sr`, `col`, and `motor` to hand control back, then hold `Invulnerable` true for `respawnGrace = 1.2 s`.

### Preventing death loops with `respawnGrace = 1.2 s`

If a checkpoint flag accidentally sits on an enemy patrol route (lesson 10), having no invulnerability window creates an infinite death loop every `0.8 s` before the player can even react. At `9 unit/s`, `1.2 s` gives the player nearly 11 tiles of running room to escape; `GraceUntil` stores the expiration timestamp so lesson 13 can blink the sprite as a visual cue. Still, invulnerability is only a safety net: the real level-design rule is always placing checkpoints on safe floor away from enemy patrols.

### Attaching to `Player`

Open the `Player` prefab (click **Open** in the Inspector, or edit the scene instance and hit **Overrides > Apply All**), attach `PlayerLife`, and set `Hazard Mask = Hazard`. Slice `Player/Spawn/Desappearing.png` (the art pack ships with that exact typo in the filename, just leave it as is) and `Appearing.png` into `96 × 96` cells with pivot `Center`, then drag the 7 sprites from each sheet into `Disappear Frames` and `Appear Frames`. Because `Room` and `Initial Spawn` are scene objects, they cannot be saved onto the prefab asset; assign them on each level's `Player` instance instead:

![Player Life Inspector: Hazard Mask Hazard, Room, Initial Spawn, Vfx Offset 0 0.85, Death Delay 0.45, Appear Delay 0.35, Fall Out Margin 2, Respawn Grace 1.2, 7 Disappear Frames, 7 Appear Frames, Vfx Fps 20](/images/posts/unity-platformer/08/playerlife-inspector.webp)

## Verification

Measured timeline when running from `x = 40` straight into `Trap_A`:

| Time | Event |
|---|---|
| 0.36 s | Dies at `x ≈ 42.97` (right collider edge touches trap edge at `43.5`) |
| 1.18 s | Reappears at `Spawn (6, 2)`, control restored `0.82 s` after death |
| 2.40 s | `1.2 s` grace invulnerability ends |

Manual checks in Play mode:
- Temporarily add `Died += r => Debug.Log($"Death #{Deaths}: {r}");` at the end of `Awake`, then run into `Trap_A` 5 times in a row: Console should print 1 through 5 with zero duplicate lines (remove the log line once checked).
- Touch `Checkpoint_1`, then run past `Checkpoint_2` (flag 2 activates around `x ≈ 20.8` and flag 1 drops back down): dying now respawns you at `(22, 2)`, standing still on the floor with the camera already snapped there.
- A full jump over `Trap_A` clears it cleanly; select `Trap_A` during Play mode to verify its collider tightly hugs the trap body.
- Temporarily erase 2 floor columns with the Tile Palette Eraser so you can drop below `y = -2`: the player dies and respawns cleanly (hit Ctrl+Z to restore the floor).

Our room now has hazards, checkpoints, and a super fast retry loop. In lesson 9, we will add collectible gems, breakable wooden boxes, a level exit, and squash one of Unity Physics 2D's sneakiest traps in the Layer Collision Matrix.
