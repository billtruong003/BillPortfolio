---
title: "Shmup #3: Player Shooting and Projectile Lifecycle"
date: "2026-09-16"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-03-shooting
series: "shmup"
order: 3
excerpt: "Build a projectile prefab, muzzle transform, and time-based fire cooldown using Unity Input System."
coverImage: "/images/posts/unity-shmup/03/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Separate the shooter from the bullet

Now that our ship can weave around the screen, let's let it shoot. We'll mostly be firing into empty space today since enemies don't show up until lesson 5, and yes, we're going to spawn `Bullet_Player(Clone)` instances with `Instantiate` and `Destroy` on purpose. Every Unity performance tip tells you not to do that in production, and they're right. Doing it the straightforward way here lets us actually watch the Hierarchy churn before we replace it with an object pool in lesson 4.

![The ship firing a stream of lasers upward](/images/posts/unity-shmup/03/shoot_06_firing.webp)

Start from the lesson 2 scene and save it as `SEU_03_Shoot`. There are no enemies yet, so projectiles deal no damage.

Shooting splits cleanly into two scripts: `PlayerShooting` controls **when and where** a shot spawns, while `Projectile` controls **flight and expiration**. Separating them reflects their independent lifetimes: bullets keep flying after the ship moves or stops firing.

## Build the Bullet_Player prefab

Any runtime-spawned entity (bullets, enemies, VFX) should be a prefab so edits propagate to every instance.

Create an Empty named **Bullet_Player**:
1. Add a **Sprite Renderer** with the laser sprite on Sorting Layer **Projectiles**, scaled smaller than the ship.
2. Add the `Projectile` script below (**Speed = 14**, **Lifetime = 2**).
3. Configure its **Rigidbody 2D** as **Body Type = Kinematic** with **Interpolate = Interpolate** (physics will handle trigger detection in lesson 5).

Drag `Bullet_Player` from the Hierarchy into `_ShootEmUp/Prefabs` to create a `.prefab` asset:

![Bullet_Player.prefab sitting in the Prefabs folder](/images/posts/unity-shmup/03/shoot_02_prefab-in-project.webp)

Double-click the prefab to open **Prefab Mode** and inspect the asset directly:

![The Bullet_Player Inspector in Prefab Mode](/images/posts/unity-shmup/03/shoot_01_bullet-prefab-inspector.webp)

Changes in Prefab Mode update the asset and all instances; changes on a scene instance create bold per-instance overrides (used in lesson 6 for enemy variants). Delete `Bullet_Player` from the Hierarchy once saved.

## Implement Projectile

Create `Scripts/Combat/Projectile.cs`:

**Assets/_ShootEmUp/Scripts/Combat/Projectile.cs**

```csharp
using UnityEngine;

namespace ShootEmUp.Combat
{
    [RequireComponent(typeof(Rigidbody2D))]
    public sealed class Projectile : MonoBehaviour
    {
        [Tooltip("World units per second.")]
        [SerializeField] private float speed = 14f;

        [Tooltip("Seconds before the projectile removes itself, even if it hit nothing. Keeps the scene from filling up.")]
        [SerializeField] private float lifetime = 2f;

        private Rigidbody2D body;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
        }

        private void OnEnable()
        {
            Destroy(gameObject, lifetime);
        }

        private void FixedUpdate()
        {
            body.MovePosition(body.position + (Vector2)transform.up * (speed * Time.fixedDeltaTime));
        }
    }
}
```

Two design choices here pay off later:

- **`transform.up` instead of `Vector2.up`**: the projectile flies along its own facing, so enemy projectiles in lesson 5 can rotate 180° and reuse the same script.
- **Expiration in `OnEnable` instead of `Start`**: `Start` only runs once per object, whereas `OnEnable` runs every time an object turns back on, lining us up nicely for lesson 4's pool. Just remember that lesson 4 replaces `Destroy(gameObject, lifetime)` completely; leaving a stray `Destroy` inside a pooled bullet is a classic way to watch your ammo permanently vanish mid-run.

Verify standalone flight by dragging `Bullet_Player` into the scene and pressing Play. It should fly upward and vanish after ~2 seconds. Remove the test instance afterward.

## Add a Muzzle child transform

