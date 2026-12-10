---
title: "Platformer #4: Double Jump and Wall Jump, One Button Three Outcomes"
date: "2026-09-28"
lang: en
translationKey: unity-platformer-04-air-moves
series: "platformer"
order: 4
excerpt: "One Space bar, three moves: ground jump, wall jump, or mid-air double jump. Priority order makes or breaks the feel, and a 0.15-second direction lock is what actually lets the player spring off a wall."
coverImage: "/images/posts/unity-platformer/04/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Wall Jump", "Double Jump", "Tutorial"]
published: true
featured: false
---

Ground jumping feels solid now, so let's upgrade our Space bar with two more moves: a mid-air double jump, plus wall sliding and wall jumping to climb that 4-tile-wide shaft we built at the far end of the room back in lesson 1.

![Player sliding down the right wall of the narrow shaft](/images/posts/unity-platformer/04/shaft-slide.webp)

## Priority order for a single Space bar

On every `FixedUpdate` tick while `bufferCounter > 0`, the motor picks which jump to fire using one strict chain of checks:

![Flowchart: when jump is buffered, check coyoteCounter first, then wallCoyoteCounter, then JumpsThisAirtime < maxJumps, otherwise keep the press in the buffer](/images/posts/unity-platformer/04/jump-priority.webp)

Ground jump (`coyoteCounter > 0`) always goes first because it's our strongest jump. Wall jump (`wallCoyoteCounter > 0`) has to sit ahead of double jump (`JumpsThisAirtime < maxJumps`): if you flip those two, pressing Space while sliding down a wall burns your air jump and shoots you straight up the wall instead of kicking you off it. And if all three miss, the press stays alive in the buffer for up to `0.1 s` to catch a landing or wall contact.

## Extended PlayerMotor

