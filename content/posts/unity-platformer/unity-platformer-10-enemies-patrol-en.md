---
title: "Platformer #10: Patrolling Enemies That Never Walk Off Ledges"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-10-enemies-patrol
series: "platformer"
order: 10
excerpt: "Two forward probes (a floor raycast and a wall overlap box) for Kinematic enemies moving with MovePosition, turning cleanly at ledges within 0.04 units, dying to StompCheck stomps, and killing the player on side contact."
coverImage: "/images/posts/unity-platformer/10/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Enemy AI", "Physics 2D", "Tutorial"]
published: true
featured: false
---

Our room now has gems, breakable boxes, and an exit, so it is time to bring it to life. In lesson 10, we build our first patrolling enemy: it paces back and forth across a platform without ever walking off the ledge, turns around whenever it meets a wall or wooden crate, dies when stomped from above, and sends the player straight back to their checkpoint on side contact.

## Probing ahead instead of straight down

If you wait until the floor disappears directly under the enemy's center before turning around, half of its body is already hanging out in mid-air (and because a Kinematic body ignores gravity, it looks like it is standing on thin air). The clean solution is placing two probes slightly ahead in the direction of travel:

| Probe | Shape | Position & size | Turn condition |
|---|---|---|---|
| Floor probe (`GroundAhead`) | Downward raycast | `0.2` ahead of front collider edge, depth `0.6` | Misses `Ground` (ledge ahead) |
| Wall probe (`WallAhead`) | Thin OverlapBox | Thickness `0.12`, right off front edge (gap `0.02`) | Hits `Ground` (wall or crate ahead) |

![Left: cyan floor ray hits the grass, enemy keeps walking. Right: enemy approaches the ledge, ray steps past the edge and misses, enemy turns around. Red box on the left side is the wall probe](/images/posts/unity-platformer/10/probes-mid-vs-edge.webp)

Green outlines the collider, cyan shows the floor raycast, and red marks the wall probe box. On the right, the front edge of the collider is still 0.16 units back from the drop-off, yet the ray has already stepped into empty air, so the enemy turns smoothly right on top of the platform.

## Derive wall probe height from the collider

Here is a sneaky trap I actually hit while building the boss in lesson 12: if you hardcode the wall probe height (say `1.2`) and later shrink the enemy's collider, the probe pokes out below the feet and intersects the very floor it is standing on, tricking the enemy into thinking a wall is permanently in front of it and locking it in place. Always derive the probe height from `body.bounds.size.y - margin * 2f` so it stays tucked safely inside the body.

Create the shared helper `Assets/_Platformer/Scripts/Common/Probe.cs`:

```csharp
using UnityEngine;

namespace Platformer.Common
{
    public static class Probe
    {
        public static bool WallAhead(Collider2D body, int direction, LayerMask mask,
                                     float thickness = 0.12f, float margin = 0.25f, float gap = 0.02f)
        {
            var b = body.bounds;
            var height = Mathf.Max(0.1f, b.size.y - margin * 2f);
            var edgeX = direction > 0 ? b.max.x : b.min.x;
            var centre = new Vector2(edgeX + direction * (thickness * 0.5f + gap), b.center.y);
            return Physics2D.OverlapBox(centre, new Vector2(thickness, height), 0f, mask) != null;
        }

        public static void WallProbeShape(Collider2D body, int direction, out Vector2 centre, out Vector2 size,
                                          float thickness = 0.12f, float margin = 0.25f, float gap = 0.02f)
        {
            var b = body.bounds;
            size = new Vector2(thickness, Mathf.Max(0.1f, b.size.y - margin * 2f));
            var edgeX = direction > 0 ? b.max.x : b.min.x;
            centre = new Vector2(edgeX + direction * (thickness * 0.5f + gap), b.center.y);
        }
    }
}
```

`WallAhead` and `WallProbeShape` share the exact same math, so the gizmo drawn in Scene view always matches the live physics box. With a `1.7`-tall collider and `margin = 0.25`, the probe is `1.2` tall, vertically aligned with the collider center, and offset `0.02` outside the front face.

## PatrolEnemy

Unlike the player's Dynamic Rigidbody2D affected by gravity, our patrolling enemy uses a **Kinematic** Rigidbody2D driven by `MovePosition`: it does not need gravity, the player cannot shove it backward or knock it off a ledge by running into it, and Dynamic-Kinematic contacts still fire `OnCollisionEnter2D` normally.

