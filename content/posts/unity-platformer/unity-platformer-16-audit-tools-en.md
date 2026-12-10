---
title: "Platformer #16: Bugs the Console Never Shows, and Three Audit Tools to Catch Them"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-16-audit-tools
series: "platformer"
order: 16
excerpt: "An audit script checked all 18 scenes and printed CLEAN, yet the first playtester could not finish Level 1. This finale builds three audit tools: reading real sprite alpha pixels, querying the Layer Collision Matrix directly, and running input-driven playtests, plus seven bugs that only showed up when measuring real numbers."
coverImage: "/images/posts/unity-platformer/16/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Testing", "Debugging", "Tutorial"]
published: true
featured: false
---

Welcome to the final lesson of our Platformer series! Before we wrap up, let me share a humbling story: right after building all three levels in lesson 15, I ran a geometry audit script (pivots, colliders, sorting layers, floor heights) across all 18 scenes and got back the most reassuring line imaginable:

```
CLEAN across all 18 scenes
```

Then I sent out the link, and the very first playtester messaged back saying the wooden crates and checkpoints were completely broken and Level 1 was impossible to finish. Looking back, the reason was painfully obvious: that script only checked geometry, never gameplay rules, and all my earlier tests had called C# APIs directly like `room.Complete()` or `gem.Take()` instead of actually walking the character from spawn to the exit.

In this finale, we'll build three audit tools targeting three classes of silent bugs that Unity's Console will never report.

## Tool 1: read real pixels instead of sprite cells (`ArtAudit`)

Our wooden crate is only 22 px wide inside a 32 px cell (lesson 9), and the Brute boss is 27 px wide shifted right inside a 72 px cell (lesson 12). Checking cell dimensions misses both; catching collider misalignment means reading the real alpha channel of every pixel.

Create `Assets/_Platformer/Scripts/Debug/ArtAudit.cs`:

```csharp
#if UNITY_EDITOR
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Platformer.Debugging
{
    public static class ArtAudit
    {
        public static string Run(float tolerance = 0.1f)
        {
            var sb = new StringBuilder();
            var cache = new Dictionary<string, Texture2D>();
            int bad = 0;
            sb.AppendLine($"{"object",-18}{"artBottom",10}{"colBottom",10}{"dy",8}{"dx",8}");
            foreach (var sr in Object.FindObjectsByType<SpriteRenderer>(FindObjectsSortMode.None))
            {
                var col = sr.GetComponent<Collider2D>();
                if (sr.sprite == null || col == null || !col.enabled) continue;

                var s = sr.sprite;
                var path = UnityEditor.AssetDatabase.GetAssetPath(s.texture);
                if (!cache.TryGetValue(path, out var tex))
                {
                    tex = new Texture2D(2, 2);
                    tex.LoadImage(System.IO.File.ReadAllBytes(path));   // the PNG itself, always readable
                    cache[path] = tex;
                }

                // bounding box of the opaque pixels inside this sprite's rect (bottom-left origin)
                var r = s.rect;
                int minX = int.MaxValue, maxX = -1, minY = int.MaxValue;
                for (int y = 0; y < (int)r.height; y++)
                    for (int x = 0; x < (int)r.width; x++)
                        if (tex.GetPixel((int)r.x + x, (int)r.y + y).a > 0.01f)
                        {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                        }
                if (maxX < 0) continue;

                var ppu = s.pixelsPerUnit;
                var pos = sr.transform.position;
                float left = minX - s.pivot.x, right = maxX + 1 - s.pivot.x;
                if (sr.flipX) { var l = left; left = -right; right = -l; }
                var artBottom = pos.y + (minY - s.pivot.y) / ppu;
                var artCentreX = pos.x + (left + right) * 0.5f / ppu;

                var b = col.bounds;
                var dy = b.min.y - artBottom;
                var dx = b.center.x - artCentreX;
                var note = "";
                if (Mathf.Abs(dy) > tolerance) note += dy > 0 ? " collider-above-art" : " collider-below-art";
                if (Mathf.Abs(dx) > tolerance) note += " off-centre";
                if (note != "") bad++;
                sb.AppendLine($"{sr.name,-18}{artBottom,10:F3}{b.min.y,10:F3}{dy,8:F3}{dx,8:F3} {note}");
            }
            sb.AppendLine(bad == 0 ? "OK - every collider sits on its art" : $"{bad} mismatched (some can be on purpose)");
            return sb.ToString();
        }
    }
}
#endif
```

