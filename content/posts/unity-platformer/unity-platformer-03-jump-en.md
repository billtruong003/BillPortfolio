---
title: "Platformer #3: Jumping Exactly 5 Tiles High, Calculated Not Guessed"
date: "2026-09-28"
lang: en
translationKey: unity-platformer-03-jump
series: "platformer"
order: 3
excerpt: "How much jump force clears a 5-tile ledge? Derive gravity and launch velocity from two design numbers, then add jump cut, coyote time, and jump buffering. Every single number is measured."
coverImage: "/images/posts/unity-platformer/03/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Jump", "Game Feel", "Tutorial"]
published: true
featured: false
---

At the end of lesson 2 our character ran smoothly across the floor, only to get stopped dead in front of a one-tile step. Time for the centerpiece of any platformer: jumping.

Pretty much everyone who builds a platformer in Unity has played the guessing game of typing `10`, `15`, `12` into a jump force field, and the second you touch gravity, all your numbers fall apart. In lesson 3 we flip that around: pick two design numbers first (jump height and time to apex), then let basic physics math calculate gravity and launch velocity for us. From there we layer on the three mechanics that make jumping actually feel great: releasing early for a short hop (jump cut), jumping right after leaving a ledge (coyote time), and pressing early right before landing (jump buffer).

## Two design numbers

Platform 1 from lesson 1 sits exactly 5 tiles above the floor. Adding half a tile of breathing room so the player doesn't need pixel-perfect timing, we pick:

- `jumpHeight = 5.5` (units): how high the feet rise when holding the button through the full jump.
- `timeToApex = 0.4` (seconds): how long it takes from takeoff to reach the peak.

When launching upward at speed `v` under constant gravity `g`, vertical velocity reaches 0 at the apex after `t = v / g`, reaching height `h = v² / 2g`. Solving backwards for `g` and `v`:

```
g = 2h / t²   = 2 × 5.5 / 0.4²  = 68.75 unit/s²
v = g × t     = 68.75 × 0.4     = 27.5 unit/s
```

Want a snappier ascent? Just lower `timeToApex`: the formulas automatically raise both gravity and launch velocity together so the peak stays right at `5.5`.

## Let the motor compute its own gravity

