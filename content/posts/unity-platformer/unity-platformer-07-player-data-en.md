---
title: "Platformer #7: Three Characters, Three Game Feels, One Prefab"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-07-player-data
series: "platformer"
order: 7
excerpt: "Extract all 19 movement feel numbers out of the motor into a ScriptableObject. Three assets for three characters: a fast high-jumper, a balanced runner, and a heavy fox with long braking slides and no double jump. Swapping the asset changes both visuals and controls."
coverImage: "/images/posts/unity-platformer/07/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "ScriptableObject", "Tutorial"]
published: true
featured: false
---

The CraftPix pack gives us three playable characters, and only swapping their sprites would be a waste. In lesson 7, we are pulling all 19 movement feel numbers into a `ScriptableObject` so a single shared prefab can play as three distinct personalities: Balanced, Light (fast runner, high jumper), and Heavy (long braking slide, low jump, no double jump).

![Three characters standing side by side in game: Balanced, Light, Heavy](/images/posts/unity-platformer/07/three-chars.webp)

## Why pull numbers out of the motor

Right now, every tuning parameter lives directly on `PlayerMotor`'s Inspector. By lesson 15, the game will have 3 levels: multiplying 3 characters by 3 levels gives you 9 separate copies of those numbers, and editing run speed in 9 places by hand is a guaranteed way to miss one. Moving the data into a `ScriptableObject` asset gives every scene a single source of truth: tweak an asset once and every level updates automatically. (It is the same asset + `Apply` in `OnEnable` pattern from the shmup series, except here it directly shapes game feel like braking slide distance and wall-jump kick.)

## PlayerData

Create `Assets/_Platformer/Scripts/Player/PlayerData.cs`:

```csharp
using UnityEngine;

namespace Platformer.Player
{
    [CreateAssetMenu(menuName = "Platformer/Player Data", fileName = "Player_New")]
    public sealed class PlayerData : ScriptableObject
    {
        [Header("Look")]
        public string displayName = "Runner";
        public RuntimeAnimatorController animator;
        public Sprite portrait;

        [Header("Run")]
        [Min(0f)] public float moveSpeed = 9f;
        [Min(0.01f)] public float accelTime = 0.12f;
        [Min(0.01f)] public float decelTime = 0.08f;
        [Range(0f, 1f)] public float airControl = 0.7f;

        [Header("Jump (design numbers)")]
        [Min(0.1f)] public float jumpHeight = 5.5f;
        [Min(0.05f)] public float timeToApex = 0.4f;
        [Min(1f)] public float fallGravityMultiplier = 1.6f;
        [Range(0f, 1f)] public float jumpCutMultiplier = 0.4f;
        [Min(0f)] public float maxFallSpeed = 32f;

        [Header("Air jumps")]
        [Range(1, 3)] public int maxJumps = 2;
        [Range(0.2f, 1.5f)] public float airJumpHeightScale = 0.85f;

        [Header("Wall")]
        public bool canWallJump = true;
        [Min(0f)] public float wallSlideSpeed = 4f;
        [Range(0.2f, 1.5f)] public float wallJumpHeightScale = 0.9f;
        [Min(0f)] public float wallJumpPush = 10f;
        [Min(0f)] public float wallJumpLock = 0.15f;

        [Header("Forgiveness")]
        [Min(0f)] public float coyoteTime = 0.1f;
        [Min(0f)] public float jumpBufferTime = 0.1f;
        [Min(0f)] public float wallCoyoteTime = 0.1f;

        public float Gravity => 2f * jumpHeight / (timeToApex * timeToApex);
        public float JumpVelocity => Gravity * timeToApex;
    }
}
```

The **Look** section holds presentation data (display name, Animator Controller, and portrait sprite for the character select screen in lesson 15). The other 19 fields keep the exact names and defaults from lessons 2 through 4. Only the ground and wall probe box dimensions stay on the motor, since they depend on the collider shared by all three characters. `[CreateAssetMenu]` adds an entry to the Project window's Create menu, while `Gravity` and `JumpVelocity` are computed properties (hidden in the Inspector, but readable directly by other scripts and the debugger).

## Creating the three character assets

Inside `Assets/_Platformer/ScriptableObjects/Players`, use **Create > Platformer > Player Data** to create three assets: `Player_Balanced`, `Player_Light`, and `Player_Heavy`:

![Project window: ScriptableObjects/Players folder containing Player_Balanced, Player_Heavy, and Player_Light](/images/posts/unity-platformer/07/project-players.webp)

Leave `Player_Balanced` at its defaults. Fill in `Player_Light` and `Player_Heavy` using the table below (blank cells stay at default), and assign each character's Animator Controller to **Animator** and its `Idle_0` sprite to **Portrait**:

| Group | Field | Balanced | Light | Heavy | What the player feels |
|---|---|---|---|---|---|
| Look | Display Name | Balanced | Light | Heavy | Name shown on the select screen |
| Run | Move Speed | 9 | 10.5 | 7.5 | Top horizontal speed |
| | Accel / Decel Time | 0.12 / 0.08 | 0.08 / 0.06 | 0.20 / 0.15 | Heavy starts slowly and slides to a stop |
| | Air Control | 0.7 | 0.9 | 0.5 | How easily you steer mid-air |
| Jump | Jump Height / Time To Apex | 5.5 / 0.4 | 6.5 / 0.42 | 4.5 / 0.33 | Peak height and how snappy the rise feels |
| | Fall Gravity Multiplier | 1.6 | 1.4 | 2.0 | How much faster falling is than rising |
| | Jump Cut Multiplier | 0.4 | 0.35 | 0.5 | How much momentum releasing Jump early trims |
| | Max Fall Speed | 32 | 30 | 36 | Terminal falling speed |
| Air jumps | Max Jumps | 2 | 2 | **1** | Heavy has no double jump |
| | Air Jump Height Scale | 0.85 | 1.0 | 0.85 | Height ratio of the second jump |
| Wall | Wall Slide Speed | 4 | 8 | 2.5 | Light slips fast on walls, Heavy grips well |
| | Wall Jump Height Scale | 0.9 | 0.8 | 1.0 | Wall-jump height ratio |
| | Wall Jump Push / Lock | 10 / 0.15 | 8 / 0.12 | 12 / 0.20 | Push force away from wall and input lock duration |
| Forgiveness | Coyote / Buffer / Wall Coyote | 0.1 / 0.1 / 0.1 | 0.12 / 0.12 / 0.08 | 0.08 / 0.1 / 0.12 | Grace windows for early and late presses |

![Inspector for Player_Heavy: Display Name, Animator Player_Char3, Move Speed 7.5, Accel 0.2, Decel 0.15, Air Control 0.5, Jump Height 4.5, Time To Apex 0.33, Fall Gravity Multiplier 2, Max Jumps 1, Wall Slide Speed 2.5, Wall Jump Push 12, Wall Jump Lock 0.2](/images/posts/unity-platformer/07/playerdata-heavy.webp)

The derived gravity naturally separates how each character feels: Balanced is `68.75`, Light is `73.70`, and Heavy is `82.64 unit/s²`. Combined with `fallGravityMultiplier = 2.0`, Heavy's jump feels low, punchy, and weighted.

### Building Controllers for Char2 and Char3

Slice the 5 multi-frame sheets for `Char2` and `Char3` just like in lesson 6 (`32 × 32`, `Bottom Center`). To avoid accidentally adding new clips into `Player_Char1`:
1. Create an Animator Controller named `Player_Char2` inside `Animation/Player/Char2`, and temporarily drag it into the Controller slot on `Player`.
2. Open the Animation window and create all 7 clips with exact state names `Idle`, `Run`, `Jump`, `Fall`, `Double_Jump`, `Wall_Jump`, and `Hit` (since `PlayerAnimator` calls `Animator.Play` by exact state name).
3. Repeat for `Player_Char3`, then swap `Player`'s Controller slot back to `Player_Char1` so Scene view shows the default character.

## Wiring `PlayerData` into Motor and Animator

### `PlayerMotor.cs`

Add the `data` field, expose a `Data` property, and call `Apply` inside `OnEnable`:

```csharp
[Header("Character")]
[SerializeField] private PlayerData data;
```

```csharp
public PlayerData Data => data;
```

```csharp
private void OnEnable()
{
    moveAction.Enable(); jumpAction.Enable();
    if (data != null) Apply(data);
}

public void Apply(PlayerData d)
{
    data = d;
    moveSpeed = d.moveSpeed; accelTime = d.accelTime; decelTime = d.decelTime; airControl = d.airControl;
    jumpHeight = d.jumpHeight; timeToApex = d.timeToApex; fallGravityMultiplier = d.fallGravityMultiplier;
    jumpCutMultiplier = d.jumpCutMultiplier; maxFallSpeed = d.maxFallSpeed;
    maxJumps = d.maxJumps; airJumpHeightScale = d.airJumpHeightScale;
    canWallJump = d.canWallJump; wallSlideSpeed = d.wallSlideSpeed; wallJumpHeightScale = d.wallJumpHeightScale;
    wallJumpPush = d.wallJumpPush; wallJumpLock = d.wallJumpLock; wallCoyoteTime = d.wallCoyoteTime;
    coyoteTime = d.coyoteTime; jumpBufferTime = d.jumpBufferTime;
}
```