`ArtAudit` loads the PNG straight from disk (no need to enable `Read/Write` on textures), computes the tight bounding box of opaque pixels (`a > 0.01f`), converts it to world space, and compares its bottom (`dy`) and horizontal center (`dx`) against `col.bounds`. Any drift past `0.1` units (`1.6` pixels at 16 PPU) gets flagged immediately. Make sure to invoke `ArtAudit.Run()` in **Play mode** (via a small Editor menu item or a temporary `Start` log), since Charger, Cannon, Flyer, and Boss only apply their `EnemyData` collider sizes in `Awake`.

Output on Level 3 in Play mode:

```
object             artBottom colBottom      dy      dx
Enemy_Cannon          17.000    17.000   0.000   0.125  off-centre
Gem_4                  5.250     5.024  -0.226   0.000  collider-below-art
Checkpoint_2           2.000     2.200   0.200   0.000  collider-above-art
Box_2                  2.000     2.000   0.000   0.000
Enemy_Jumper1_A        7.000     7.000   0.000   0.000
Trap_A                 2.000     2.050   0.050   0.000
Enemy_Flyer            8.774     9.012   0.238  -0.031  collider-above-art
LevelExit              2.250     2.250   0.000   0.000
Enemy_Charger          2.000     2.000   0.000   0.031
Player                 2.015     2.015   0.000  -0.031
Boss_Brute             2.000     2.000   0.000   0.000
...
9 mismatched (some can be on purpose)
```

Every warning above is intentional (gems have generous pickup padding, checkpoints sit slightly above the flagpole base, Flyer excludes its bottom spikes, and the cannon barrel extends 2 px left). Reproducing the two old bugs from lessons 9 and 12 (cell-centered crate pivot and 72 px boss collider), the tool nails the 5 px (`-0.313`) and `0.780`-unit offsets on the spot:

```
object             artBottom colBottom      dy      dx
Box_1                  2.313     2.000  -0.313   0.000  collider-below-art
Boss_Brute             2.000     2.200   0.200  -0.780  collider-above-art off-centre
```

## Tool 2: query the collision matrix directly (`ReachAudit`)

Unchecking the `Player × Default` box in the Layer Collision Matrix quietly broke crates, checkpoints, and the level exit without a single log message (lesson 9):

![The Default row and Player column cell left unchecked in the Layer Collision Matrix](/images/posts/unity-platformer/09/collision-matrix.webp)

Create `Assets/_Platformer/Scripts/Debug/ReachAudit.cs` (works in Edit mode too) to scan every gameplay object the player must be able to touch and ask `Physics2D.GetIgnoreLayerCollision` directly:

```csharp
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Platformer.Debugging
{
    public static class ReachAudit
    {
        public static string Run()
        {
            var sb = new StringBuilder();
            var playerGo = Object.FindFirstObjectByType<Player.PlayerMotor>();
            if (playerGo == null) return "no player in this scene";
            int p = playerGo.gameObject.layer;
            sb.AppendLine($"player layer = {LayerMask.LayerToName(p)}({p})");

            var problems = new List<string>();
            foreach (var go in Object.FindObjectsByType<GameObject>(FindObjectsInactive.Include, FindObjectsSortMode.None))
            {
                var col = go.GetComponent<Collider2D>();
                if (col == null) continue;

                var mustTouch =
                    go.GetComponent<Level.Collectible>() != null ||
                    go.GetComponent<Level.Checkpoint>() != null ||
                    go.GetComponent<Level.LevelExit>() != null ||
                    go.GetComponent<Level.BreakableBox>() != null ||
                    go.GetComponent<Level.Hazard>() != null ||
                    go.GetComponent<Enemies.PatrolEnemy>() != null ||
                    go.GetComponent<Enemies.ChargerEnemy>() != null ||
                    go.GetComponent<Enemies.CannonEnemy>() != null ||
                    go.GetComponent<Enemies.FlyerEnemy>() != null ||
                    go.GetComponent<Enemies.BossBrute>() != null;
                if (!mustTouch) continue;

                var blocked = Physics2D.GetIgnoreLayerCollision(p, go.layer);
                var line = $"{go.name,-16} layer={LayerMask.LayerToName(go.layer),-12} {(blocked ? "UNREACHABLE" : "ok")}";
                sb.AppendLine("  " + line);
                if (blocked) problems.Add(go.name);
            }
            sb.AppendLine(problems.Count == 0
                ? "OK - every interactive object is reachable by the player"
                : "BROKEN - player ignores: " + string.Join(", ", problems));
            return sb.ToString();
        }
    }
}
```

