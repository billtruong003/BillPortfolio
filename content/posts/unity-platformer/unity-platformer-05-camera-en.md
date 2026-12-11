---
title: "Platformer #5: Following the Player Without Showing Outside the Room"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-05-camera
series: "platformer"
order: 5
excerpt: "Follow the player across the 64×36 room, stay rock-steady on jumps in place, and stop dead flush against every wall. Built layer by layer, plus a clamp-order bug almost every camera script hits."
coverImage: "/images/posts/unity-platformer/05/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Camera", "Tutorial"]
published: true
featured: false
---

Ever since lesson 0, our character has been running and jumping all over the place while the camera stayed glued to the bottom-left corner at `(16, 9)` watching helplessly. In lesson 5, we'll build a proper `CameraFollow` around three clear goals: tiny micro-adjustments shouldn't make the screen wobble, jumping in place shouldn't bob the camera up and down and make players dizzy, and running into the room's edges should stop the camera right on the border without ever exposing the dark void outside the tilemap.

![Game view: camera clamped cleanly at the right boundary, with the room's right wall flush against the screen edge](/images/posts/unity-platformer/05/clamp-right.webp)

## Two camera layers, one writer per layer

Three systems all want to move the camera: our follow script, room-edge clamping, and screen shake in lesson 13. If all three write to the same Transform, whichever script runs last overwrites the others: shake running last can push the view outside the room, while follow running last wipes out the shake completely. The two-layer rig we set up in lesson 0 solves this cleanly:

![Diagram: CameraFollow writes CameraRoot's world position, while lesson 13's CameraShake writes the child Main Camera's localPosition](/images/posts/unity-platformer/05/two-layers.webp)

`CameraFollow` drives `CameraRoot` along with room clamping. `Main Camera` sits as a child at local `(0, 0, -10)` and belongs exclusively to lesson 13's shake. Two scripts writing to two separate Transforms means lesson 13 drops screen shake right in without editing a single line of this script.

## Step 1: RoomBounds

Instead of having the camera inspect Tilemaps directly (since a future room might have multiple tilemaps or deliberate empty gaps), let's declare the room's rectangle explicitly in `Assets/_Platformer/Scripts/Level/RoomBounds.cs`:

```csharp
using UnityEngine;

namespace Platformer.Level
{
    public sealed class RoomBounds : MonoBehaviour
    {
        [Tooltip("Room size in world units (= tiles at PPU 16). The reference room is 64 × 36.")]
        [SerializeField] private Vector2 size = new Vector2(64f, 36f);

        public Rect Rect => new Rect(transform.position.x, transform.position.y, size.x, size.y);
        public Vector2 Size => size;

        public Vector2 ClampCameraCentre(Vector2 centre, float halfWidth, float halfHeight)
        {
            var r = Rect;
            var x = r.width  <= halfWidth  * 2f ? r.center.x : Mathf.Clamp(centre.x, r.xMin + halfWidth,  r.xMax - halfWidth);
            var y = r.height <= halfHeight * 2f ? r.center.y : Mathf.Clamp(centre.y, r.yMin + halfHeight, r.yMax - halfHeight);
            return new Vector2(x, y);
        }

        public bool Contains(Vector2 worldPoint) => Rect.Contains(worldPoint);

        private void OnDrawGizmos()
        {
            var r = Rect;
            Gizmos.color = new Color(0.2f, 0.9f, 1f, 0.9f);
            Gizmos.DrawWireCube(r.center, r.size);
        }
    }
}
```

`ClampCameraCentre` takes a desired camera center and the viewport's half-extents, returning the closest center that keeps the whole view inside the room (and if a room is smaller than the viewport, it simply centers the camera on the room).

Create an empty GameObject named `Room` at `(0, 0, 0)` and add `RoomBounds` with Size `64 × 36`. In the Scene view, a cyan box wraps tightly around the outer edge of the room:

![Inspector of Room showing RoomBounds with Size 64 x 36](/images/posts/unity-platformer/05/roombounds-inspector.webp)

## Step 2: A naive 1:1 follow as our baseline

Start with a bare-bones `Assets/_Platformer/Scripts/Camera/CameraFollow.cs` so we can actually measure what goes wrong with a direct 1:1 follow:

```csharp
using UnityEngine;

namespace Platformer.CameraRig
{
    [DefaultExecutionOrder(100)]
    public sealed class CameraFollow : MonoBehaviour
    {
        [SerializeField] private Transform target;
        [SerializeField] private Vector2 targetOffset = new Vector2(0f, 0.85f);

        private void LateUpdate()
        {
            if (target == null) return;
            var t = (Vector2)target.position + targetOffset;
            transform.position = new Vector3(t.x, t.y, transform.position.z);
        }
    }
}
```

Three small choices here carry all the way to the final version:
- Running in `LateUpdate` with `[DefaultExecutionOrder(100)]` ensures the camera always updates last in the frame, even after any other script's `LateUpdate`.
- `targetOffset = (0, 0.85)` lifts the aim point from the feet (our lesson 0 bottom pivot) up to the middle of the character's body.
- Relying on `Rigidbody2D.Interpolate` from lesson 2: physics ticks at 50 Hz, but Unity interpolates the Transform every display frame, so `target.position` in `LateUpdate` glides smoothly without micro-stutter.

Attach this to `CameraRoot`, drag `Player` into Target, and hit Play. Jump in place on platform 3 and plot the camera's Y position to see why naive 1:1 follow feels awful:

![Graph comparing naive 1:1 camera bobbing 5.24 units up and down on a jump against the vertical-rule camera staying completely flat](/images/posts/unity-platformer/05/jump-naive-vs-rule.webp)

The red line bobs a full `5.24 units` up and down on every jump, and walking near the left wall reveals the empty void outside the room. The flat blue line underneath is what we get after layering in all four rules below.

## Step 3: Full CameraFollow

Replace `CameraFollow.cs` with the complete implementation:

```csharp
using UnityEngine;

namespace Platformer.CameraRig
{
    [DefaultExecutionOrder(100)]
    public sealed class CameraFollow : MonoBehaviour
    {
        [Header("Target")]
        [SerializeField] private Transform target;
        [SerializeField] private Player.PlayerMotor motor;
        [SerializeField] private Level.RoomBounds room;
        [SerializeField] private Camera cam;
        [SerializeField] private Vector2 targetOffset = new Vector2(0f, 0.85f);

        [Header("Dead zone (half extents, world units)")]
        [SerializeField] private Vector2 deadZone = new Vector2(1.5f, 1.0f);

        [Header("Smoothing")]
        [SerializeField, Min(0f)] private float smoothTimeX = 0.12f;
        [SerializeField, Min(0f)] private float smoothTimeY = 0.18f;

        [Header("Look-ahead")]
        [SerializeField, Min(0f)] private float lookAhead = 3f;
        [SerializeField, Min(0f)] private float lookAheadSmoothTime = 0.25f;

        [Header("Vertical rule")]
        [SerializeField] private bool snapToPlatforms = true;
        [SerializeField, Range(0.1f, 1f)] private float airborneFollowFraction = 0.6f;

        [Header("Room clamp")]
        [SerializeField, Min(0f)] private float shakeMargin = 0.35f;

        public Vector2 DesiredCentre { get; private set; }
        public bool ClampedX { get; private set; }
        public bool ClampedY { get; private set; }

        private Vector2 velocity;
        private float lookVel;
        private float currentLookAhead;
        private float lastGroundedY;

        public float HalfHeight => cam.orthographicSize;
        public float HalfWidth  => cam.orthographicSize * cam.aspect;

        private void Awake()
        {
            if (cam == null) cam = GetComponentInChildren<Camera>();
            if (target != null) lastGroundedY = AimPoint().y;
        }

        private void OnEnable()
        {
            if (target != null) SnapTo(AimPoint());
        }

        private Vector2 AimPoint() => (Vector2)target.position + targetOffset;

        public void SnapTo(Vector2 worldPoint)
        {
            velocity = Vector2.zero; lookVel = 0f;
            currentLookAhead = motor != null ? motor.FacingSign * lookAhead : 0f;
            var centre = Clamp(new Vector2(worldPoint.x + currentLookAhead, worldPoint.y));
            transform.position = new Vector3(centre.x, centre.y, transform.position.z);
            lastGroundedY = worldPoint.y;
        }

        private void LateUpdate()
        {
            if (target == null) return;
            var pos = (Vector2)transform.position;
            var t = AimPoint();

            // 1. look-ahead swings toward the facing direction
            var wantLook = motor != null ? motor.FacingSign * lookAhead : 0f;
            currentLookAhead = Mathf.SmoothDamp(currentLookAhead, wantLook, ref lookVel, lookAheadSmoothTime);

            // 2. dead zone on X: only chase once the target leaves the box
            var aimX = pos.x;
            var dx = (t.x + currentLookAhead) - pos.x;
            if (Mathf.Abs(dx) > deadZone.x) aimX = pos.x + dx - Mathf.Sign(dx) * deadZone.x;

            // 3. vertical rule: track the last grounded height, unless the player is about to leave the view
            var grounded = motor == null || motor.IsGrounded || motor.IsWallSliding;
            if (grounded) lastGroundedY = t.y;
            var aimY = pos.y;
            var refY = snapToPlatforms ? lastGroundedY : t.y;
            var dy = refY - pos.y;
            if (Mathf.Abs(dy) > deadZone.y) aimY = pos.y + dy - Mathf.Sign(dy) * deadZone.y;
            if (snapToPlatforms && !grounded)
            {
                var limit = HalfHeight * airborneFollowFraction;
                var dAir = t.y - pos.y;
                if (Mathf.Abs(dAir) > limit) aimY = pos.y + dAir - Mathf.Sign(dAir) * limit;
            }

            // 4. clamp the aim, smooth toward it, clamp again
            DesiredCentre = Clamp(new Vector2(aimX, aimY));
            var next = new Vector2(
                Mathf.SmoothDamp(pos.x, DesiredCentre.x, ref velocity.x, smoothTimeX),
                Mathf.SmoothDamp(pos.y, DesiredCentre.y, ref velocity.y, smoothTimeY));
            var clamped = Clamp(next);
            ClampedX = !Mathf.Approximately(clamped.x, next.x);
            ClampedY = !Mathf.Approximately(clamped.y, next.y);
            if (ClampedX) velocity.x = 0f;
            if (ClampedY) velocity.y = 0f;
            transform.position = new Vector3(clamped.x, clamped.y, transform.position.z);
        }

        private Vector2 Clamp(Vector2 centre)
        {
            if (room == null) return centre;
            return room.ClampCameraCentre(centre, HalfWidth + shakeMargin, HalfHeight + shakeMargin);
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.yellow;
            Gizmos.DrawWireCube(transform.position, new Vector3(deadZone.x * 2f, deadZone.y * 2f, 0f));
            if (cam != null)
            {
                Gizmos.color = new Color(1f, 1f, 1f, 0.4f);
                Gizmos.DrawWireCube(transform.position, new Vector3(HalfWidth * 2f, HalfHeight * 2f, 0f));
            }
        }
    }
}
```

On `CameraRoot`, wire up all four references: drag `Player` into **Target**; drag `Player` into **Motor** as well so Unity grabs `PlayerMotor` (the camera reads facing direction, grounded state, and wall sliding); drag `Room` into **Room**; and drag `Main Camera` into **Cam** (`Awake` finds the child camera automatically if left empty, but wiring it explicitly makes the Inspector crystal clear):

![Inspector of CameraRoot: Camera Follow with Target Player, Motor Player, Room, Cam Main Camera, Target Offset 0 0.85, Dead Zone 1.5 x 1, Smooth Time X 0.12, Y 0.18, Look Ahead 3, Snap To Platforms enabled, Shake Margin 0.35](/images/posts/unity-platformer/05/camerafollow-inspector.webp)

![Hierarchy showing CameraRoot with child Main Camera, Grid, Player, and Room](/images/posts/unity-platformer/05/hierarchy.webp)

Select `CameraRoot` in the Scene view to inspect all three gizmo layers: the cyan `RoomBounds` rectangle, the white `32 × 18` camera viewport, and the yellow dead zone in the center:

![Scene view: cyan RoomBounds around the room, white 32 x 18 camera frame, and yellow dead zone box in the middle](/images/posts/unity-platformer/05/gizmos-room.webp)

## Dead zone and SmoothDamp

Block 2 keeps the camera completely still while the aim point stays inside the `deadZone` box (`1.5 × 1.0` half-extents). Players can nudge left and right to line up a jump without the whole background tugging around; once the target exits the box, the camera only chases the excess distance. (Try setting Dead Zone to `(0, 0)` during Play mode to feel how twitchy every tiny step becomes.)

Block 4 uses `Mathf.SmoothDamp` instead of `Lerp`: it runs a critically damped spring driven by `Time.deltaTime`, so it behaves identically at 60 fps and 144 fps and tracks momentum via `velocity`. We keep X snappy at `0.12 s` and Y slightly softer at `0.18 s` because human eyes are more sensitive to vertical motion. Try setting `Smooth Time X = 0` in Play mode and you'll immediately feel the harsh jolt whenever the player crosses the dead-zone border.

## Look-ahead

Block 1 shifts the horizontal aim point by `lookAhead = 3 units` in `motor.FacingSign`'s direction, gliding smoothly over `lookAheadSmoothTime = 0.25 s` whenever you turn around. During a steady `9 unit/s` sprint, measurements show the camera actually leads the player by `0.51 units`:

![Graph of player X and camera X across the room: camera holds at the left wall at first, leads the player by 0.51 during steady running, and stops at the right boundary 47.65](/images/posts/unity-platformer/05/run-camx.webp)

Two things eat into that 3-unit offset: the dead zone absorbs `1.5`, and `SmoothDamp`'s steady-state lag behind a moving target is roughly `v × smoothTime ≈ 9 × 0.12 = 1.1`, leaving ~0.5 units of lead while sprinting. Where look-ahead really shines is when you stop and turn around: the frame glides open a full 3 units ahead of your new direction.

## Vertical rule (`Snap To Platforms`)

Block 3 is what keeps the blue line from earlier completely flat by tracking `lastGroundedY` (updated only while `IsGrounded || IsWallSliding`). Jump in place and `lastGroundedY` never moves, so the camera stays rock-steady; land on a higher platform and `lastGroundedY` updates, smoothly lifting the camera to match.

There's a safety valve for long drops: if the aim point drifts farther than `airborneFollowFraction × HalfHeight` (`0.6 × 9 = 5.4 units`) from the camera center, the camera starts chasing immediately so the player can never fall off the bottom of the screen. (Uncheck **Snap To Platforms** during Play mode to watch the vertical bobbing come right back.)

## Room clamping and the clamp-order bug

Half the viewport (`16 × 9`) plus `shakeMargin = 0.35` (reserved for lesson 13's maximum screen-shake offset) clamps the camera center to `x ∈ [16.35, 47.65]` and `y ∈ [9.35, 26.65]`. Note that `HalfWidth` comes from `cam.aspect`, so keep the Game view locked to 16:9 as set up in lesson 0.

A super common bug in camera clamp code is smoothing toward the raw aim point first and clamping the result afterward:

```csharp
var next = SmoothDamp(pos, aim);   // aim can sit outside the room
transform.position = Clamp(next);
```

When the player drops from platform 3 all the way to the floor (`aimY ≈ 2.9`, well below the bottom clamp at `9.35`), `SmoothDamp` charges full-speed toward `2.9` until `Clamp` slams on the brakes at `9.35`:

![Y over time graph: smooth-then-clamp dives fast and hits a hard wall at 9.35, while clamp-then-smooth eases gently to a stop at 9.35](/images/posts/unity-platformer/05/clamp-order.webp)

The red line hits the boundary at `~41 unit/s` and dead-stops in a single frame like slamming into an invisible wall. The fix is dead simple: clamp the target first so `SmoothDamp` naturally decelerates right into `9.35` (peaking at just `25.6 unit/s`), then still clamp once more at the end as a safety net:

```csharp
DesiredCentre = Clamp(new Vector2(aimX, aimY));   // target is already inside the room
var next = SmoothDamp(pos, DesiredCentre);
var clamped = Clamp(next);                        // final safety clamp
```

The two lines `if (ClampedX) velocity.x = 0f;` (and the same for Y) are essential too: if the camera is pinned against a wall while the player keeps pushing into it, `SmoothDamp` keeps building velocity toward the wall; failing to zero it causes a sluggish delay the moment the player turns back the other way.

Finally, `OnEnable` calls `SnapTo` so the camera starts on the exact right spot on frame one (look-ahead included) instead of panning across the room from wherever you left it in the Editor; lesson 8's checkpoint respawn will call this exact same method.

## Sanity check

- Enter Play mode: `CameraRoot` sits at `(16.35, 9.35)`, with the left wall flush against the left edge of the screen.
- Take tiny steps within ~3 tiles: the camera doesn't budge. Sprint right to the wall-jump pillars: the camera stops cleanly at `x = 47.65` with zero void visible outside the room.
- Jump in place anywhere: the camera doesn't bob vertically; jump onto platform 1 and the camera rises smoothly once you land.
- Drop straight from platform 3 to the floor: the camera follows down and eases gently into the bottom boundary.

Our camera now tracks smoothly and respects every room edge. In lesson 6, we'll slice the rest of the character sprite sheets so our player stops sliding around frozen on a single `Idle` frame, and drive all animations cleanly from code instead of tangling up an Animator transition web.