A gravity of `68.75` works out to roughly `Gravity Scale ≈ 7` on a Rigidbody 2D (against Physics 2D's default `9.81`). Instead of relying on `Gravity Scale`, we set `body.gravityScale = 0` in `Awake` and apply gravity ourselves in the motor for two reasons: seeing `7` in the Inspector tells you nothing about your design intent, and we also want faster falling than rising (`fallGravityMultiplier = 1.6`) plus a terminal velocity cap (`maxFallSpeed = 32`) all living cleanly in one function. The Rigidbody stays `Dynamic` so Unity's physics still handles floor and wall collisions just like lesson 2.

## PlayerMotor with jumping

Update `PlayerMotor.cs` to add `airControl`, the `Jump` input, our jump design parameters, `ApplyJump`, `ApplyGravity`, and the coyote and buffer counters:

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
        [SerializeField, Range(0f, 1f)] private float airControl = 0.7f;

        [Header("Jump (design numbers)")]
        [SerializeField, Min(0.1f)] private float jumpHeight = 5.5f;
        [SerializeField, Min(0.05f)] private float timeToApex = 0.4f;
        [SerializeField, Min(1f)] private float fallGravityMultiplier = 1.6f;
        [SerializeField, Range(0f, 1f)] private float jumpCutMultiplier = 0.4f;
        [SerializeField, Min(0f)] private float maxFallSpeed = 32f;

        [Header("Forgiveness")]
        [SerializeField, Min(0f)] private float coyoteTime = 0.1f;
        [SerializeField, Min(0f)] private float jumpBufferTime = 0.1f;

        [Header("Ground check")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private Vector2 groundBoxSize = new Vector2(1.0f, 0.1f);
        [SerializeField, Min(0f)] private float groundBoxOffset = 0.05f;

        public float Gravity => 2f * jumpHeight / (timeToApex * timeToApex);
        public float JumpVelocity => Gravity * timeToApex;

        public bool IsGrounded { get; private set; }
        public float MoveInput { get; private set; }
        public bool JumpHeld { get; private set; }
        public int FacingSign { get; private set; } = 1;
        public int JumpsThisAirtime { get; private set; }
        public Vector2 Velocity => body.linearVelocity;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private InputAction moveAction, jumpAction;
        private float coyoteCounter, bufferCounter;
        private bool jumpCutDone;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            moveAction = controls.FindAction("Gameplay/Move", throwIfNotFound: true);
            jumpAction = controls.FindAction("Gameplay/Jump", throwIfNotFound: true);
            body.gravityScale = 0f;
        }

        private void OnEnable() { moveAction.Enable(); jumpAction.Enable(); }
        private void OnDisable() { moveAction.Disable(); jumpAction.Disable(); }

        private void Update()
        {
            MoveInput = moveAction.ReadValue<Vector2>().x;
            JumpHeld = jumpAction.IsPressed();
            if (jumpAction.WasPressedThisFrame()) bufferCounter = jumpBufferTime;
            if (Mathf.Abs(MoveInput) > 0.01f) FacingSign = MoveInput > 0f ? 1 : -1;
        }

        private void FixedUpdate()
        {
            var wasGrounded = IsGrounded;
            IsGrounded = CheckGround();

            if (IsGrounded) { coyoteCounter = coyoteTime; if (!wasGrounded) JumpsThisAirtime = 0; }
            else coyoteCounter -= Time.fixedDeltaTime;
            bufferCounter -= Time.fixedDeltaTime;

            var v = body.linearVelocity;
            v = ApplyRun(v);
            v = ApplyJump(v);
            v = ApplyGravity(v);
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
            if (!IsGrounded) rate *= airControl;
            v.x = Mathf.MoveTowards(v.x, target, rate * Time.fixedDeltaTime);
            return v;
        }

        private Vector2 ApplyJump(Vector2 v)
        {
            if (bufferCounter > 0f && coyoteCounter > 0f)
            {
                v.y = JumpVelocity;
                bufferCounter = 0f;
                coyoteCounter = 0f;
                JumpsThisAirtime = 1;
                jumpCutDone = false;
            }

            if (!JumpHeld && v.y > 0f && JumpsThisAirtime > 0 && !jumpCutDone)
            {
                v.y *= jumpCutMultiplier;
                jumpCutDone = true;
            }
            return v;
        }

        private Vector2 ApplyGravity(Vector2 v)
        {
            if (IsGrounded && v.y <= 0f) { v.y = 0f; return v; }

            var g = Gravity * (v.y < 0f ? fallGravityMultiplier : 1f);
            v.y -= g * Time.fixedDeltaTime;
            if (v.y < -maxFallSpeed) v.y = -maxFallSpeed;
            return v;
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Application.isPlaying && IsGrounded ? Color.green : Color.yellow;
            Gizmos.DrawWireCube(new Vector3(b.center.x, b.min.y - groundBoxOffset, 0f), groundBoxSize);
            Gizmos.color = Color.cyan;
            Gizmos.DrawLine(new Vector3(b.min.x, b.min.y + jumpHeight, 0f), new Vector3(b.max.x, b.min.y + jumpHeight, 0f));
        }
    }
}
```

Inside `FixedUpdate`, running `ApplyRun -> ApplyJump -> ApplyGravity` in order means the launch tick itself already feels that step's gravity. While standing on the ground (`IsGrounded && v.y <= 0f`), `ApplyGravity` zeroes `v.y` instead of piling up downward velocity, which prevents the character from snapping downward like a rock the moment they walk off a ledge. `airControl = 0.7` scales horizontal acceleration down to 70% in mid-air so turning around mid-jump feels slightly softer than on solid ground.

Save the file and verify the new sections on `PlayerMotor` (Controls and Ground Mask stay wired from lesson 2):

![Player Motor Inspector: Run has Air Control 0.7, Jump has Jump Height 5.5, Time To Apex 0.4, Fall Gravity Multiplier 1.6, Jump Cut Multiplier 0.4, Max Fall Speed 32, and Forgiveness has Coyote Time and Jump Buffer Time at 0.1](/images/posts/unity-platformer/03/player-motor-inspector.webp)

## Real measured jump height

In the Scene view, the cyan gizmo line marks `jumpHeight = 5.5` above the feet, sitting half a tile above platform 1:

![Scene view: player standing beside platform 1 with the cyan line half a tile above the platform top](/images/posts/unity-platformer/03/jump-height-gizmo.webp)

Press Play, stand next to platform 1, and hold Space: at the peak of the jump, the character's feet clear the top of the platform by about a quarter tile:

![Game view at jump apex: the player's feet sit about a quarter tile above platform 1](/images/posts/unity-platformer/03/apex-next-to-platform.webp)

Measured tick by tick, the real height hits **5.225 units** (clearing the ledge by `0.225`), exactly `0.275` shy of `5.5`. That difference comes from Physics 2D's discrete `0.02 s` integration: each step subtracts gravity from velocity first, then moves the body using the reduced velocity. Right on step one, the character moves at `26.125 unit/s` instead of `27.5`, losing exactly half of the first step: `27.5 × 0.02 / 2 = 0.275` (matching to the third decimal place).

If you want to hit `5.5` on the nose, you can add `0.5 × g × dt` to launch velocity; here we keep the formula clean and design platforms around the real `5.225` arc.

As for timing, the character reaches the apex in `0.38 s` and lands at `0.72 s`: the descent only takes `0.34 s` thanks to `fallGravityMultiplier = 1.6`, giving the fall a crisp, weighty snap instead of a floaty symmetric parabola, while capping out at `32 unit/s` right before touchdown.

## Jump cut: release early for a short hop

In `ApplyJump`, if the player releases the jump button while still moving upward, `v.y` gets multiplied by `jumpCutMultiplier = 0.4`:

![Height over time graph: holding the button reaches 5.225, while a light 0.08 s tap peaks at 2.40](/images/posts/unity-platformer/03/y-full-vs-tap.webp)

A quick `0.08 s` tap on Space peaks at `2.40 units` (~46% of a full jump), and holding longer smoothly scales height all the way up to `5.225`.

### Cut once and only once with `jumpCutDone`

There is a subtle bug here that easily passes a casual test: forgetting the `jumpCutDone` flag:

```csharp
if (!JumpHeld && v.y > 0f && JumpsThisAirtime > 0)
    v.y *= jumpCutMultiplier;