On the fixed Level 3:

```
player layer = Player(6)
  Gem_3            layer=Pickup       ok
  Trap_B           layer=Hazard       ok
  Boss_Brute       layer=Enemy        ok
  Checkpoint_2     layer=Interactable ok
  LevelExit        layer=Interactable ok
  Box_2            layer=Ground       ok
  ...
OK - every interactive object is reachable by the player
```

Put crates, checkpoints, and the exit back on `Default` to test it:

```
  Checkpoint_2     layer=Default      UNREACHABLE
  LevelExit        layer=Default      UNREACHABLE
  Box_2            layer=Default      UNREACHABLE
  Checkpoint_1     layer=Default      UNREACHABLE
  Box_1            layer=Default      UNREACHABLE
BROKEN - player ignores: Checkpoint_2, LevelExit, Box_2, Checkpoint_1, Box_1
```

## Tool 3: drive the game with real input (`Playtest`)

To feed scripted inputs straight through `PlayerMotor`'s real pipeline (coyote time, jump buffer, jump cut, wall jump), add 3 test fields to `PlayerMotor`:

```csharp
// ---- test hook (lab only) ----
public bool UseTestInput;
public float TestMove;
public bool TestJumpHeld;
private bool prevTestJumpHeld;
```

Skip keyboard polling at the top of `Update` while testing:

```csharp
if (UseTestInput) return;
```

Inject test inputs at the start of `FixedUpdate` and trigger the jump buffer on the rising edge:

```csharp
if (UseTestInput)
{
    MoveInput = TestMove;
    JumpHeld = TestJumpHeld;
    if (TestJumpHeld && !prevTestJumpHeld) bufferCounter = jumpBufferTime;
    prevTestJumpHeld = TestJumpHeld;
    UpdateFacing();   // Update returned early, so turn the character here
}
```

Create `Assets/_Platformer/Scripts/Debug/Playtest.cs`:

```csharp
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Platformer.Debugging
{
    [DefaultExecutionOrder(-60)]   // set test input before PlayerMotor reads it
    public sealed class Playtest : MonoBehaviour
    {
        [System.Serializable]
        public struct Step
        {
            public float seconds;
            public float move;          // -1 left, 0 still, 1 right
            public float jumpAt;        // seconds into this step, -1 for none
            public float jumpHold;
        }

        public bool Running { get; private set; }
        public string Log => log.ToString();
        public int Deaths { get; private set; }

        private readonly StringBuilder log = new StringBuilder();
        private readonly List<Step> steps = new List<Step>();
        private Player.PlayerMotor motor;
        private Player.PlayerLife life;
        private Level.RoomState room;
        private Rigidbody2D body;
        private int index;
        private float stepT, totalT;
        private float savedMaxDelta;

        public void Begin(Vector2 startAt, params Step[] plan)
        {
            motor = FindFirstObjectByType<Player.PlayerMotor>();
            life = FindFirstObjectByType<Player.PlayerLife>();
            room = FindFirstObjectByType<Level.RoomState>();
            body = motor.GetComponent<Rigidbody2D>();

            log.Clear(); steps.Clear(); steps.AddRange(plan);
            index = 0; stepT = 0f; totalT = 0f; Deaths = 0; Running = true;

            body.position = startAt; body.linearVelocity = Vector2.zero;
            Physics2D.SyncTransforms();
            motor.RefreshGround();
            motor.UseTestInput = true;

            // a slow editor frame lets Unity run many physics steps at once, which would
            // desynchronise frame-driven input from the steps it is meant for
            savedMaxDelta = Time.maximumDeltaTime;
            Time.maximumDeltaTime = Time.fixedDeltaTime;

            Hook(true);
            Write("begin at " + startAt.ToString("F2"));
        }

        private void Hook(bool on)
        {
            if (life != null) { if (on) life.Died += OnDied; else life.Died -= OnDied; }
            if (room != null)
            {
                if (on) { room.GemChanged += OnGem; room.AllCollected += OnAllGems; room.RoomCompleted += OnRoomDone; }
                else { room.GemChanged -= OnGem; room.AllCollected -= OnAllGems; room.RoomCompleted -= OnRoomDone; }
            }
            foreach (var b in FindObjectsByType<Level.BreakableBox>(FindObjectsInactive.Include, FindObjectsSortMode.None))
            { if (on) b.BrokenEvent += OnBox; else b.BrokenEvent -= OnBox; }
            if (on) Level.Checkpoint.Activated += OnCheckpoint; else Level.Checkpoint.Activated -= OnCheckpoint;
            var exit = FindFirstObjectByType<Level.LevelExit>(FindObjectsInactive.Include);
            if (exit != null) { if (on) exit.Entered += OnExit; else exit.Entered -= OnExit; }
        }

        private void Write(string s) => log.AppendLine($"[{totalT:0.00}s @({body.position.x:0.0},{body.position.y:0.0})] {s}");

        private void OnDied(string reason) { Deaths++; Write("DIED: " + reason); }
        private void OnGem(int c, int t) { if (c > 0) Write($"gem {c}/{t}"); }
        private void OnAllGems() => Write("ALL GEMS - exit should open");
        private void OnRoomDone() => Write("ROOM COMPLETE");
        private void OnBox(Level.BreakableBox b) => Write("box broken: " + b.name);
        private void OnCheckpoint(Level.Checkpoint c) => Write("checkpoint: " + c.name + " respawn=" + c.RespawnPoint.ToString("F2"));
        private void OnExit() => Write("EXIT ENTERED");

        private void FixedUpdate()
        {
            if (!Running) return;
            if (index >= steps.Count) { Finish(); return; }

            var s = steps[index];
            motor.TestMove = s.move;
            motor.TestJumpHeld = s.jumpAt >= 0f && stepT >= s.jumpAt && stepT < s.jumpAt + s.jumpHold;

            stepT += Time.fixedDeltaTime;
            totalT += Time.fixedDeltaTime;
            if (stepT >= s.seconds) { Write($"step {index} done (move {s.move})"); index++; stepT = 0f; }
        }

        private void Finish()
        {
            Running = false;
            motor.TestMove = 0f; motor.TestJumpHeld = false; motor.UseTestInput = false;
            Time.maximumDeltaTime = savedMaxDelta;
            Hook(false);
            Write("end");
        }

        public void Abort() { if (Running) Finish(); }
    }
}
```

`Playtest` temporarily clamps `Time.maximumDeltaTime = Time.fixedDeltaTime` while running so a hitchy Editor frame can't batch multiple physics ticks together and desync the input script, then restores it in `Finish()`.

First run on Level 1 with the broken collision matrix still intact (walking straight right for 2.9s right past `Checkpoint_1` at x=12, `Box_1` at x=20, `Checkpoint_2` at x=22, and `Box_2` at x=28):

```
[0.00s @(6.0,2.0)] begin at (6.00, 2.00)
[1.62s @(20.0,2.0)] step 0 done (move 1)
[2.94s @(29.4,2.0)] step 1 done (move 1)
[2.94s @(29.4,2.0)] end
```

