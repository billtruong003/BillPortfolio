---
title: "Platformer #2: Running, and Why the Rigidbody Stays Dynamic"
date: "2026-09-28"
lang: en
translationKey: unity-platformer-02-run
series: "platformer"
order: 2
excerpt: "Drop the player into the room, let physics handle gravity and collisions, and let code control horizontal speed alone. 0.12 s acceleration, 0.08 s stop, and a 0.27-unit skid on release, all measured."
coverImage: "/images/posts/unity-platformer/02/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Rigidbody2D", "Input System", "Tutorial"]
published: true
featured: false
---

We've got our 64 × 36 room and a seamless collider ready to go. In lesson 2, we'll drop the player into the room and get left/right running working on both keyboard and gamepad, not by guessing numbers by feel, but by locking down measurable targets: accelerate to `9 unit/s` in `0.12 s`, come to a full stop in `0.08 s` on release, and skid only `0.27 units`.

![Player standing on the floor of the room](/images/posts/unity-platformer/02/player-in-room.webp)

## Input Actions: Move and Jump

Let's declare both actions we need for the entire series inside `Assets/_Platformer/Input`. Create an **Input Actions** asset named `PlatformerControls`, add an Action Map called `Gameplay`, and define:

- `Move` (`Value`, `Vector 2`): add two **Up/Down/Left/Right Composites** (one for WASD, one for the Arrow keys), plus `Left Stick [Gamepad]` and `D-Pad [Gamepad]`.
- `Jump` (`Button`): `Space [Keyboard]` and `Button South [Gamepad]`, ready in advance for lesson 3.

![Input Actions Editor: Gameplay map with Move bound to WASD, Arrows, Left Stick, and D-Pad, and Jump bound to Space and Button South](/images/posts/unity-platformer/02/input-actions.webp)

Click **Save Asset** before closing. Even though our character only runs left and right, making `Move` a `Vector 2` matches what analog sticks and D-pads naturally emit; one single action handles both keyboard and controller cleanly, and our code just reads the `x` axis.

## Physics Layer and Sorting Layer

Open **Edit > Project Settings > Tags and Layers**: add a User Layer called `Player` (next to `Ground` from lesson 1) and add a Sorting Layer called `Player` below `Default`.

![Tags and Layers: Sorting Layers includes Player, and Layers includes Player and Ground](/images/posts/unity-platformer/02/tags-layers.webp)

