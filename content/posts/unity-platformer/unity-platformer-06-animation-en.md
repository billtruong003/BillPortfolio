---
title: "Platformer #6: Physics-Driven Animation, Zero Animator Transitions"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-06-animation
series: "platformer"
order: 6
excerpt: "Seven character animations with zero transitions in the Animator. Animation state is derived directly from the motor's velocity, ground check, and wall slide, so adding a new move takes a single line of code."
coverImage: "/images/posts/unity-platformer/06/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Animation", "Animator", "Tutorial"]
published: true
featured: false
---

The camera tracks smoothly now, and our movement covers running, jumping, double jumping, and wall sliding. The only problem is that our character has been frozen on a single `Idle` frame since lesson 0. With 7 animations, wiring up the Animator with transition arrows the traditional way quickly turns into a spiderweb of 42 arrows that is painful to read and even more annoying to expand every time you add a new move:

![Animator with 7 states connected by a spiderweb of 42 transition arrows](/images/posts/unity-platformer/06/animator-spiderweb.webp)

In lesson 6, we are throwing away every single transition arrow. The Animator only holds 7 standalone states to keep things clean, while a small C# script reads the physics state straight from `PlayerMotor` and calls `Animator.Play` directly.

## Slicing the remaining sheets

Slice the remaining 4 multi-frame character sheets using the exact same workflow from lesson 0: set Sprite Mode to `Multiple`, hit Apply, open the Sprite Editor, and slice with `Grid By Cell Size` `32 × 32` and Pivot `Bottom Center`:

| Sheet | Frame count | Sprite Mode |
|---|---|---|
| `Run.png` | 12 | Multiple, sliced 32 × 32 |
| `Double_Jump.png` | 6 | Multiple, sliced 32 × 32 |
| `Wall_Jump.png` | 5 | Multiple, sliced 32 × 32 |
| `Hit.png` | 7 | Multiple, sliced 32 × 32 |
| `Jump.png`, `Fall.png` | 1 | Single, Pivot Bottom (already set in lesson 0) |

![Sprite Editor for Run.png: 12 cells of 32 x 32, Run_0 selected with Pivot Bottom Center](/images/posts/unity-platformer/06/sprite-editor-run.webp)

Make sure every single sheet shares that bottom pivot. If even one sheet (like `Hit`) accidentally stays centered, your character will visibly pop up half a tile the moment it switches states.

## Creating the 7 clips and the `Player_Char1` Controller

Create the folder `Assets/_Platformer/Animation/Player/Char1`. Select all 12 sprites from `Run_0` through `Run_11` and drag them directly onto `Player` in the Hierarchy, saving the clip as `Run.anim`. Unity automatically creates the clip, attaches an **Animator** component, and generates `Player.controller`. Rename that controller to `Player_Char1`, since we will add `Char2` and `Char3` in lesson 7.

Newly created Unity clips default to 12 fps, which feels sluggish for art drawn at 20 fps. Select `Player` and open **Window > Animation > Animation**. One little gotcha that trips a lot of people up in Unity 6 is that the Samples field is hidden by default: click the three-dot menu in the top-right corner of the Animation window, enable **Show Sample Rate**, and set Samples to `20` (12 frames at 20 fps = `0.6 s` per run cycle):

![Animation window: Run clip, Samples 20, 12 Sprite keyframes from 0:00 to 0:11](/images/posts/unity-platformer/06/animation-window-run.webp)

Use **Create New Clip...** from the Animation window's clip dropdown to create the remaining 6 clips inside the same `Char1` folder. For each clip, drag its sprites into the timeline (Unity lays out the keyframes sequentially for you), set Samples to `20`, then select the `.anim` file in the Project window to toggle **Loop Time**. `Idle`, `Run`, and `Wall_Jump` loop continuously, while `Double_Jump` (a single mid-air flip) and `Hit` (a single hit reaction) play once. Unity automatically adds each new clip as a state inside `Player_Char1`:

| Clip | Sprites | Samples | Loop Time |
|---|---|---|---|
| `Idle` | `Idle_0` to `Idle_10` | 20 | on |
| `Run` | `Run_0` to `Run_11` | 20 | on |
| `Jump` | `Jump` (1 sprite) | does not matter | off |
| `Fall` | `Fall` (1 sprite) | does not matter | off |
| `Double_Jump` | `Double_Jump_0` to `_5` | 20 | off |
| `Wall_Jump` | `Wall_Jump_0` to `_4` | 20 | on |
| `Hit` | `Hit_0` to `_6` | 20 | off |

