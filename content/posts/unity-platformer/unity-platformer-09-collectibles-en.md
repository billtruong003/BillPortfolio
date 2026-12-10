---
title: "Platformer #9: Gems, Breakable Boxes, Level Exit, and the Collision Matrix"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-09-collectibles
series: "platformer"
order: 9
excerpt: "Give the room a real goal: collect all 5 gems to unlock the exit, plus stompable wooden boxes. A shared StompCheck helper, pixel-measured box colliders, a gem counter stuck at 0, and a Layer Collision Matrix checkbox that silently breaks the whole level."
coverImage: "/images/posts/unity-platformer/09/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Physics 2D", "Layer", "Tutorial"]
published: true
featured: false
---

In lesson 9, our room finally gets a real objective: scatter 5 gems around the layout, collect them all to unlock the exit trophy, and drop in 2 wooden boxes blocking the path that you can either stomp to break or hop right over.

![Full room overview: 5 gems, 2 wooden boxes, 2 checkpoints, 2 traps, Spawn point, and the level exit behind the two pillars](/images/posts/unity-platformer/09/room-goals.webp)

While building this exact lesson, I also ran straight into three super frustrating bugs where Unity's Console stayed dead silent with zero errors: the gem counter stayed stuck at 0 even as gems vanished from the screen, wooden boxes hovered 5 pixels above the grass, and the player walked straight through boxes, flags, and the exit.

## A shared stomp rule (StompCheck)

The wooden boxes in this lesson and every enemy across lessons 10 to 12 share the exact same stomp rule. If you re-implement that check separately in each script, it is way too easy to hit two classic platformer bugs: head-bumping an overhead box or enemy while rising still counting as a stomp, or landing squarely on top yet dying unfairly because the two colliders already overlapped slightly by the time Unity fired the collision callback.

The clean rule only has two conditions: the player must be falling (or vertically still), and their feet cannot be lower than the target's top edge by more than a small tolerance.

![Three cases: falling with feet above the box top counts as a stomp; rising into the bottom or top does not; side contact with feet more than 0.35 below the top does not](/images/posts/unity-platformer/09/stomp-check.webp)

Create `Assets/_Platformer/Scripts/Common/StompCheck.cs`:

```csharp
using UnityEngine;

namespace Platformer.Common
{
    public static class StompCheck
    {
        public static bool IsStomp(float playerBottom, float targetTop, float playerVelocityY, float tolerance = 0.35f)
        {
            // Must be falling. A rising player touching the top is a head-bump, not a stomp.
            if (playerVelocityY > 0.01f) return false;
            // Feet must be at or above the target's top edge, within a tolerance for the
            // overlap that has already happened during this physics step.
            return playerBottom >= targetTop - tolerance;
        }

        public static bool IsStomp(Collider2D player, Collider2D target, Vector2 playerVelocity, float tolerance = 0.35f)
            => IsStomp(player.bounds.min.y, target.bounds.max.y, playerVelocity.y, tolerance);
    }
}
```

It is a `static class` because the check holds no state; the second overload takes two `Collider2D` references directly and pulls `bounds.min.y` (player feet) and `bounds.max.y` (target top). Using `0.01f` instead of `0` guards against tiny vertical velocity noise while standing on ground. On wooden boxes, the player's feet still sit `0.015` units above the box top when Unity reports contact (that Physics 2D default contact offset from lesson 1); `tolerance = 0.35f` covers collider overlap when stomping moving enemies in lesson 10.

## Wooden boxes

### Pivot and collider measured from the actual artwork

Open `Objects/Boxes/1_Idle.png` in the Sprite Editor and take a close look: the sprite cell is 32 × 32 pixels, yet the painted box only fills a 22 × 22 square in the center, leaving 5 empty pixels on all four sides.

![Sprite Editor for 1_Idle.png: 22x22 box centered in a 32x32 cell with the 5-pixel bottom gap marked, Pivot set to Custom 0.5, 0.15625](/images/posts/unity-platformer/09/box-sprite-editor.webp)