Even though they share the same name, these two systems are completely separate: Physics Layers drive collisions and camera culling, while Sorting Layers decide draw order (lower in the list draws later, meaning on top). Putting `Player` beneath `Default` (the tilemap's sorting layer) guarantees the character always renders in front of the tiles.

## Set up Player physics before writing code

Drag `Idle_0` into the scene, rename it `Player`, place it at `(5, 6, 0)` (4 units above the floor), and assign both Layer `Player` and Sorting Layer `Player`.

### Rigidbody 2D

| Setting | Value | Why |
|---|---|---|
| Body Type | Dynamic | Physics handles gravity and collisions |
| Material | `PM_NoFriction` | Zero friction so we don't stick to walls when jumping (lesson 4) |
| Gravity Scale | 4 | Temporary value; lesson 3 replaces it with gravity derived from jump height |
| Collision Detection | Continuous | Prevents tunneling through thin floors at high fall speed |
| Interpolate | Interpolate | Smooths position between physics ticks for lesson 5's camera |
| Constraints > Freeze Rotation | Z | Keeps the character from tipping over on corners |

Create `PM_NoFriction` via **Create > 2D > Physics Material 2D**, set `Friction = 0` and `Bounciness = 0`, and drop it into the Material slot. Because our code controls horizontal speed directly, floor friction doesn't help us; worse, any friction above 0 will glue your character to vertical walls when holding into them during lesson 4's jumps.

### Fit Box Collider 2D to the body

Add a **Box Collider 2D**. Unity auto-fits it to the whole `2 × 2` sprite cell (32 × 32 px), even though the actual drawn body is only 23 px wide and 28 px tall. Leaving it at `2 × 2` makes the character bump into an invisible wall while the art is still nearly 0.3 units away.

![Left: auto-fitted 2 x 2 collider much wider than the body; right: 1.2 x 1.7 collider hugging the body, with the thin yellow ground-check box under the feet](/images/posts/unity-platformer/02/collider-autofit-vs-body.webp)

Set **Size** to `1.2 × 1.7` and **Offset** to `(0, 0.85)`. Because our pivot sits at the feet (lesson 0), setting Offset Y to half the height places the bottom of the collider right at foot level (`y = 0`). Making the width `1.2` (slightly slimmer than the `1.44` torso) keeps outstretched arms from catching on platform lips during jumps.

![Player Inspector: Dynamic Rigidbody 2D with PM_NoFriction, Gravity Scale 4, Continuous, Interpolate, Freeze Rotation Z; Box Collider 2D offset 0 0.85, size 1.2 1.7](/images/posts/unity-platformer/02/player-physics-inspector.webp)

Hit Play to test: without a single line of code yet, the character drops onto the floor and comes to rest at `y ≈ 2.015` (the `2.0` floor surface plus the `0.015` contact offset we measured in lesson 1).

## Dynamic vs Kinematic

| Body Type | How it works | When to use it |
|---|---|---|
| `Static` | Never moves | Tilemap floors and walls (lesson 1) |
| `Kinematic` | No gravity, ignores solid blocks; code computes positions and collisions manually | Shmup ship clamped inside the screen via `MovePosition` |
| `Dynamic` | Physics resolves gravity, standing on floors, hitting walls, and sliding; code only sets velocity | Platformer: reuse the built-in collision solver instead of rewriting one |

One golden rule with `Dynamic`: never overwrite `transform.position` directly. Only set `linearVelocity` and let physics move the body.

## PlayerMotor

Create `Assets/_Platformer/Scripts/Player/PlayerMotor.cs`:

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace Platformer.Player
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D))]
    public sealed class PlayerMotor : MonoBehaviour
    {
        [Header("Input")]
        [SerializeField] private InputActionAsset controls;

        [Header("Run")]
        [SerializeField, Min(0f)] private float moveSpeed = 9f;
        [SerializeField, Min(0.01f)] private float accelTime = 0.12f;
        [SerializeField, Min(0.01f)] private float decelTime = 0.08f;

        [Header("Ground check")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private Vector2 groundBoxSize = new Vector2(1.0f, 0.1f);
        [SerializeField, Min(0f)] private float groundBoxOffset = 0.05f;

        public bool IsGrounded { get; private set; }
        public float MoveInput { get; private set; }
        public int FacingSign { get; private set; } = 1;
        public Vector2 Velocity => body.linearVelocity;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private InputAction moveAction;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            moveAction = controls.FindAction("Gameplay/Move", throwIfNotFound: true);
        }

        private void OnEnable() => moveAction.Enable();
        private void OnDisable() => moveAction.Disable();

        private void Update()
        {
            MoveInput = moveAction.ReadValue<Vector2>().x;
            if (Mathf.Abs(MoveInput) > 0.01f) FacingSign = MoveInput > 0f ? 1 : -1;
        }

        private void FixedUpdate()
        {
            IsGrounded = CheckGround();

            var v = body.linearVelocity;
            v = ApplyRun(v);
            body.linearVelocity = v;
        }

        private bool CheckGround()
        {
            var b = box.bounds;
            var centre = new Vector2(b.center.x, b.min.y - groundBoxOffset);
            return Physics2D.OverlapBox(centre, groundBoxSize, 0f, groundMask) != null;
        }

        private Vector2 ApplyRun(Vector2 v)
        {
            var target = MoveInput * moveSpeed;
            var hasInput = Mathf.Abs(MoveInput) > 0.01f;
            var rate = hasInput ? moveSpeed / accelTime : moveSpeed / decelTime;
            v.x = Mathf.MoveTowards(v.x, target, rate * Time.fixedDeltaTime);
            return v;
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Application.isPlaying && IsGrounded ? Color.green : Color.yellow;
            Gizmos.DrawWireCube(new Vector3(b.center.x, b.min.y - groundBoxOffset, 0f), groundBoxSize);
        }
    }
}
```

### Read input in `Update`, write velocity in `FixedUpdate`

`Update` runs at your display framerate, while `FixedUpdate` ticks at a steady 50 Hz (`Time.fixedDeltaTime = 0.02`). At 144 fps plenty of frames run zero physics steps; at 30 fps a single frame can run two physics steps.

With a held input like `Move` you barely notice the mismatch, but once lesson 3 introduces `Jump` (`WasPressedThisFrame`), reading it inside `FixedUpdate` will randomly drop presses or double-fire them. So we establish one clean rule for the entire series: `Update` only reads input, and `FixedUpdate` pulls `v`, passes it through a pipeline of `Apply*` methods, and writes it back to `body.linearVelocity` (lesson 3 will drop `ApplyJump` and `ApplyGravity` right into this slot).

### `MoveTowards` instead of `Lerp`

`Mathf.MoveTowards(v.x, target, step)` advances linearly by an exact `step`. With `moveSpeed = 9` and `accelTime = 0.12`, velocity climbs at `9 / 0.12 = 75 unit/s²`, which is `+1.5` per physics tick: after exactly 6 ticks (`0.12 s`), it lands dead-on `9`.

`Mathf.Lerp(v.x, target, k)` only covers a fraction of the remaining distance each tick, so mathematically it never reaches the target in the exact time you typed into the Inspector. Giving `decelTime = 0.08` its own shorter time makes stopping feel crisp and responsive the moment you let go of the key.

### Ground detection with `OverlapBox`

`CheckGround` casts a thin `1.0 × 0.1` box `0.05` units beneath the collider's bottom (the yellow box in the collider screenshot above) filtered directly through `groundMask`. Compared to adding a child trigger object at the feet and counting `OnTriggerEnter/Exit`, `OverlapBox` is a single line, never drifts out of sync with the parent collider, draws cleanly as a gizmo, and reuses the exact same pattern for lesson 4's wall detection.

### Wire it onto Player

Attach `PlayerMotor` to `Player`, drag `PlatformerControls` into **Controls**, and set **Ground Mask** to `Ground` only:

![Player Motor Inspector: Controls set to PlatformerControls, Move Speed 9, Accel Time 0.12, Decel Time 0.08, Ground Mask set to Ground](/images/posts/unity-platformer/02/player-motor-inspector.webp)

The number-one mistake at this step is leaving Ground Mask on the default `Everything`: the overlap box immediately hits the player's own collider, so `IsGrounded` stays permanently `true` even in mid-air. Double-check that dropdown.

## Measuring real run velocity

Here is `vx` recorded every `FixedUpdate` tick while holding D for one second and releasing:

![Graph of vx over time: ramps from 0 to 9 in 6 ticks, holds steady at 9, then drops back to 0 in 4 ticks](/images/posts/unity-platformer/02/vx-graph.webp)

Every dot is one physics step. Ramping up takes exactly 6 steps (`0.12 s`) at `+1.5` per step; at full `9 unit/s` speed, crossing the 64-unit room takes roughly 7 seconds. On release, velocity drops by `2.25` per step and hits 0 after 4 steps (`0.08 s`), skidding just `0.27 units` (~4 pixels, under a third of a tile).

Try bumping `Decel Time` up to `0.3` live in Play mode to feel the difference: velocity only drops by `0.6` per step, takes 15 steps to stop, and slides `1.26 units`, feeling like you're running on ice. (Because you're tweaking in Play mode, Unity snaps it right back to `0.08` when you stop.)

## Stopping at the step

Run straight right into the step at `x = 30`:

![Player stopped flush against the one-tile-high step](/images/posts/unity-platformer/02/blocked-by-step.webp)

The character stops at `x = 29.385` (right collider edge at `29.985`, flush with the step face). That's exactly what we want: a Dynamic Rigidbody won't auto-climb a 1-unit ledge, and that step is waiting to be jumped over.

## Sanity check

- Player falls from `y = 6` and settles at `y ≈ 2.015`, with the ground-check gizmo turning green.
- Left/right movement responds immediately on both keyboard and gamepad, and releasing the key skids less than half a tile.
- Running into the step at `x = 30` halts cleanly against the edge.

Horizontal running feels tight and dialed in. In lesson 3, we'll hook up the Jump button, derive gravity and launch velocity from two design numbers, and layer in jump cut, coyote time, and jump buffering to clear that step.