## A transition-free Animator

With `Player` selected, open **Window > Animation > Animator**:

![Animator: 7 states Idle, Run, Jump, Fall, Double_Jump, Wall_Jump, Hit arranged in a column, with only the default Entry arrow to Idle](/images/posts/unity-platformer/06/animator-7-states.webp)

Right-click `Idle` and pick **Set as Layer Default State** (since `Run` was created first, it usually starts out as the default). Delete any transition arrows if present, and leave the **Parameters** tab completely empty. The Animator's only job is playing clips; all clip-selection logic lives in C#, where you can set breakpoints and read git diffs cleanly.

Check the **Animator** component on `Player`: uncheck **Apply Root Motion** (the motor owns position), keep **Update Mode** on `Normal`, and set **Culling Mode** to `Always Animate` so the character always stays in the right pose even when re-entering the camera frame.

![Inspector: Animator with Controller Player_Char1, Apply Root Motion off, Update Mode Normal, Culling Mode Always Animate; Player Animator with Run Threshold 0.5 and Double Jump Clip Seconds 0.3](/images/posts/unity-platformer/06/animator-inspector.webp)

## Adding a jump timestamp to `PlayerMotor`

If you double jump, land, and double jump again, `LastJump` is still `Air` from the previous jump, so checking the enum alone will not tell you a brand-new air jump just happened. Add `LastJumpAt` right below `LastJump` in `PlayerMotor.cs`:

```csharp
public JumpKind LastJump { get; private set; }
public float LastJumpAt { get; private set; } = -1f;
```

And record the timestamp inside `Consume`:

```csharp
private void Consume(JumpKind kind)
{
    bufferCounter = 0f;
    jumpCutDone = false;
    LastJump = kind;
    LastJumpAt = Time.fixedTime;
}
```

## PlayerAnimator

Create `Assets/_Platformer/Scripts/Player/PlayerAnimator.cs` and attach it to `Player` (no manual wiring needed; `Awake` grabs the three required components on the same object):

```csharp
using UnityEngine;

namespace Platformer.Player
{
    [RequireComponent(typeof(Animator), typeof(SpriteRenderer), typeof(PlayerMotor))]
    public sealed class PlayerAnimator : MonoBehaviour
    {
        public enum State { Idle, Run, Jump, DoubleJump, Fall, WallSlide, Hit }

        [SerializeField, Min(0f)] private float runThreshold = 0.5f;
        [SerializeField, Min(0f)] private float doubleJumpClipSeconds = 0.3f;

        public State Current { get; private set; } = State.Idle;

        private static readonly int IdleHash = Animator.StringToHash("Idle");
        private static readonly int RunHash = Animator.StringToHash("Run");
        private static readonly int JumpHash = Animator.StringToHash("Jump");
        private static readonly int DoubleJumpHash = Animator.StringToHash("Double_Jump");
        private static readonly int FallHash = Animator.StringToHash("Fall");
        private static readonly int WallHash = Animator.StringToHash("Wall_Jump");
        private static readonly int HitHash = Animator.StringToHash("Hit");

        private Animator animator;
        private SpriteRenderer sprite;
        private PlayerMotor motor;
        private float doubleJumpUntil = -1f;
        private float hitUntil = -1f;
        private float lastSeenJumpAt = -1f;

        private void Awake()
        {
            animator = GetComponent<Animator>();
            sprite = GetComponent<SpriteRenderer>();
            motor = GetComponent<PlayerMotor>();
            animator.Play(IdleHash);
        }

        public void PlayHit(float seconds = 0.35f) => hitUntil = Time.time + seconds;

        private void LateUpdate()
        {
            if (motor.LastJump == PlayerMotor.JumpKind.Air && motor.LastJumpAt != lastSeenJumpAt)
                doubleJumpUntil = Time.time + doubleJumpClipSeconds;
            lastSeenJumpAt = motor.LastJumpAt;

            var next = Derive();
            if (next != Current)
            {
                Current = next;
                animator.Play(Hash(next), 0, 0f);
            }
            sprite.flipX = motor.FacingSign < 0;
        }

        private State Derive()
        {
            if (Time.time < hitUntil) return State.Hit;
            if (motor.IsWallSliding) return State.WallSlide;
            if (!motor.IsGrounded)
            {
                if (Time.time < doubleJumpUntil) return State.DoubleJump;
                return motor.Velocity.y > 0f ? State.Jump : State.Fall;
            }
            return Mathf.Abs(motor.Velocity.x) > runThreshold ? State.Run : State.Idle;
        }

        private static int Hash(State s)
        {
            switch (s)
            {
                case State.Run: return RunHash;
                case State.Jump: return JumpHash;
                case State.DoubleJump: return DoubleJumpHash;
                case State.Fall: return FallHash;
                case State.WallSlide: return WallHash;
                case State.Hit: return HitHash;
                default: return IdleHash;
            }
        }
    }
}
```