Add the `Air jumps` and `Wall` sections, `CheckWall`, and all three branches inside `ApplyJump`:

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace Platformer.Player
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D))]
    public sealed class PlayerMotor : MonoBehaviour
    {
        public enum JumpKind { None, Ground, Air, Wall }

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

        [Header("Air jumps")]
        [SerializeField, Range(1, 3)] private int maxJumps = 2;
        [SerializeField, Range(0.2f, 1.5f)] private float airJumpHeightScale = 0.85f;

        [Header("Wall")]
        [SerializeField] private bool canWallJump = true;
        [SerializeField] private Vector2 wallBoxSize = new Vector2(0.1f, 1.2f);
        [SerializeField, Min(0f)] private float wallBoxOffset = 0.05f;
        [SerializeField, Min(0f)] private float wallSlideSpeed = 4f;
        [SerializeField, Range(0.2f, 1.5f)] private float wallJumpHeightScale = 0.9f;
        [SerializeField, Min(0f)] private float wallJumpPush = 10f;
        [SerializeField, Min(0f)] private float wallJumpLock = 0.15f;
        [SerializeField, Min(0f)] private float wallCoyoteTime = 0.1f;

        [Header("Forgiveness")]
        [SerializeField, Min(0f)] private float coyoteTime = 0.1f;
        [SerializeField, Min(0f)] private float jumpBufferTime = 0.1f;

        [Header("Ground check")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private Vector2 groundBoxSize = new Vector2(1.0f, 0.1f);
        [SerializeField, Min(0f)] private float groundBoxOffset = 0.05f;

        public float Gravity => 2f * jumpHeight / (timeToApex * timeToApex);
        public float JumpVelocity => Gravity * timeToApex;
        public float AirJumpVelocity => Mathf.Sqrt(2f * Gravity * jumpHeight * airJumpHeightScale);
        public float WallJumpVelocity => Mathf.Sqrt(2f * Gravity * jumpHeight * wallJumpHeightScale);

        public bool IsGrounded { get; private set; }
        public int WallSign { get; private set; }
        public bool IsWallSliding { get; private set; }
        public float MoveInput { get; private set; }
        public bool JumpHeld { get; private set; }
        public int FacingSign { get; private set; } = 1;
        public int JumpsThisAirtime { get; private set; }
        public JumpKind LastJump { get; private set; }
        public Vector2 Velocity => body.linearVelocity;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private InputAction moveAction, jumpAction;
        private float coyoteCounter, wallCoyoteCounter, bufferCounter, wallLockCounter;
        private int lastWallSign;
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
            UpdateFacing();
        }

        private void FixedUpdate()
        {
            var wasGrounded = IsGrounded;
            IsGrounded = CheckGround();
            WallSign = IsGrounded ? 0 : CheckWall();

            if (IsGrounded) { coyoteCounter = coyoteTime; if (!wasGrounded) JumpsThisAirtime = 0; }
            else coyoteCounter -= Time.fixedDeltaTime;

            if (WallSign != 0) { wallCoyoteCounter = wallCoyoteTime; lastWallSign = WallSign; }
            else wallCoyoteCounter -= Time.fixedDeltaTime;

            bufferCounter -= Time.fixedDeltaTime;
            wallLockCounter -= Time.fixedDeltaTime;

            var v = body.linearVelocity;
            v = ApplyRun(v);
            v = ApplyJump(v);
            v = ApplyGravity(v);
            body.linearVelocity = v;
        }

        private void UpdateFacing()
        {
            if (wallLockCounter > 0f) return;
            if (Mathf.Abs(MoveInput) > 0.01f) FacingSign = MoveInput > 0f ? 1 : -1;
        }

        private bool CheckGround()
        {
            var b = box.bounds;
            var centre = new Vector2(b.center.x, b.min.y - groundBoxOffset);
            return Physics2D.OverlapBox(centre, groundBoxSize, 0f, groundMask) != null;
        }

        private int CheckWall()
        {
            if (!canWallJump) return 0;
            var b = box.bounds;
            var right = new Vector2(b.max.x + wallBoxOffset, b.center.y);
            var left  = new Vector2(b.min.x - wallBoxOffset, b.center.y);
            if (Physics2D.OverlapBox(right, wallBoxSize, 0f, groundMask) != null) return 1;
            if (Physics2D.OverlapBox(left,  wallBoxSize, 0f, groundMask) != null) return -1;
            return 0;
        }

        private Vector2 ApplyRun(Vector2 v)
        {
            if (wallLockCounter > 0f) return v;
            var target = MoveInput * moveSpeed;
            var hasInput = Mathf.Abs(MoveInput) > 0.01f;
            var rate = hasInput ? moveSpeed / accelTime : moveSpeed / decelTime;
            if (!IsGrounded) rate *= airControl;
            v.x = Mathf.MoveTowards(v.x, target, rate * Time.fixedDeltaTime);
            return v;
        }

        private Vector2 ApplyJump(Vector2 v)
        {
            if (bufferCounter > 0f)
            {
                if (coyoteCounter > 0f)
                {
                    v.y = JumpVelocity;
                    Consume(JumpKind.Ground);
                    JumpsThisAirtime = 1;
                    coyoteCounter = 0f;
                }
                else if (canWallJump && wallCoyoteCounter > 0f)
                {
                    v.y = WallJumpVelocity;
                    v.x = -lastWallSign * wallJumpPush;
                    FacingSign = -lastWallSign;
                    wallLockCounter = wallJumpLock;
                    wallCoyoteCounter = 0f;
                    Consume(JumpKind.Wall);
                    JumpsThisAirtime = 1;
                }
                else if (JumpsThisAirtime < maxJumps)
                {
                    v.y = AirJumpVelocity;
                    Consume(JumpKind.Air);
                    JumpsThisAirtime++;
                }
            }

            if (!JumpHeld && v.y > 0f && JumpsThisAirtime > 0 && !jumpCutDone)
            {
                v.y *= jumpCutMultiplier;
                jumpCutDone = true;
            }
            return v;
        }

        private void Consume(JumpKind kind)
        {
            bufferCounter = 0f;
            jumpCutDone = false;
            LastJump = kind;
        }

        private Vector2 ApplyGravity(Vector2 v)
        {
            if (IsGrounded && v.y <= 0f) { v.y = 0f; IsWallSliding = false; return v; }

            var pushingIntoWall = WallSign != 0 && Mathf.Sign(MoveInput) == WallSign && Mathf.Abs(MoveInput) > 0.01f;
            IsWallSliding = canWallJump && pushingIntoWall && v.y <= 0f;

            var g = Gravity * (v.y < 0f ? fallGravityMultiplier : 1f);
            v.y -= g * Time.fixedDeltaTime;
            var floor = IsWallSliding ? -wallSlideSpeed : -maxFallSpeed;
            if (v.y < floor) v.y = floor;
            return v;
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Application.isPlaying && IsGrounded ? Color.green : Color.yellow;
            Gizmos.DrawWireCube(new Vector3(b.center.x, b.min.y - groundBoxOffset, 0f), groundBoxSize);
            Gizmos.color = Application.isPlaying && WallSign != 0 ? Color.magenta : Color.gray;
            Gizmos.DrawWireCube(new Vector3(b.max.x + wallBoxOffset, b.center.y, 0f), wallBoxSize);
            Gizmos.DrawWireCube(new Vector3(b.min.x - wallBoxOffset, b.center.y, 0f), wallBoxSize);
            Gizmos.color = Color.cyan;
            Gizmos.DrawLine(new Vector3(b.min.x, b.min.y + jumpHeight, 0f), new Vector3(b.max.x, b.min.y + jumpHeight, 0f));
        }
    }
}
```

The `LastJump` property records which kind of jump just fired so lesson 6 can tell a normal jump apart from a double-jump flip animation.

![Player Motor Inspector: Air jumps has Max Jumps 2 and Air Jump Height Scale 0.85; Wall has Can Wall Jump, Wall Box Size 0.1 x 1.2, Wall Slide Speed 4, Wall Jump Push 10, Wall Jump Lock 0.15, and Wall Coyote Time 0.1](/images/posts/unity-platformer/04/motor-inspector-air-wall.webp)

## Double jump

With `maxJumps = 2`, every airtime gives you at most one ground jump and one air jump (`JumpsThisAirtime` resets to `0` on landing). The second jump scales height by `airJumpHeightScale = 0.85` (`4.675 units`), which gives launch velocity `√(2gh) = √(2 × 68.75 × 5.5 × 0.85) ≈ 25.35`. The motor overwrites `v.y` directly rather than adding to it so the air jump always reaches the same height whether you hit Space while still rising or already plummeting. Because `Consume` resets `jumpCutDone = false`, releasing early also cuts double jumps and wall jumps just like a ground jump.

![Height graph: first jump peaks at 5.225, second press at the apex brings total height to 9.63, still below platform 2 at 10](/images/posts/unity-platformer/04/double-jump-y.webp)

Tapping Space again right at the apex of the first jump peaks at `9.63 units` (`5.225 + 4.41`, with the same half-step offset from lesson 3). Platform 2 sits 10 tiles above the floor, so a double jump can't shortcut straight from the floor to platform 2, keeping it in its intended role for saving missed jumps or stretching horizontal reach.

## Detecting walls with two thin boxes

`CheckWall` reuses the exact `OverlapBox` pattern from lesson 2 turned sideways: two `0.1 × 1.2` boxes offset `0.05` units past each side of the collider, running only when `!IsGrounded`, returning `1` (right wall), `-1` (left wall), or `0`.

![Scene view while pressed against a wall: two magenta wall-check boxes shorter than the collider at both ends, and the yellow ground-check box under the feet](/images/posts/unity-platformer/04/wall-probe-gizmo.webp)

The boxes are `1.2` units tall (shorter than the `1.7` collider by `0.25` on each end) to avoid false hits on platform corners. If you make them the full `1.7` tall, the very tick you run off the right edge of platform 1, the bottom of the left probe clips the platform corner and reports a wall on the left, easily turning a normal jump into an accidental wall kick back into the ledge.

## Wall sliding

`IsWallSliding` only engages when all three conditions hold: a wall is next to you, you're holding input into that wall, and you're moving downward (`v.y <= 0`). When active, fall speed caps at `-wallSlideSpeed = -4` instead of `-32`. Checking `v.y <= 0` alongside `PM_NoFriction` from lesson 2 guarantees that jumping upward right against a wall never gets slowed down; braking only kicks in once you start descending.

Measured by dropping into the shaft while holding right: vertical speed stays locked at `-4.00` across 127 physics steps (~2.5 seconds) at `x = 53.385`.

## Wall jump and the `0.15 s` direction lock

On a wall jump (including the `wallCoyoteTime = 0.1 s` grace window right after leaving a wall), the motor sets `v.y = WallJumpVelocity ≈ 26.09` (90% of a standard jump), `v.x = -lastWallSign × 10` (faster than the `9` run speed for a distinct kick), flips `FacingSign` away from the wall, and starts `wallLockCounter = 0.15`.

Try setting `Wall Jump Lock = 0`, jumping into the shaft, holding into the wall, and pressing Space to see what breaks:

![Two graphs: vx after wall jump shows the unlocked version snapping back on the very next tick while the locked version holds -10 for 8 ticks; distance from wall shows unlocked peaking at 1.06 before sticking back to the wall, while locked reaches 2.46](/images/posts/unity-platformer/04/walljump-lock.webp)

Without the lock (red line), the player is still holding toward the wall, so air control drags `v.x` right back toward `+9` on the very next physics step: the character barely separates `1.06 units` before getting sucked straight back onto the same wall `0.4 s` later. With the `0.15 s` lock (blue line), `ApplyRun` and `UpdateFacing` ignore input for 8 ticks, holding `-10` to push the character `2.46 units` away (almost all the way to the opposite wall at `2.77`), giving the player plenty of time to flip their direction toward the other wall.

## Wall jumping preserves your double jump

Notice the wall-jump branch assigns `JumpsThisAirtime = 1` instead of incrementing it, so every wall kick leaves you with one backup double jump in the tank. That lets players climb shafts of any height and still recover from a sloppy kick. If your game should forbid double jumping after a wall jump, changing that single line is all it takes.

## Sanity check

- Press Space twice from the floor: the second press boosts you higher, and a third press does nothing.
- Jump into the shaft at the far right and hold into the wall: smooth descent at `-4 unit/s`.
- While sliding, hit Space and flip direction: bounce back and forth all the way to the top of the shaft.
- Temporarily set `Wall Jump Lock = 0` and wall-jump while holding into the wall to feel the instant snap-back, then put it back to `0.15`.

Our full movement toolkit (run, jump, double jump, wall slide, and wall jump) is in place. In lesson 5, we'll finally unchain the camera sitting frozen in the corner since lesson 0 and build `CameraFollow` with a dead zone, look-ahead, vertical platform snapping, and clean room-edge clamping across our 64 × 36 room.