```

Without the flag, multiplying by `0.4` repeats on every single upward tick (`0.4`, `0.16`, `0.064`...). Compare the `vy` curves on the exact same `0.08 s` tap:

![Two vy graphs over time: left cuts every tick so vy crashes from 22 to 7.4 to 1.6 and drops immediately; right cuts once so vy drops to 6.9 and decelerates smoothly under gravity](/images/posts/unity-platformer/03/vy-cut-wrong-vs-right.webp)

On the left, vertical speed craters to nearly zero in two ticks, making the jump hit an invisible ceiling in mid-air (only reaching `2.10 units`). On the right, velocity cuts cleanly once to `6.9` and then arcs naturally under gravity.

The `JumpsThisAirtime > 0` check ensures jump cut only applies to player-triggered jumps: walking off a ledge or getting launched upward by an external bounce (like stomping a crate in lesson 9) won't accidentally get cut short. That counter resets to `0` on landing, and in lesson 4 we'll reuse it to count double jumps.

## Coyote time and Jump buffer

Two tiny tweaks that make a huge difference in game feel: without them, players swear the Space bar feels laggy or eats inputs even when your input code is spotless.

| Mechanic | Problem it solves | How it works |
|---|---|---|
| Coyote time (`0.1 s`) | Players naturally hit jump a split second after their feet leave a ledge | `coyoteCounter` refills while `IsGrounded` and counts down in the air; allows jumping while `> 0`, then resets to `0` on launch |
| Jump buffer (`0.1 s`) | Falling players hit jump a split second before their feet touch the floor | `bufferCounter` holds the press for `0.1 s`; the first tick where jumping is legal fires immediately |

Jump buffering also acts as the bridge between `Update` and `FixedUpdate`: if `Update` just set a boolean and cleared it next frame, any tap landing on a frame with no physics tick would vanish. Keeping `bufferCounter` alive for `0.1 s` guarantees a `FixedUpdate` tick always catches it.

One tiny detail: because `coyoteCounter` ticks down on the very first airborne step, `coyoteTime = 0.1` gives an effective 4-tick window (`0.08 s`). If you want a full `0.1 s`, set it to `0.12`.

### Measuring coyote and buffer off platform 1

Run right off the edge of platform 1 and tap Space at three different delays after leaving the ledge:

![Three trajectories off the right edge of platform 1: pressing after 0.06 s jumps and lands on platform 2; pressing after 0.14 s drops straight to the floor; pressing after 0.24 s lands and immediately rebounds off the floor](/images/posts/unity-platformer/03/coyote-buffer-paths.webp)

At `0.06 s` (teal), the character has already dipped to `vy = -3.6` but is still inside the coyote window, launching upward at `26 unit/s` and making the left edge of platform 2. At `0.14 s` (red), coyote time has expired; touchdown happens `0.3 s` later when the buffer has also expired, so the character simply keeps running on the floor. At `0.24 s` (purple), coyote time is long gone, but the floor is only `0.08 s` away, so the buffer holds the press and triggers a full `5.225 unit` jump the instant the feet touch down.

## Sanity check

- Stand next to platform 1 and hold Space: feet clear the ledge, and nudging right lands cleanly on top.
- Tap Space briefly: roughly half-height hop with a smooth arc.
- Run off a ledge and tap Space right after: still jumps; tap Space right before hitting the floor: bounces straight back up on touchdown.
- The step at `x = 30` is now effortless to clear.

Basic jumping feels great now. In lesson 4, we'll put that exact same Space bar to work for both double jumps and wall jumps, sort out their priority order, and add a `0.15 s` wall-jump input lock so the player actually springs away from the wall.