Not a single event fired: just 6 seconds of real input exposed all three broken interactions (crates didn't block, checkpoints didn't trigger, exit didn't register) that every API-level test had sailed right past for a dozen lessons.

![The player standing straight through the wooden crate at x = 20 as if it did not exist](/images/posts/unity-platformer/16/walk-through-box.webp)

After fixing the collision matrix, a 5-segment real-input run clears Level 1 with zero deaths:

```
[1.06s @(10.9,7.1)] gem 1/5                     jump from floor to platform 1
[0.84s @(27.5,13.5)] gem 2/5                    on platform 2, jump over trap B
[1.14s @(36.8,17.0)] gem 3/5                    double jump from platform 2 to platform 3
[0.70s @(29.1,3.8)] gem 4/5                     short hop over crate 2
[0.78s @(55.8,6.0)] gem 5/5                     jump over the right ledge
[0.78s @(55.8,6.0)] ALL GEMS - exit should open
[1.00s @(57.7,5.2)] ROOM COMPLETE
[1.00s @(57.7,5.2)] EXIT ENTERED
```

Quick tip when scripting a double jump: split it into two steps with a brief release in between, since holding `TestJumpHeld = true` continuously won't produce a new rising edge for the second jump.

## Two recurring bug families across the series

1. **Assuming initialization order** (4 times in lessons 8, 13, 15): fix by reading other objects' state in `Start`, re-emitting events whenever totals change, or lazily calling `GetComponent` on demand.
2. **Measuring periodic signals over a window longer than their period** (3 times): comparing a 4-unit repeating background misread parallax `0.25` as `0.75`; measuring drift over 8s (> `6.67s` cycle) reported `0.097` instead of `0.6` (lesson 14); measuring two stacked backgrounds yielded `0.48`, belonging to neither layer. Always check the period before picking a measurement window.

## Seven bugs uncovered by rebuilding and measuring every claim

When rebuilding each lesson inside a clean project and demanding real measured numbers for every claim, 7 more bugs surfaced that neither the Console nor the three tools above had caught:

| Lesson | Bug discovered | Why earlier checks missed it |
|---|---|---|
| 11 | Charger ran right off a platform edge and hovered across mid-air | Never tested charging from an elevated platform |
| 11 | Cannonballs spawned inside the pillar and returned to the pool immediately | The pool still counted every shot even though none ever flew out |
| 11 | Flyer's swoop stopped `0.38` units above the player's head | Swooped on cue, just never actually reached a stationary target |
| 12 | `stompableOnlyWhenVulnerable` on the boss asset was never read | Behavior accidentally matched the enabled flag |
| 13 | `SpriteFlash` tinted white onto an already white sprite, so the boss never flashed | Code ran cleanly with zero visible change |
| 13 | Lesson 8's `1.2`-second invulnerability grace was completely invisible | `GraceUntil` was set, yet nothing read it to blink the sprite |
| 14 | Background read the previous frame's camera position | Off by one frame, only noticeable when the camera accelerated |

Audit tools keep old bugs from creeping back; catching new ones means verifying every gameplay assumption with actual measured numbers. Every patch here has been verified in the Editor, and you should run one more WebGL build to confirm everything feels just as tight in the browser.

## Series wrap-up

Huge thanks for sticking with all 17 lessons of the Platformer series! Looking back at how far we came, from wrestling with pixel-art import settings to shipping a 3-level WebGL game, we built a rock-solid foundation: a responsive player controller with coyote time, jump buffering, double jump, wall slide/jump, and 3 swappable `PlayerData` profiles; a two-layer room-clamped camera with safe `shakeMargin`; four enemy archetypes plus the Brute boss sharing `StompCheck` and `Probe`; a decoupled `GameFeel` presentation layer; clean reuse of `PrefabPool` and `CameraShake` from our shmup series; and finally our trio of audit tools (`ArtAudit`, `ReachAudit`, `Playtest`) so we don't have to rely on playtesters to find broken physics for us.

Have fun building your own snappy platformer stages on top of this foundation, and I'll see you in the next series!
