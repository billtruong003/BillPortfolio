---
title: "Shmup #2: Player Movement with Input System and Rigidbody2D"
date: "2026-09-15"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-02-player-movement
series: "shmup"
order: 2
excerpt: "Wire Unity Input System actions to Kinematic Rigidbody2D movement and clamp the ship inside camera bounds."
coverImage: "/images/posts/unity-shmup/02/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## From hardware input to world position

Welcome back! Last time we framed our 9:16 stage, set up the parallax stars, and parked our ship near the bottom. Now let's actually fly it.

Unity's Input System keeps hardware bindings nicely separated from gameplay code:

`Device → Binding → Move Action → Vector2 → Rigidbody2D.MovePosition`

Keyboard keys and gamepad sticks feed the same `Move` action, returning a single `Vector2`. Movement code reads that vector without branching per device.

Start from the lesson 1 scene and save it as `SEU_02_PlayerMove`. By the end, WASD, arrow keys, and a gamepad stick move the ship and clamp it cleanly inside the screen edges.

## Create the Move action

In `_ShootEmUp/Input`, create an **Input Actions** asset named **ShmupControls**. Add an Action Map named **Gameplay**, then add an Action named **Move** (**Action Type = Value**, **Control Type = Vector2**).

Add an **Up/Down/Left/Right Composite** for WASD (keep **Mode = Digital Normalized**), a second composite for arrow keys, and a `<Gamepad>/leftStick` binding. Click **Save Asset**.

![The map, action, and binding columns in the Input Actions editor](/images/posts/unity-shmup/02/move_01_input-actions-editor.webp)

Leave `Fire` for lesson 3. Control Schemes are unnecessary here since the script reads the action directly.

Keep **Digital Normalized** enabled: without normalization, holding W + D yields a vector of length `√2 ≈ 1.41`, making diagonal flight 41% faster than cardinal movement.

## Reference Unity.InputSystem in the asmdef

Select `ShootEmUp.asmdef`, open **Assembly Definition References**, add **Unity.InputSystem**, and click **Apply**.

![Unity.InputSystem listed in the ShootEmUp.asmdef references](/images/posts/unity-shmup/02/move_02_asmdef-inspector.webp)

Without this reference, Unity throws `namespace UnityEngine.InputSystem could not be found` even though the package is clearly installed. That one trips up just about everyone the first time they use `.asmdef` files, so always check your assembly references first when a known package suddenly "doesn't exist."

## Read in Update, move in FixedUpdate

Create `Scripts/Player/PlayerMovement.cs`:

**Assets/_ShootEmUp/Scripts/Player/PlayerMovement.cs**

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace ShootEmUp.Player
{
    [RequireComponent(typeof(Rigidbody2D))]
    public sealed class PlayerMovement : MonoBehaviour
    {
        [Tooltip("Input Actions asset that contains the Gameplay/Move action.")]
        [SerializeField] private InputActionAsset controls;

        [Tooltip("World units per second at full stick / key press.")]
        [SerializeField] private float speed = 8f;

        [Tooltip("Keep this much distance (world units) between the ship pivot and the screen edge.")]
        [SerializeField] private Vector2 edgePadding = new Vector2(1.2f, 1f);

        private Rigidbody2D body;
        private InputAction moveAction;
        private Vector2 moveInput;
        private Vector2 minBounds;
        private Vector2 maxBounds;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            moveAction = controls.FindAction("Gameplay/Move", throwIfNotFound: true);
            CacheCameraBounds();
        }

        private void OnEnable()
        {
            moveAction.Enable();
        }

        private void OnDisable()
        {
            moveAction.Disable();
        }

        private void Update()
        {
            moveInput = moveAction.ReadValue<Vector2>();
        }

        private void FixedUpdate()
        {
            CacheCameraBounds();
            var target = body.position + moveInput * (speed * Time.fixedDeltaTime);
            target.x = Mathf.Clamp(target.x, minBounds.x, maxBounds.x);
            target.y = Mathf.Clamp(target.y, minBounds.y, maxBounds.y);
            body.MovePosition(target);
        }

        private void CacheCameraBounds()
        {
            var cam = Camera.main;
            var halfHeight = cam.orthographicSize;
            var halfWidth = halfHeight * cam.aspect;
            var center = (Vector2)cam.transform.position;

            minBounds = center - new Vector2(halfWidth, halfHeight) + edgePadding;
            maxBounds = center + new Vector2(halfWidth, halfHeight) - edgePadding;
        }
    }
}
```

`Update` runs every render frame; `FixedUpdate` runs on a fixed physics tick. At 144 fps some frames have zero physics steps; at 30 fps a frame can trigger several.

Caching `moveInput` in `Update` avoids missed inputs between physics ticks, while calling `body.MovePosition` inside `FixedUpdate` keeps Rigidbody2D sweeps accurate for lesson 5's collisions. Polling works here because `Move` is a continuous held state; one-shot actions like `Fire` use callbacks in lesson 3.

## Clamp against hull bounds, not the pivot

The camera spans `±4.5` horizontally and `±8` vertically. Clamping the pivot to those raw bounds lets half the ship clip off screen.

For a 2.4 × 2 unit ship, **Edge Padding = (1.2, 1)** restricts the pivot to X `−3.3..3.3` and Y `−7..7`. Measure half your own sprite's rendered size if it differs.

`CacheCameraBounds` runs per physics step so window resizes stay accurate. It assumes an unrotated orthographic camera (lesson 10 implements screen shake on a child camera rig to preserve these coordinates).

## Configure Rigidbody2D and wire references

Attach `PlayerMovement` to `Player`. `[RequireComponent(typeof(Rigidbody2D))]` adds a **Rigidbody 2D** automatically; set **Body Type = Kinematic** and **Interpolate = Interpolate**.

`Kinematic` gives script full control without gravity pulling the ship downward. `Interpolate` smooths visual motion between physics ticks on high-refresh displays.

![PlayerMovement with the Controls field unwired](/images/posts/unity-shmup/02/move_03_player-inspector-before-wire.webp)

Drag the **`ShmupControls` asset** from the Project window into **Controls**:

![PlayerMovement after wiring Controls](/images/posts/unity-shmup/02/move_04_player-inspector-after-wire.webp)

Set **Speed = 8** and match **Edge Padding** to your ship sprite.

## Verify movement

Press Play, click inside Game view, and test every case:

| Input | Expected Vector2 | Expected behavior |
|---|---|---|
| Nothing held | (0, 0) | Ship stops immediately |
| D | (1, 0) | Moves right |
| W | (0, 1) | Moves up |
| W + D | Length 1 diagonal | Same speed as cardinal movement |
| Slight stick tilt | Length < 1 | Moves proportionally slower |
| Held into all four edges | Clamped | Stops flush with each border |

![The ship moving inside the frame](/images/posts/unity-shmup/02/move_05_movement.webp)

## Troubleshooting

If the ship refuses to budge, run down this quick checklist in order:

1. **Game view lacks focus.** Click inside Game view so Input System actually receives keystrokes.
2. **Input Actions asset is unsaved.** The Input Actions editor does not autosave, and it will happily let you debug for five minutes before you notice the little asterisk on the tab.
3. **Controls is `None`.** Assign `ShmupControls` in the Inspector.
4. **Action path mismatch.** `FindAction("Gameplay/Move")` is case-sensitive.

If the Console logs an input backend error, double-check **Project Settings → Player → Active Input Handling**:

![Active Input Handling in Player Settings](/images/posts/unity-shmup/02/move_06_input-system-settings.webp)

If the ship clips off-screen edges, tweak **Edge Padding** to match half your sprite dimensions. Just remember that Inspector edits made during Play Mode revert the second you hit Stop (every Unity dev learns that one the hard way at least once).

Take the ship for a quick spin around all four borders until it feels snappy. Once you're happy with the movement, save the scene and we'll bolt on the lasers in lesson 3.

## Source for this stage

[Download the lesson 2 scripts](/downloads/shmup/lesson-02.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #3](/lab/unity-shmup-03-shooting-en).