### Priority order inside `Derive()`

| Priority | Condition | Clip |
|---|---|---|
| 1 | `Time.time < hitUntil` (`0.35 s`) | `Hit` |
| 2 | `motor.IsWallSliding` | `Wall_Jump` |
| 3 | Airborne & `Time.time < doubleJumpUntil` (`0.3 s`) | `Double_Jump` |
| 4 | Airborne & `Velocity.y > 0` | `Jump` |
| 5 | Airborne & `Velocity.y <= 0` | `Fall` |
| 6 | Grounded & `|Velocity.x| > 0.5` | `Run` |
| 7 | Everything else | `Idle` |

This order directly dictates how the character behaves. `Hit` goes first so damage feedback is immediate. `WallSlide` must sit above `Fall`, because while wall sliding the character is technically falling at `vy = -4`. `Run` checks actual velocity instead of raw key input so the legs finish stepping through the `0.08 s` braking slide, and stay still instead of running in place when pushing into a wall.

### `Animator.Play` and capping `Double_Jump` duration

`animator.Play(hash, 0, 0f)` only fires when `next != Current`, so looping clips never get restarted every frame. Keep in mind that the strings passed to `StringToHash` must match the Animator state names character for character. If you mistype even one letter, Unity will not throw an error; the character will just stay stuck in its previous pose.

The `Double_Jump` clip is 6 frames at 20 fps (`0.3 s`) and does not loop. `doubleJumpUntil` holds that state for exactly `0.3 s`, after which `Derive()` automatically falls back to `Jump` or `Fall` based on vertical velocity instead of freezing on the final flip frame all the way down.

### The `Wall_Jump` sheet is actually a wall-slide pose

![5 frames of Wall_Jump.png zoomed in: character pressed against the right wall, facing left](/images/posts/unity-platformer/06/walljump-sheet.webp)

Even though the file is named `Wall_Jump`, looking closely at its 5 frames shows the character pressed against a right-hand wall while facing left. That is why I named the enum `WallSlide` for clarity while keeping the hash pointed at the `Wall_Jump` state, and used the `Jump` clip for the wall-jump launch itself. Because `FacingSign` points toward the wall during a wall slide, `sprite.flipX = motor.FacingSign < 0` automatically produces the right orientation on both left and right walls.

Using `sprite.flipX` instead of `transform.localScale.x = -1` avoids mirroring collider offsets, gizmos, or any off-center child objects you attach later (like projectile muzzles or footstep effects).

## Verification

Here is a frame-by-frame state timeline recorded across two test runs (run 1: run, jump, double jump, touch pillar; run 2: wall-jumping back and forth inside the shaft):

![State timeline: run 1 shows Idle, Run, Jump, Fall, DoubleJump, Jump, Fall, WallSlide on pillar contact, Fall, Idle; run 2 in the shaft shows Idle, Run, Jump, WallSlide, Jump after wall jump with flipX toggled, long WallSlide, Fall, Idle](/images/posts/unity-platformer/06/state-timeline.webp)

Verifying live in Play mode: leaving the ground immediately triggers `Jump`, crossing the apex switches to `Fall`, double jumping plays the flip for exactly `0.3 s` before returning to `Jump`/`Fall`, sliding on a wall shows `WallSlide`, wall jumping instantly flips `flipX` and switches to `Jump`, and letting go of the run key keeps the feet moving for a brief beat before settling into `Idle`.

![Two in-game poses: sliding on the left wall with the flipped sprite, and the mid-air double jump flip](/images/posts/unity-platformer/06/poses.webp)

Whenever you want to add a new move later (say `Dash`), a spiderweb Animator forces you to wire two-way arrows to all 6 existing states and configure conditions on every single one. Here it takes three quick steps: create the `Dash` clip so Unity adds the state, add `Dash` to the `State` enum along with its hash, and drop one line `if (motor.IsDashing) return State.Dash;` right under `Hit` in `Derive()`. Your entire character's priority table always fits in a ten-line method.

Our character finally feels alive. In lesson 7, we will pull all 19 feel parameters out of the motor into a `ScriptableObject` so a single prefab can drive three completely different characters.