If you pick `Bottom Center`, the pivot sits at the bottom of the cell, 5 pixels below the painted bottom of the crate. Placing the box at `y = 2` (floor level) makes the artwork start at `y = 2.3125`, so it visibly floats above the grass; using `Center` at `y = 3` gives the exact same gap. The cleanest fix is setting the pivot right on the painted bottom edge inside the Sprite Editor:

| Setting | Value | Notes |
|---|---|---|
| Pivot | `Custom` (`Normalized`) | Apply to `1_Idle`, `1_Break`, and all 3 frames of `1_Hit` (96 × 32 sliced `32 × 32`) |
| Custom Pivot | `(0.5, 0.15625)` | `5 / 32` accounts for the 5 empty pixels at the bottom of the cell |
| Box Collider 2D | Size `(1.375, 1.375)`, Offset `(0, 0.6875)` | 22 px = 1.375 units; collider center sits half a height above the pivot |

Frame 0 of `1_Hit.png` is a squashed white silhouette meant to flash on impact, not an import glitch. A default Box Collider 2D sized to the whole 2 × 2 cell would stop the player 5 pixels away from the wood and let you stomp empty air above it, so shrinking it to 1.375 is mandatory. At normal editor zoom this 5-pixel float is super easy to overlook until someone playtests and spots it immediately.

![Left: centered pivot and full 2x2 cell collider leaving the box floating above the grass. Right: pivot on the painted base and tight 1.375 collider resting flush on the grass](/images/posts/unity-platformer/09/box-pivot-wrong-vs-right.webp)

### Solid box and BreakableBox

Here is a rule of thumb we will stick to for the whole series: anything that blocks movement or lets you stand on top uses a solid collider (`OnCollisionEnter2D`), while anything that only needs touch detection uses a trigger (`OnTriggerEnter2D`). Create `Assets/_Platformer/Scripts/Level/BreakableBox.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Level
{
    [RequireComponent(typeof(BoxCollider2D), typeof(SpriteRenderer))]
    public sealed class BreakableBox : MonoBehaviour
    {
        [Header("Looks")]
        [SerializeField] private Sprite idle;
        [SerializeField] private Sprite[] hitFrames;
        [SerializeField] private Sprite breakSprite;
        [SerializeField, Min(1f)] private float hitFps = 20f;

        [Header("Behaviour")]
        [SerializeField, Min(1)] private int hitsToBreak = 1;
        [SerializeField, Min(0f)] private float bounceVelocity = 20f;
        [SerializeField, Min(0f)] private float breakLinger = 0.2f;

        public bool Broken { get; private set; }
        public System.Action<BreakableBox> BrokenEvent;

        private SpriteRenderer sr;
        private BoxCollider2D col;
        private int hits;
        private float hitAnimUntil;
        private int hitFrame;

        private void Awake()
        {
            sr = GetComponent<SpriteRenderer>();
            col = GetComponent<BoxCollider2D>();
            col.isTrigger = false;             // solid: the player stands on it
            if (idle != null) sr.sprite = idle;
        }

        private void Update()
        {
            if (Broken || Time.time >= hitAnimUntil || hitFrames == null || hitFrames.Length == 0) return;
            var elapsed = hitFrames.Length / hitFps - (hitAnimUntil - Time.time);
            var f = Mathf.Clamp(Mathf.FloorToInt(elapsed * hitFps), 0, hitFrames.Length - 1);
            if (f != hitFrame) { hitFrame = f; sr.sprite = hitFrames[f]; }
        }

        private void OnCollisionEnter2D(Collision2D collision)
        {
            if (Broken) return;
            var motor = collision.collider.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            var playerCol = collision.collider;
            if (!StompCheck.IsStomp(playerCol, col, motor.Velocity)) return;

            hits++;
            var body = motor.GetComponent<Rigidbody2D>();
            if (body != null) body.linearVelocity = new Vector2(body.linearVelocity.x, bounceVelocity);

            if (hits >= hitsToBreak) Break();
            else PlayHit();
        }

        private void PlayHit()
        {
            if (hitFrames == null || hitFrames.Length == 0) return;
            hitFrame = -1;
            hitAnimUntil = Time.time + hitFrames.Length / hitFps;
        }

        private void Break()
        {
            Broken = true;
            col.enabled = false;
            if (breakSprite != null) sr.sprite = breakSprite;
            BrokenEvent?.Invoke(this);
            if (breakLinger > 0f) Invoke(nameof(HideNow), breakLinger);
            else HideNow();
        }

        private void HideNow() => gameObject.SetActive(false);
    }
}
```

