---
title: "Platformer #12: A Boss You Beat With Your Feet, Not Weapons"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-12-boss
series: "platformer"
order: 12
excerpt: "Our hero has no weapons, so the boss has to create its own openings: telegraph, charge, slam into the wall, and catch its breath. Three stomps that speed up after every hit, a body-fitted collider instead of the 72-pixel cell, and why Vulnerable and Dangerous must stay separate."
coverImage: "/images/posts/unity-platformer/12/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Boss", "State Machine", "Tutorial"]
published: true
featured: false
---

We made it to lesson 12, which means it's boss time! One fun constraint of this art pack is that our character has no weapons or attack animations at all, just running, jumping, and stomping. So instead of a ranged bullet-sponge fight, we'll design the Brute boss to create its own openings: pause to telegraph, charge full speed into a wall, and stand there catching its breath while you drop down for a stomp.

![Four frames of the fight: the boss pauses to telegraph, charges with its tongue sweeping out, slams into the wall and stands winded while the player jumps up, and flashes after getting stomped](/images/posts/unity-platformer/12/boss-cycle.webp)

## The fight loop and escalating pace

The boss charges back and forth between two walls on a readable rhythm rather than chasing the player relentlessly, so the top of the ledge is always a safe perch to time your drop:

| State | Behavior | Duration | On contact |
|---|---|---|---|
| `Idle` | Waits for the player to enter the arena | until player spotted | Kills player |
| `Telegraph` | Pauses in place to warn | `0.9 s` | Kills player |
| `Charge` | Charges forward at `13` units/s | until hitting a wall | Kills player |
| `Recover` | Catches its breath after impact | `1.8 s` | **Stompable** |
| `Hurt` | Flashes after taking a stomp | `0.8 s` | Safe |
| `Dead` | Goes down, disables collider | | Safe |

Three numbers set the feel of the fight: `Telegraph 0.9s` is your reaction window (drop it to `0.3s` and it feels unfair, push it to `2s` and it drags); `Charge 13` units/s is faster than our run speed of `9`, so you can't outrun it and have to hop onto the ledge; `Recover 1.8s` gives you just enough time to drop in and punish (push it to `4s` and the tension vanishes). Once `Recover` or `Hurt` finishes, the boss flips around and goes straight into `Telegraph`.

Instead of drawing or scripting new attack phases from scratch, we can use a tiny trick that works wonders: after every hit, both `Telegraph` and `Recover` multiply by `rampPerHit = 0.75`. The tempo tightens with every stomp, and by the final hit you can really feel the adrenaline kick in:

| Hits taken | Telegraph | Recover |
|---|---|---|
| 0 (opening) | `0.90 s` | `1.80 s` |
| After 1 hit | `0.68 s` | `1.35 s` |
| After 2 hits | `0.51 s` | `1.01 s` |

## The arena

Duplicate your current scene as `Room_Boss` (`Ctrl+D` in Project) and delete the `Enemy_Cannon` on the right pillar. Use the Tile Palette **Eraser (D)** to clear both tall columns at `x = 48..49` and `x = 54..55` (`y = 2..22`), then switch to **Brush (B)** with `RT_Grass` and paint a 4 × 4 ledge block at `x = 48..51, y = 2..5`.

![Scene view: on the left is a 4-tile ledge block with its top surface at y = 6; on the right is the arena from x 52 to 62 with the boss standing at x 58 in front of the trophy](/images/posts/unity-platformer/12/arena.webp)

A 4-tile ledge is shorter than a regular jump (`5.2` units), so you can comfortably perch at `y = 6`, while the 10-tile arena (`x = 52..62`) holds Gem 4 and the level exit. One quick heads-up that can trip you up later: editing tiles through the Tile Palette updates colliders automatically, but if you ever modify tiles from code at runtime, `TilemapCollider2D` does not notify the composite on its own and `CompositeCollider2D` will keep the old invisible walls around. When that happens, force a geometry rebuild like this:

```csharp
tilemapCollider.enabled = false;
tilemapCollider.enabled = true;
composite.GenerateGeometry();
```

## Pivot and body-fitted collider (72 × 48 cell)

Slice all 5 sheets inside `Enemies/Brute` (`Idle`, `Run`, `Run_Attack`, `Attack`, `Hit`) with Grid By Cell Size `72 × 48`. If you zoom into a cell, you'll see the boss's actual body is only 27 pixels wide on the right half (`35..62`, center `48.5`), while the empty left half is reserved for the sweeping tongue in `Run_Attack` and `Attack`:

![Two zoomed-in 72 x 48 cells: in Idle the boss body sits shifted to the right half with its body center at 48.5 pixels while the cell center is at 36 pixels; in Run_Attack the tongue sweeps all the way to the left edge](/images/posts/unity-platformer/12/brute-cell.webp)

Using `Bottom Center` (`x = 36`) offsets the pivot left by `12.5` pixels (`0.78` units). In my first pass I also sized the collider to `2.6 × 2.6` around the full cell, which meant the player died half a tile away in empty air on the left while stomping right onto the boss's head missed into thin air:

![Red 2.6 x 2.6 cell-sized collider shifted way left and towering over the boss's head, compared with the green 1.7 x 1.6 body-fitted collider hugging the boss snugly](/images/posts/unity-platformer/12/collider-cell-vs-body.webp)

When slicing all 5 sheets, set **Pivot** to `Custom` at `(0.6736, 0)` (`48.5 / 72`) and click **Apply**. Now when `flipX` flips the sprite, the body pivots cleanly around its true center instead of teleporting sideways. In `Enemy_Brute`, shrink the collider down to `1.7 × 1.6` with offset `(0, 0.8)`.

## Brute's EnemyData

Create `Enemy_Brute` (**Create > Platformer > Enemy Data**): assign `Idle` (11), `Walk` as `Run` (12), `Attack` as `Run_Attack` (12), `Hit` (5), and leave Charge and Stun empty. Set `Sight Range 20`, `Sight Height 6` (forming a `40 × 12` box around the boss so it wakes up as soon as you enter the room), `Bounce Velocity 22` (slightly higher than regular enemies at `20` so you have enough lift to retreat back onto the ledge after a stomp), and enable `Stompable Only When Vulnerable`.

![Inspector of Enemy_Brute: Display Name Brute, Collider Size 1.7 1.6, Offset 0 0.8, Move Speed 3, Charge Speed 13, Sight Range 20, Sight Height 6, Telegraph 0.9, Bounce Velocity 22, Stompable Only When Vulnerable enabled, Idle 11, Walk 12, Attack 12, Hit 5](/images/posts/unity-platformer/12/brute-data-inspector.webp)

## BossBrute.cs

Create `Assets/_Platformer/Scripts/Enemies/BossBrute.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D), typeof(SpriteRenderer))]
    [RequireComponent(typeof(SpriteSequence))]
    public sealed class BossBrute : MonoBehaviour
    {
        public enum State { Idle, Telegraph, Charge, Recover, Hurt, Dead }

        [Header("Data")]
        [SerializeField] private EnemyData data;
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private LayerMask playerMask;
        [SerializeField] private int startDirection = -1;

        [Header("Fight")]
        [SerializeField, Min(1)] private int maxHealth = 3;
        [Tooltip("Seconds the boss stands open after a charge. Shrinks as health drops.")]
        [SerializeField, Min(0.1f)] private float recoverSeconds = 1.8f;
        [Tooltip("Each hit multiplies telegraph and recover time by this. Below 1 = fight speeds up.")]
        [SerializeField, Range(0.4f, 1f)] private float rampPerHit = 0.75f;
        [SerializeField, Min(0f)] private float hurtSeconds = 0.8f;

        [Header("Sensing")]
        [SerializeField, Min(0.02f)] private float wallThickness = 0.15f;
        [SerializeField, Min(0f)] private float wallMargin = 0.25f;
        [SerializeField, Min(0f)] private float wallProbeOffset = 0.05f;

        public State Current { get; private set; } = State.Idle;
        public int Health { get; private set; }
        public int Direction { get; private set; }
        public bool Vulnerable => Current == State.Recover;
        public bool Dangerous => Current == State.Idle || Current == State.Telegraph || Current == State.Charge;
        public EnemyData Data => data;
        public System.Action<int, int> HealthChanged;   // current, max
        public System.Action Defeated;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private float stateUntil;
        private int hitsTaken;

        private float Ramp => Mathf.Pow(rampPerHit, hitsTaken);

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            body.bodyType = RigidbodyType2D.Kinematic;
            body.freezeRotation = true;
            Direction = startDirection >= 0 ? 1 : -1;
            Health = maxHealth;
            if (data != null) { box.size = data.colliderSize; box.offset = data.colliderOffset; }
        }

        private void OnEnable()
        {
            Health = maxHealth; hitsTaken = 0;
            Enter(State.Idle);
            HealthChanged?.Invoke(Health, maxHealth);
        }

        private void FixedUpdate()
        {
            if (data == null || Current == State.Dead) return;

            switch (Current)
            {
                case State.Idle:
                    if (PlayerInRoom()) Enter(State.Telegraph);
                    break;
                case State.Telegraph:
                    if (Time.time >= stateUntil) Enter(State.Charge);
                    break;
                case State.Charge:
                    if (WallAhead()) { Enter(State.Recover); break; }
                    body.MovePosition(body.position + new Vector2(Direction * data.chargeSpeed * Time.fixedDeltaTime, 0f));
                    break;
                case State.Recover:
                    if (Time.time >= stateUntil) { Direction = -Direction; Enter(State.Telegraph); }
                    break;
                case State.Hurt:
                    if (Time.time >= stateUntil) { Direction = -Direction; Enter(State.Telegraph); }
                    break;
            }
            sr.flipX = Direction > 0;
        }

        private void Enter(State s)
        {
            Current = s;
            switch (s)
            {
                case State.Idle:
                    Play(data.idle, true);
                    break;
                case State.Telegraph:
                    stateUntil = Time.time + data.telegraphSeconds * Ramp;
                    Play(data.idle, true);
                    break;
                case State.Charge:
                    Play(data.attack, true);          // Run_Attack
                    break;
                case State.Recover:
                    stateUntil = Time.time + recoverSeconds * Ramp;
                    Play(data.walk, true);            // Run, standing still = visibly winded
                    break;
                case State.Hurt:
                    stateUntil = Time.time + hurtSeconds;
                    Play(data.hit, false);
                    break;
                case State.Dead:
                    Play(data.hit, false);
                    break;
            }
        }

        private void Play(Sprite[] frames, bool loop)
        {
            if (seq == null || frames == null || frames.Length == 0) return;
            seq.Play(frames, data.fps, loop);
        }

        private bool PlayerInRoom()
        {
            var b = box.bounds;
            var size = new Vector2(data.sightRange * 2f, data.sightHeight * 2f);
            return Physics2D.OverlapBox(b.center, size, 0f, playerMask) != null;
        }

        private bool WallAhead() => Probe.WallAhead(box, Direction, groundMask, wallThickness, wallMargin, wallProbeOffset);

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (Current == State.Dead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            var open = Vulnerable || !data.stompableOnlyWhenVulnerable;
            if (open && StompCheck.IsStomp(other, box, motor.Velocity))
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, data.bounceVelocity);
                TakeHit();
            }
            else if (Dangerous)
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(data.displayName);
            }
        }

        public void TakeHit()
        {
            if (Current == State.Dead) return;
            Health--; hitsTaken++;
            HealthChanged?.Invoke(Health, maxHealth);
            if (Health <= 0) { Die(); return; }
            Enter(State.Hurt);
        }

        private void Die()
        {
            Current = State.Dead;
            box.enabled = false;
            Play(data.hit, false);
            Defeated?.Invoke();
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Vulnerable ? Color.green : Color.red;
            Gizmos.DrawWireCube(b.center, b.size);
        }
    }
}
```

The boss reuses everything we already built (`StompCheck`, `Probe`, `SpriteSequence`, `EnemyData`) and only adds three boss-specific pieces: `Ramp = Mathf.Pow(rampPerHit, hitsTaken)` to tighten durations after each hit; `Recover` playing the `Run` loop in place (legs pumping while standing still reads surprisingly well as panting when the pack has no `Stun` sheet); and two events, `HealthChanged` and `Defeated`, for lessons 13 and 15 to subscribe to.

### Separating Vulnerable from Dangerous

My first draft of `Touch` used a binary if/else (stomp while `Vulnerable` scores a hit, anything in `else` kills the player):

```csharp
if (Vulnerable && StompCheck.IsStomp(other, box, motor.Velocity))
{
    // bounce, TakeHit
}
else
{
    var life = other.GetComponentInParent<Player.PlayerLife>();
    if (life != null) life.Kill(data.displayName);
}
```

Here is the real log when the player stomped the boss and stayed above its head:

```
1.98  state=Recover vulnerable=True  playerBottom=3.615 bossTop=3.600 isStomp=True
1.98  boss hp 2/3
2.56  state=Hurt    vulnerable=False playerBottom=3.615 bossTop=3.600 isStomp=True
2.56  player died: Brute
```

Regular enemies die on the first stomp so a second contact never happens. A boss is different: it survives and transitions into `Hurt`. Exactly 0.58s later, the player dropped back onto its head while `Vulnerable == false`, fell straight into the `else` branch, and got unfairly killed by their own successful hit. That's why `Vulnerable` (only `Recover` takes damage) must be separated from `Dangerous` (only `Idle`, `Telegraph`, and `Charge` kill the player). During `Recover`, `Hurt`, or `Dead`, touching the boss from the side or landing on it again is completely safe.

### Deriving the wall probe from the collider

The second bug cost me a few puzzled minutes: the first version hardcoded a `2.0` probe height around the collider center. Once we shrank the collider to `1.7 × 1.6`, its center dropped to `0.8` above the feet, pushing a `2.0`-tall probe `0.2` units below the grass floor. The moment the boss entered `Charge`, it mistook the floor itself for a wall and froze on the spot. Switching to `Probe.WallAhead` derives the height automatically as `1.6 - 2 × 0.25 = 1.1`, sitting cleanly inside the body.

![Left of the boss: a hardcoded 2.0-tall red probe dipping below the grass floor; right: the collider-derived 1.1-tall probe staying cleanly within the body height](/images/posts/unity-platformer/12/probe-typed-vs-derived.webp)

## Setting up the boss

Under `Enemies`, create `Boss_Brute` at `(58, 2, 0)`: layer `Enemy`, `Sprite Renderer` (`Idle_0`, Sorting `Enemies`), `Sprite Sequence` (uncheck Play On Enable), `Rigidbody 2D` Kinematic with Freeze Rotation Z, `Box Collider 2D` (leave defaults, `EnemyData` overrides it in `Awake`), and `Boss Brute` with `Enemy_Brute`, Ground Mask `Ground`, Player Mask `Player`, and Start Direction `-1`.

![Inspector of Boss Brute: Data Enemy_Brute, Ground Mask Ground, Player Mask Player, Start Direction -1, Max Health 3, Recover Seconds 1.8, Ramp Per Hit 0.75, Hurt Seconds 0.8, Wall Thickness 0.15, Wall Margin 0.25, Wall Probe Offset 0.05](/images/posts/unity-platformer/12/boss-inspector.webp)

## Verification

Stand the player on the ledge at `x = 49.6`. Each time the boss slams into the left wall, drop down for a stomp, deliberately linger above its head for 0.7s (forcing a second contact during `Hurt`), then hop back to the ledge:

| Time | Event |
|---|---|
| `0.02 s` | `Telegraph` (player is inside the 40 × 12 detection box) |
| `0.94 s` | `Charge` (telegraph lasted `0.92s`) |
| `1.34 s` | `Recover` at `x = 53.06`, right against the left ledge |
| `1.98 s` | Stomp #1: HP `3 -> 2`, bounce velocity `22` |
| `2.56 s` | Second contact during `Hurt`: no death |
| `2.82 -> 3.50 s` | `Telegraph` `0.68s`, then charges right |
| `4.14 -> 5.50 s` | `Recover` at `x = 61.12`, against the right wall (`1.36s`) |
| `7.46 s` | Stomp #2: HP `2 -> 1` |
| `8.28 -> 8.80 s` | `Telegraph` `0.52s` |
| `9.44 -> 10.46 s` | `Recover` `1.02s` |
| `12.26 s` | Stomp #3: HP `1 -> 0`, boss defeated |

Both stopping positions `53.06` and `61.12` match the expected `53.05` and `60.95` (`wall face ± (0.85 + 0.05 + 0.15)`, with the right-side 0.17 overshoot smaller than a single `0.26`-unit charge step), and every timing matches the `Ramp` table within one physics step. Try selecting `Boss_Brute` in the Scene view during Play mode to watch its gizmo box switch from red when dangerous to green during `Recover`.

That wraps up a full 3-phase escalating boss fight! In lesson 13 we'll bolt on camera shake, sprite flash, audio, and invulnerability blinks using a completely external feedback layer without touching a single line of gameplay code.