Keeping local fields on the motor and copying them through `Apply` instead of reading `data.*` directly lets the motor still work in quick test scenes when `data == null`, and prevents a mid-jump parameter change if someone edits the asset during Play mode. The trade-off is remembering to update three places whenever you add a new feel parameter: `PlayerData`, the motor field, and `Apply`.

### `PlayerAnimator.cs`

Add `ApplyData()` and call it in `Awake` to load the controller from the asset, reset `Current = State.Idle`, and play `IdleHash` so the next `LateUpdate` derives the right state cleanly:

```csharp
private void Awake()
{
    animator = GetComponent<Animator>();
    sprite = GetComponent<SpriteRenderer>();
    motor = GetComponent<PlayerMotor>();
    ApplyData();
    animator.Play(IdleHash);
}

public void ApplyData()
{
    var d = motor != null ? motor.Data : null;
    if (d != null && d.animator != null && animator.runtimeAnimatorController != d.animator)
    {
        animator.runtimeAnimatorController = d.animator;
        Current = State.Idle;
        animator.Play(IdleHash, 0, 0f);
    }
}
```

Drag `Player_Balanced` into the **Data** slot on `Player`. Quick troubleshooting tip: if you swap character assets, hit Play, and notice zero difference, the very first place to check is whether this slot is still `None (Player Data)`:

![Player Motor Inspector: Character section with Data set to Player_Balanced, followed by the existing Run and Jump fields](/images/posts/unity-platformer/07/motor-data-field.webp)

## Shared Prefab and runtime character swapping

Drag `Player` from the Hierarchy into `Assets/_Platformer/Prefabs` to turn it into a shared prefab for every level (the object icon in the Hierarchy turns blue). From here on, the collider, Rigidbody, motor, and animator all live in one prefab. Edit it once and every scene inherits the change; which character spawns comes down to the single Data slot:

![Hierarchy: Player shown with the blue prefab icon](/images/posts/unity-platformer/07/hierarchy-prefab.webp)

![Inspector: Player Prefab header with Overrides, Select, and Open buttons](/images/posts/unity-platformer/07/prefab-inspector.webp)

Both `Apply` and `ApplyData` can be called anytime at runtime without reloading the scene (the character select screen in lesson 15 uses these exact two lines):

```csharp
motor.Apply(lightData);
playerAnimator.ApplyData();
```

## Measuring all three characters on the same test script

Running all three characters through the exact same input sequence: run for 1 second, release, stop completely, then hold Jump for a full-height jump:

![Two graphs: velocity after releasing input where Heavy slows down the latest with a 0.49 slide; jump height curve with Light at 6.19, Balanced at 5.23, and Heavy at 4.23](/images/posts/unity-platformer/07/three-chars-graphs.webp)

| Measured stat | Balanced | Light | Heavy |
|---|---|---|---|
| Top speed | 9.00 | 10.50 | 7.50 |
| Braking slide after release | 0.27 u in 0.08 s | 0.21 u in 0.06 s | 0.49 u in 0.16 s |
| Jump height | 5.23 | 6.19 | 4.23 |
| Airtime | 0.72 s | 0.78 s | 0.56 s |

Every measured jump height lands half a physics step below its target, just as we saw in lesson 3 (`6.5 -> 6.19`, `4.5 -> 4.23`). The biggest difference shows up in how each character traverses the room: Heavy has no double jump (`maxJumps = 1`) and only reaches `4.23 < 5`, so it cannot hop straight onto platform 1 from the floor. To compensate, it has the strongest wall grip (`2.5 unit/s`) and strongest wall-jump kick (`12 unit/s`, `0.2 s` lock), making the vertical shaft at the end of the room effortless. Light does the opposite: it slips down walls quickly (`8 unit/s`), but dominates open air with a `6.19` jump and a full-height 100% double jump.

## Verification

- `Player_Balanced`: matches the exact behavior from the end of lesson 6.
- Switch to `Player_Light`: yellow sprite, higher run speed, clears platform 1 easily on a single jump.
- Switch to `Player_Heavy`: fox sprite, noticeable braking slide, pressing Jump a second time mid-air does nothing, standing next to platform 1 cannot reach the ledge (`4.23 < 5`), yet climbing the wall-jump shaft feels super solid.

Our player prefab is now clean and can swap playstyles in two lines of code. In lesson 8, we will give the room some real danger: traps, checkpoints, and a snappy `0.8 s` death/respawn loop with zero scene reloads plus `1.2 s` of invulnerability to prevent death loops.