Walking into the side or bumping it from underneath fails `StompCheck`, so the crate acts like a normal solid block. Landing a stomp bounces the player upward at `bounceVelocity = 20` (around 2.7 units high, lower than lesson 3's 27.5 jump impulse reaching 5.2 units, so boxes cannot break room verticality). The 3-frame hit flash steps inside `Update` (0.15 s before returning to idle) to avoid needing another `SpriteSequence`. Once hit enough times, `Break()` swaps in the broken sprite, disables the collider immediately so the player drops right through, and hides the object after `0.2` seconds.

Build `Box_1` at `(20, 2, 0)` under `Level`, then duplicate it as `Box_2` at `(28, 2, 0)` in front of the stairs:

| Component | Settings |
|---|---|
| `Sprite Renderer` | `1_Idle`, Order in Layer `40` |
| `Box Collider 2D` | Size `(1.375, 1.375)`, Offset `(0, 0.6875)`, `Is Trigger` unchecked |
| `Breakable Box` | Idle `1_Idle`, Hit Frames `1_Hit_0..2`, Break Sprite `1_Break`, Hits To Break `2` |

![Inspector for Box_1: layer Ground, Box Collider 2D offset 0 0.6875 size 1.375, Breakable Box with Idle, 3 Hit Frames, Break Sprite, Hit Fps 20, Hits To Break 2, Bounce Velocity 20, Break Linger 0.2](/images/posts/unity-platformer/09/box-inspector.webp)

## The Layer Collision Matrix

This is one of Unity's classic silent gotchas. Inside **Edit > Project Settings > Physics 2D > Layer Collision Matrix**, any unchecked layer pair completely ignores each other for both solid collisions and triggers, and Unity prints zero warnings about it. Because this Unity project is shared with the shmup series, the `Default × Player` checkbox was already turned off from the earlier game:

![Layer Collision Matrix: the Default row and Player column checkbox is unchecked, circled in red](/images/posts/unity-platformer/09/collision-matrix.webp)

As a result, leaving the boxes, flags, and exit on `Default` meant the player running from `x = 16` walked straight through `Box_1` (passing `x = 20.5` instead of stopping at `x = 18.70`), flags never raised, the exit never triggered, and the room was completely unbeatable while the Console stayed spotless.

![Left: box on Ground layer stops the player right in front of it. Right: box on Default layer lets the player walk straight through](/images/posts/unity-platformer/09/box-blocked-vs-through.webp)

The collision matrix is part of your game rules, yet it lives outside your scripts, scenes, and prefabs, so staring at C# all day will never uncover the bug. Best practice is never leaving gameplay objects on `Default`: add a new User Layer `Pickup`, assign layers deliberately, and double-check that the `Player` row has all four of these checked (and switch `Box_1` and `Box_2` to `Ground`):

| Object | Layer | Reason |
|---|---|---|
| Boxes (`Box_1`, `Box_2`) | `Ground` | Solid geometry: blocks the player, and lesson 10 enemies treat it as a wall to turn around |
| Gems | `Pickup` | Collection trigger |
| Checkpoints, level exit | `Interactable` | Interaction trigger |
| Traps | `Hazard` | Lethal hazard (created in lesson 8) |

## Gems and RoomState

### RoomState counts gems automatically

Instead of hardcoding `gemsTotal = 5` on the exit's Inspector (which immediately goes out of sync the moment you drop a 6th gem into the room), each gem registers itself with `RoomState` on startup. Create `Assets/_Platformer/Scripts/Level/RoomState.cs` and attach it to `Room`:

```csharp
using System.Collections.Generic;
using UnityEngine;

namespace Platformer.Level
{
    public sealed class RoomState : MonoBehaviour
    {
        public int GemsTotal { get; private set; }
        public int GemsCollected { get; private set; }
        public bool AllGemsCollected => GemsTotal > 0 && GemsCollected >= GemsTotal;
        public bool Completed { get; private set; }

        public System.Action<int, int> GemChanged;   // collected, total
        public System.Action AllCollected;
        public System.Action RoomCompleted;

        private readonly List<Collectible> gems = new List<Collectible>();

        public void Register(Collectible gem)
        {
            if (gems.Contains(gem)) return;
            gems.Add(gem);
            GemsTotal = gems.Count;
            // The total changing is a change too: whoever shows the count must not
            // depend on running its Start after every gem's Start.
            GemChanged?.Invoke(GemsCollected, GemsTotal);
        }

        public void Collect(Collectible gem)
        {
            if (!gems.Contains(gem) || gem.Taken) return;
            GemsCollected++;
            GemChanged?.Invoke(GemsCollected, GemsTotal);
            if (AllGemsCollected) AllCollected?.Invoke();
        }

        public void Complete()
        {
            if (Completed) return;
            Completed = true;
            RoomCompleted?.Invoke();
        }

        public void ResetRoom()
        {
            foreach (var g in gems) g.Restore();
            GemsCollected = 0;
            Completed = false;
            GemChanged?.Invoke(0, GemsTotal);
        }
    }
}
```

`Register` also invokes `GemChanged` because changing the total is a state change too: the HUD (lesson 15) will always display `0/5` whether its `Start` runs before or after every gem's `Start`. `ResetRoom` restores every gem when restarting a room, whereas dying to a trap preserves already-collected gems.

### Collectible

Create `Assets/_Platformer/Scripts/Level/Collectible.cs`:

```csharp
using UnityEngine;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D), typeof(SpriteRenderer))]
    public sealed class Collectible : MonoBehaviour
    {
        [SerializeField] private RoomState room;
        [SerializeField, Min(0f)] private float bobAmplitude = 0.15f;
        [SerializeField, Min(0f)] private float bobSpeed = 2f;

        public bool Taken { get; private set; }

        private SpriteRenderer sr;
        private Collider2D col;
        private Vector3 basePosition;

        private void Awake()
        {
            sr = GetComponent<SpriteRenderer>();
            col = GetComponent<Collider2D>();
            col.isTrigger = true;
            basePosition = transform.position;
        }

        private void Start()
        {
            if (room == null) room = FindFirstObjectByType<RoomState>();
            if (room != null) room.Register(this);
        }

        private void Update()
        {
            if (Taken || bobAmplitude <= 0f) return;
            var offset = Mathf.Sin(Time.time * bobSpeed + basePosition.x) * bobAmplitude;
            transform.position = basePosition + new Vector3(0f, offset, 0f);
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (Taken) return;
            if (other.GetComponentInParent<Player.PlayerMotor>() == null) return;
            Take();
        }

        public void Take()
        {
            if (Taken) return;
            // Tell the room FIRST: RoomState.Collect rejects gems that are already taken,
            // so flipping the flag before the call silently loses the count.
            if (room != null) room.Collect(this);
            Taken = true;
            sr.enabled = false;
            col.enabled = false;
        }

        public void Restore()
        {
            Taken = false;
            sr.enabled = true;
            col.enabled = true;
            transform.position = basePosition;
        }
    }
}
```

Each gem bobs `0.15` units on a sine wave, offsetting the phase by `basePosition.x` so gems do not bob in robotic unison. Picking one up disables `SpriteRenderer` and `Collider2D` instead of calling `Destroy`, allowing `Restore()` to bring it right back.

### Placing all 5 gems

Slice all 5 sheets `Objects/Gems/1.png..5.png` (112 × 16) with Grid By Cell Size `16 × 16` and pivot `Center`. Create `Gem_1` under `Level`: layer `Pickup`, `Sprite Renderer` (Order `50`), `Circle Collider 2D` (Radius `0.6`, giving a 1.2-unit pickup circle slightly wider than the 1-unit sprite so grazing a gem still collects it, with Is Trigger checked), `Collectible` (wired to `Room`), and `Sprite Sequence` (7 frames, Fps `10`, Loop and Play On Enable checked).

![Inspector for Gem_1: layer Pickup, Circle Collider 2D trigger radius 0.6, Collectible with Room, Bob Amplitude 0.15, Bob Speed 2, Sprite Sequence 7 frames at 10 fps looping](/images/posts/unity-platformer/09/gem-inspector.webp)

All 5 gem coordinates verified with real input:

| Gem | Position | Area | How to reach it | Player position on pickup |
|---|---|---|---|---|
| 1 | `(12, 8.5)` | Platform 1 | Single jump from the floor, ~3 tiles from the left edge | `(10.86, 7.11)`, just landing |
| 2 | `(27, 13.4)` | Platform 2, right of Trap B | Jump over Trap B | `(27.28, 14.01)`, falling |
| 3 | `(38, 18.5)` | Platform 3 | Double jump from platform 2 | `(36.81, 17.03)`, just landing |
| 4 | `(56.5, 5.5)` | Behind right pillar | Cross both y = 23 pillars, then jump in place | `(57.40, 3.50)`, jumping |
| 5 | `(30, 5.5)` | Low step behind Box 2 | Short hop over Box 2 | `(28.95, 4.60)`, falling |

Gem 3 is where lesson 4's double jump really earns its keep: platform 3 sits five tiles higher and five tiles across from platform 2. A single jump only carries roughly 3.4 tiles horizontally by the time it reaches its 5.2-unit apex; the air jump lifts the player to `y = 21.2` and lands cleanly at `x = 36.8`. For gem 4, double jump off platform 3's right edge onto the left pillar top (`y = 23.015`), hop across to the right pillar, and drop down behind it.

## The gem counter stuck at 0 bug

Since we do not have a HUD yet (that comes in lesson 15), I attached a temporary `Assets/_Platformer/Scripts/Debug/RoomLog.cs` to `Room` to print Console logs (note the namespace `Platformer.Debugging` instead of `Platformer.Debug` so it never clashes with `UnityEngine.Debug`):

```csharp
using UnityEngine;
using Platformer.Level;

namespace Platformer.Debugging
{
    // Temporary: prints what the room reports until the HUD exists.
    public sealed class RoomLog : MonoBehaviour
    {
        [SerializeField] private RoomState room;

        private void OnEnable()
        {
            room.GemChanged += OnGem;
            room.AllCollected += OnAll;
            room.RoomCompleted += OnDone;
        }

        private void OnDisable()
        {
            room.GemChanged -= OnGem;
            room.AllCollected -= OnAll;
            room.RoomCompleted -= OnDone;
        }

        private void OnGem(int collected, int total) => Debug.Log($"Gems {collected}/{total}");
        private void OnAll() => Debug.Log("All gems collected, exit open");
        private void OnDone() => Debug.Log("Room complete");
    }
}
```

My first draft of `Take()` flipped `Taken = true` before calling `room.Collect(this)`:

```csharp
public void Take()
{
    if (Taken) return;
    Taken = true;
    if (room != null) room.Collect(this);
    sr.enabled = false;
    col.enabled = false;
}
```

I hit Play and picked up two gems. They vanished right off the screen, yet the Console only showed the five startup registration lines:

```
Gems 0/1
Gems 0/2
Gems 0/3
Gems 0/4
Gems 0/5
```

The root cause was tiny: both `Take()` and `RoomState.Collect()` check `Taken` to guard against double counting. Because `Take()` set `Taken = true` first, `Collect()` hit `if (!gems.Contains(gem) || gem.Taken) return;` and bailed silently without incrementing the counter or firing events. Swapping those two lines so `room.Collect(this)` runs before `Taken = true` made the entire sequence log cleanly:

```
Gems 0/1
Gems 0/2
Gems 0/3
Gems 0/4
Gems 0/5
Gems 1/5
Gems 2/5
Gems 3/5
Gems 4/5
Gems 5/5
All gems collected, exit open
Room complete
```

## Level exit

Slice `Objects/Checkpoints/End_Idle` and `End_Pressed` (448 × 64) into `64 × 64` cells with pivot `Bottom Center`. Use the pale silhouette frame `End_Pressed_0` for the locked state and the 7 `End_Idle` frames for the glowing gold trophy once unlocked.

Create `Assets/_Platformer/Scripts/Level/LevelExit.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D), typeof(SpriteRenderer), typeof(SpriteSequence))]
    public sealed class LevelExit : MonoBehaviour
    {
        [SerializeField] private RoomState room;
        [Header("Looks")]
        [SerializeField] private Sprite lockedSprite;
        [SerializeField] private Sprite[] openFrames;
        [SerializeField, Min(1f)] private float fps = 20f;

        public bool IsOpen { get; private set; }
        public System.Action Entered;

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
            if (room == null) room = FindFirstObjectByType<RoomState>();
            seq.Stop();
            if (lockedSprite != null) sr.sprite = lockedSprite;
            if (room != null)
            {
                room.AllCollected += Open;
                if (room.AllGemsCollected) Open();
            }
        }

        private void OnDestroy()
        {
            if (room != null) room.AllCollected -= Open;
        }

        public void Open()
        {
            if (IsOpen) return;
            IsOpen = true;
            if (openFrames != null && openFrames.Length > 0) seq.Play(openFrames, fps, true);
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (!IsOpen) return;
            if (other.GetComponentInParent<Player.PlayerMotor>() == null) return;
            if (room != null) room.Complete();
            Entered?.Invoke();
        }
    }
}
```

`LevelExit` never counts gems itself; it only listens to `AllCollected`, double-checks `room.AllGemsCollected` in `Start` in case it subscribed late, and cleans up its subscription in `OnDestroy`. While locked, walking through it does nothing; once open, touching it calls `room.Complete()` so lesson 15 can pop up the level-clear panel.

Create `LevelExit` at `(59, 2, 0)` under `Level`: layer `Interactable`, `Sprite Renderer` (`End_Pressed_0`, Order `10`), `Sprite Sequence` (Play On Enable unchecked), `Box Collider 2D` (Size `2.5 × 3`, Offset `0, 1.75`, Is Trigger), and `Level Exit` (wired to `Room`, Locked `End_Pressed_0`, Open Frames `End_Idle_0..6`, Fps `20`).

![Inspector for LevelExit: layer Interactable, Sprite Sequence not auto-playing, Box Collider 2D trigger offset 0 1.75 size 2.5 3, Level Exit with Room, Locked Sprite End_Pressed_0, 7 Open Frames, Fps 20](/images/posts/unity-platformer/09/exit-inspector.webp)

![Left: fewer than 5 gems collected, trophy is a pale locked silhouette and the player stands right through it. Right: all 5 gems collected, trophy lights up in gold](/images/posts/unity-platformer/09/exit-locked-vs-open.webp)

## Verification

Measured with real player input:

- Running into `Box_1` from the left: stops cleanly at `x = 18.70`, box stays intact.
- Dropping from `y = 7` onto `Box_1`: contacts after 0.26 s (feet 0.015 units above the box top), bounces upward at velocity 20 to a height of 2.7 units; falling back down 0.52 s later breaks the crate, and the player bounces once more before dropping cleanly through to the floor.

![Three frames: first stomp flashes the crate white and bounces the player up, crate returns to idle, second stomp shatters the crate](/images/posts/unity-platformer/09/stomp-sequence.webp)

- Picking up 4 gems and walking into the pale trophy: walks straight through, no `Room complete` log. Picking up the 5th gem logs `Gems 5/5` and `All gems collected, exit open`, and the trophy turns gold; running from `x = 57` touches the trigger edge at `x = 57.18` (player right edge `57.78` meets trigger left edge `57.75`) and logs `Room complete`.
- Quick edge-case checks worth running: dying to a trap after grabbing a few gems keeps your gem count intact; duplicating a 6th gem makes Console automatically print `Gems 0/6`; unchecking `Interactable × Player` in the collision matrix immediately disables flags and the exit (remember to check it back on afterward).

Once we build the real HUD in lesson 15, remember to remove `RoomLog` from `Room` to keep things tidy. See you in lesson 10, where we add patrolling enemies on platforms and reuse the exact `StompCheck` helper we just wrote.