Create `Assets/_Platformer/Scripts/Enemies/PatrolEnemy.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D), typeof(SpriteRenderer))]
    public sealed class PatrolEnemy : MonoBehaviour
    {
        [Header("Patrol")]
        [SerializeField, Min(0f)] private float speed = 3f;
        [Tooltip("Start facing: -1 left, +1 right.")]
        [SerializeField] private int startDirection = -1;

        [Header("Sensing")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField, Min(0f)] private float probeAhead = 0.2f;
        [SerializeField, Min(0f)] private float probeDepth = 0.6f;
        [SerializeField, Min(0.02f)] private float wallThickness = 0.12f;
        [SerializeField, Min(0f)] private float wallMargin = 0.25f;
        [SerializeField, Min(0f)] private float turnDelay = 0.1f;

        [Header("Stomp")]
        [SerializeField, Min(0f)] private float bounceVelocity = 20f;
        [SerializeField, Min(0f)] private float deathLinger = 0.35f;

        [Header("Looks")]
        [SerializeField] private Sprite[] walkFrames;
        [SerializeField] private Sprite[] hitFrames;
        [SerializeField, Min(1f)] private float fps = 20f;

        public bool IsDead { get; private set; }
        public int Direction { get; private set; }
        public System.Action<PatrolEnemy> Killed;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private float turnCooldown;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            body.bodyType = RigidbodyType2D.Kinematic;
            body.freezeRotation = true;
            Direction = startDirection >= 0 ? 1 : -1;
        }

        private void OnEnable()
        {
            IsDead = false;
            if (seq != null && walkFrames != null && walkFrames.Length > 0) seq.Play(walkFrames, fps, true);
        }

        private void FixedUpdate()
        {
            if (IsDead) return;
            turnCooldown -= Time.fixedDeltaTime;
            // Without the cooldown, an enemy standing where NEITHER side has floor
            // (placed too high, or on a 1-tile pillar) flips every physics step and
            // vibrates in place instead of walking.
            if (turnCooldown <= 0f && (!GroundAhead() || WallAhead()))
            {
                Direction = -Direction;
                turnCooldown = turnDelay;
            }
            body.MovePosition(body.position + new Vector2(Direction * speed * Time.fixedDeltaTime, 0f));
            sr.flipX = Direction > 0;
        }

        private bool GroundAhead()
        {
            var b = box.bounds;
            var edgeX = Direction > 0 ? b.max.x : b.min.x;
            var origin = new Vector2(edgeX + Direction * probeAhead, b.min.y + 0.05f);
            return Physics2D.Raycast(origin, Vector2.down, probeDepth, groundMask).collider != null;
        }

        private bool WallAhead() => Probe.WallAhead(box, Direction, groundMask, wallThickness, wallMargin);

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (IsDead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            if (StompCheck.IsStomp(other, box, motor.Velocity))
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, bounceVelocity);
                Die();
            }
            else
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(name);
            }
        }

        public void Die()
        {
            if (IsDead) return;
            IsDead = true;
            box.enabled = false;
            Killed?.Invoke(this);
            if (seq != null && hitFrames != null && hitFrames.Length > 0) seq.Play(hitFrames, fps, false);
            Invoke(nameof(HideNow), deathLinger);
        }

        private void HideNow() => gameObject.SetActive(false);

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            var dir = Application.isPlaying ? Direction : (startDirection >= 0 ? 1 : -1);
            var edgeX = dir > 0 ? b.max.x : b.min.x;
            var origin = new Vector3(edgeX + dir * probeAhead, b.min.y + 0.05f, 0f);
            Gizmos.color = Color.cyan;
            Gizmos.DrawLine(origin, origin + Vector3.down * probeDepth);
            Gizmos.color = Color.red;
            Probe.WallProbeShape(bc, dir, out var wc, out var ws, wallThickness, wallMargin);
            Gizmos.DrawWireCube(wc, ws);
        }
    }
}
```

A few small details worth highlighting in this script:

- Every physics step, the enemy advances `3 × 0.02 = 0.06` units via `MovePosition`. Since the source sprite faces left, `sr.flipX = Direction > 0`.
- `GroundAhead` starts its ray `0.05` above the collider bottom so it never originates inside the floor collider; a depth of `0.6` reaches `0.55` below the feet, shorter than a full tile so it never mistakes a lower ledge underneath for solid ground.
- `Touch` hooks into both `OnCollisionEnter2D` and `OnTriggerEnter2D` to stay consistent with trigger-based enemies later. Stomping calls `StompCheck.IsStomp` and gives a fixed `bounceVelocity = 20` (independent of fall height so bounce arcs stay predictable); side contact calls `PlayerLife.Kill(name)`.
- `Die` disables the collider right away to prevent corpse hits, plays the 5-frame Hit clip (0.25 s), and hides the enemy after `0.35 s`.

## Placing enemies in the scene

Slice `Run.png` (576 × 48 -> 12 frames) and `Hit.png` (240 × 48 -> 5 frames) for both `Enemies/Jumper1` and `Enemies/Jumper2` into `48 × 48` cells with pivot `Bottom Center`.

Next, add User Layer `Enemy` and Sorting Layer `Enemies` (dragged between `Default` and `Player`). Do not forget the Layer Collision Matrix: check `Enemy × Player` and `Enemy × Ground`, and uncheck `Enemy × Enemy`, `Enemy × Pickup`, and `Enemy × Interactable` so enemies never block each other, steal gems, or trigger checkpoints for the player.

Create a parent GameObject `Enemies`, and inside it build `Enemy_A` (layer `Enemy`):