Create an Empty child under `Player` named **Muzzle** at local `(0, 1.05, 0)`, rotation `0`. Using a child Transform instead of hardcoded offsets in code saves you from digging back into scripts every time you swap or resize your ship sprite.

## Add the Fire action and PlayerShooting

Open `ShmupControls` and add a **Button** action named **Fire** under **Gameplay**. Bind Space, Left Mouse Button, and `<Gamepad>/buttonSouth`, then click **Save Asset**.

Create `Scripts/Player/PlayerShooting.cs`:

**Assets/_ShootEmUp/Scripts/Player/PlayerShooting.cs**

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace ShootEmUp.Player
{
    public sealed class PlayerShooting : MonoBehaviour
    {
        [Tooltip("Input Actions asset that contains the Gameplay/Fire action.")]
        [SerializeField] private InputActionAsset controls;

        [Tooltip("Prefab spawned for every shot. Its 'up' must point in the travel direction.")]
        [SerializeField] private GameObject projectilePrefab;

        [Tooltip("Where the projectile appears. A child Transform at the ship's nose.")]
        [SerializeField] private Transform muzzle;

        [Tooltip("Fire rate while the button is held.")]
        [SerializeField] private float shotsPerSecond = 6f;

        private InputAction fireAction;
        private float nextShotTime;

        private void Awake()
        {
            fireAction = controls.FindAction("Gameplay/Fire", throwIfNotFound: true);
        }

        private void OnEnable()
        {
            fireAction.Enable();
        }

        private void OnDisable()
        {
            fireAction.Disable();
        }

        private void Update()
        {
            if (!fireAction.IsPressed() || Time.time < nextShotTime)
            {
                return;
            }

            Instantiate(projectilePrefab, muzzle.position, muzzle.rotation);
            nextShotTime = Time.time + 1f / shotsPerSecond;
        }
    }
}
```

`IsPressed()` supports continuous fire while held (use `WasPressedThisFrame()` for semi-auto).

Cooldown gating compares against `Time.time`, keeping cadence independent of frame rate. At 6 shots/sec (`1/6 ≈ 0.167s` interval):

| Elapsed time | Behavior |
|---|---|
| `t = 0` | Fires immediately while held |
| `0 < t < 0.167` | Blocked by cooldown |
| `t ≥ 0.167` | Next eligible frame fires and resets `nextShotTime` |

Firing runs in `Update` for frame-tight input response, while projectile physics movement stays in `FixedUpdate`.

## Wire PlayerShooting references

Attach `PlayerShooting` to `Player`:

![PlayerShooting with three unwired fields](/images/posts/unity-shmup/03/shoot_03_player-inspector-before-wire.webp)

| Field | Source | Value |
|---|---|---|
| Controls | Project window | `ShmupControls` |
| Projectile Prefab | Project window | `Bullet_Player.prefab` |
| Muzzle | Hierarchy | `Player/Muzzle` |
| Shots Per Second | Value | `6` |

`Controls` and `Projectile Prefab` expect assets from the Project window; `Muzzle` is a `Transform` and must come from the scene Hierarchy.

![PlayerShooting with all three references wired](/images/posts/unity-shmup/03/shoot_04_player-inspector-after-wire.webp)

## Verify firing and inspect the Hierarchy

Press Play, move, and hold Fire. Bullets should spawn at `Muzzle`, fly independently, stop spawning on release, and expire after 2 seconds.

Watch the Hierarchy while holding Fire:

![Rows of Bullet_Player(Clone) in the Hierarchy during Play](/images/posts/unity-shmup/03/shoot_05_hierarchy-clones-in-play.webp)

At 6 shots/sec and a 2-second lifetime, roughly `6 × 2 = 12` clones stay live at once. Every row popping in is an `Instantiate` allocation; every row popping out is a `Destroy` leaving managed garbage behind. Twelve bullets won't make your desktop sweat, sure, but wait until lesson 7 throws 30 enemies at you. Save the scene once firing feels crisp, and I'll see you in lesson 4 to swap this clone factory for a real object pool.

## Source for this stage

[Download the lesson 3 scripts](/downloads/shmup/lesson-03.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #4](/lab/unity-shmup-04-object-pool-en).