| Component | Key settings |
|---|---|
| `Sprite Renderer` | `Run_0` (Jumper1), Sorting Layer `Enemies` |
| `Sprite Sequence` | Uncheck `Play On Enable`, leave `Frames` empty |
| `Rigidbody 2D` | `Kinematic`, check `Freeze Rotation Z` |
| `Box Collider 2D` | Size `(1.6, 1.7)`, Offset `(0, 0.85)`, uncheck `Is Trigger` |
| `Patrol Enemy` | Ground Mask `Ground`, 12 Walk Frames, 5 Hit Frames, keep remaining defaults |

![Inspector for Enemy_A: layer Enemy, Rigidbody 2D Kinematic with Freeze Rotation Z, Box Collider 2D offset 0 0.85 size 1.6 1.7](/images/posts/unity-platformer/10/enemy-body-inspector.webp)

![Inspector for Patrol Enemy: Speed 3, Start Direction -1, Ground Mask Ground, Probe Ahead 0.2, Probe Depth 0.6, Wall Thickness 0.12, Wall Margin 0.25, Turn Delay 0.1, Bounce Velocity 20, Death Linger 0.35, 12 Walk Frames, 5 Hit Frames, Fps 20](/images/posts/unity-platformer/10/patrol-inspector.webp)

Because lesson 9's wooden boxes also live on `Ground`, floor-patrolling enemies automatically treat crates as walls and turn around in front of them.

### Getting the elevation right and why `turnDelay` matters

Since the pivot sits at the feet, `y` equals the exact surface height of the floor:

| Surface | Elevation `y` | Enemy placed at |
|---|---|---|
| Room floor | `2` | (for testing) |
| Platform 1 | `7` | `Enemy_A` at `(14, 7, 0)`, `Start Direction = -1` |
| Platform 3 | `17` | `Enemy_B` at `(40, 17, 0)`, swap sprites to `Jumper2` |

Kinematic bodies do not fall under gravity: if you accidentally drop an enemy more than `0.55` units above a platform, its floor ray hits empty air on both sides.

![Left: enemy placed accurately, feet flush on the platform and floor ray piercing the grass. Right: enemy placed 1.5 units too high, floor ray dangling in mid-air](/images/posts/unity-platformer/10/placement-right-vs-high.webp)

I deliberately raised an enemy `1.5` units above a platform to see what happens: with `turnDelay = 0`, it flipped direction 301 times in 6 seconds (every single 50 Hz physics step), looking completely frozen with zero errors. With `turnDelay = 0.1`, it visibly waddles back and forth 0.36 units every 0.12 s, immediately screaming that its `y` coordinate is wrong. Whenever you place an enemy, click it in Scene view and glance at the cyan ray tip to make sure it pierces the floor.

## Verification

Recording both enemies' positions on every physics step for 12 seconds:

| Enemy | Platform | Measured turn points | Expected (edge ± 1.0) |
|---|---|---|---|
| `Enemy_A` | Platform 1 (`x = 8..17`) | `8.96` and `16.04` | `9.0` and `16.0` |
| `Enemy_B` | Platform 3 (`x = 34..43`) | `34.96` and `42.04` | `35.0` and `42.0` |

The expected turn point is `edge ± (half collider 0.8 + probeAhead 0.2) = edge ± 1.0`. The `0.04` difference is smaller than a single `0.06` step, proving each enemy turns on the very first step its ray clears the ledge; each pass takes `7.08 / 3 = 2.36` seconds. Testing the wall probe with a temporary enemy between `Box_1` and `Box_2` turned at `21.60` and `26.40` (expected `21.63` and `26.37`, equal to `box face ± (0.8 + 0.12 + 0.02)`).

Dropping the player from `y = 11` onto `Enemy_A`: contacts after 0.20 s (feet 0.01 above the collider top), bounces `2.73` units high, 0 deaths.

![Three frames: player drops onto the enemy's head, stomps and bounces upward, enemy vanishes](/images/posts/unity-platformer/10/stomp-enemy.webp)

Running sideways into `Enemy_B` on platform 3: dies after 0.20 s at `x = 37.93` (reason `Enemy_B`), while the enemy takes zero knockback and continues patrolling.

![Two frames: player runs into the enemy from the side, then vanishes in the disappear VFX burst while the enemy keeps walking](/images/posts/unity-platformer/10/side-touch.webp)

### Stress-testing `respawnGrace`

Temporarily placing an enemy patrolling across `Checkpoint_2` (`x = 22`), activating the flag, and standing still for 8 seconds: with `respawnGrace = 0`, the player died 6 times (two of those deaths happened just 0.02 s after respawning, literally a single physics step); with `respawnGrace = 1.2`, it dropped to 3 deaths with the earliest at 2.18 s. `respawnGrace` breaks death loops everywhere, though the real fix is still never routing an enemy across a checkpoint (delete that test enemy once you finish checking).

Our foundational patrolling enemy is done. In lesson 11, we expand the roster with three brand-new enemy archetypes (Charger, a pooled Cannon, and Flyer) all reading from one shared `ScriptableObject`.
