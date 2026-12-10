---
title: "Shmup #5: 2D Collision Rules, Health, and Enemy Movement"
date: "2026-09-18"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-05-enemies-collision
series: "shmup"
order: 5
excerpt: "Configure Physics 2D layers and trigger colliders, then implement Health, DamageOnContact, and EnemyMover."
coverImage: "/images/posts/unity-shmup/05/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Define collision rules first

Shooting into empty space was good practice, sure, but it's time to put some targets on the board. Start from lesson 4's scene, save it as `SEU_05_Enemies`, and let's wire up enemies, health, and 2D trigger collisions.

We want three clean interaction rules:

- **Player bullet → Enemy**: deals 1 damage, bullet returns to pool.
- **Enemy → Player**: deals 1 damage on overlap start, enemy continues flying.
- **Player bullet → Player** and **Enemy → Enemy**: ignored.

The classic Unity trap here is the Physics 2D Layer Collision Matrix: one unchecked box makes bullets sail right through enemies with zero Console errors, zero warnings, and plenty of head-scratching.

Four pieces work together: **Collider2D** (shape), **Is Trigger** (overlap without bounce), **Rigidbody2D** (physics participation), and the **Layer Collision Matrix** (pair filtering).

## Configure Physics 2D layers and matrix

Open **Project Settings → Tags and Layers** and add five user layers: `Player`, `PlayerProjectile`, `Enemy`, `EnemyProjectile`, and `Pickup` (exact slot indices do not matter).

![The user layer list after adding them](/images/posts/unity-shmup/05/enemy_01_layers.webp)

Open **Project Settings → Physics 2D → Layer Collision Matrix**. Across those five layers, enable only four pairs:

| Pair | Enabled | Purpose |
|---|---|---|
| `PlayerProjectile × Enemy` | Yes | Player shots damage enemies |
| `Player × Enemy` | Yes | Enemy ramming damages player |
| `Player × EnemyProjectile` | Yes | Enemy fire |
| `Player × Pickup` | Yes | Pickups in lesson 9 |
| All other pairs among these five | No | Ignored |

![The Layer Collision Matrix with four boxes ticked](/images/posts/unity-shmup/05/enemy_02_collision-matrix.webp)

Double-check each intersection carefully against the screenshot. Remember that **Sorting Layer** controls render order while **Layer** controls physics filtering.

Per [Unity's RigidbodyType2D.Kinematic documentation](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/RigidbodyType2D.Kinematic.html), trigger overlaps are exempt from the Kinematic–Kinematic restriction: two Kinematic bodies still fire `OnTriggerEnter2D` without enabling `Use Full Kinematic Contacts`, provided both use 2D physics components.

## Implement Health and DamageOnContact

`Health` tracks HP, resets on `OnEnable`, and emits distinct lifecycle events. Enemies release or destroy themselves at 0 HP; the player stays in the scene so lesson 8's HUD and Game Over state can still inspect it.

**Assets/_ShootEmUp/Scripts/Combat/Health.cs**

```csharp
using System;
using BillLab.Common.Pooling;
using UnityEngine;

namespace ShootEmUp.Combat
{
    [DefaultExecutionOrder(-100)]
    public sealed class Health : MonoBehaviour
    {
        [Tooltip("Hit points at spawn. Restored every time the object is enabled, so pooled objects come back full.")]
        [SerializeField] private int maxHealth = 1;

        [Tooltip("Enemies and projectiles vanish when they die (pool release or Destroy). The player ship stays so the HUD and Game Over screen can still read it.")]
        [SerializeField] private bool removeOnDeath = true;

        public int Max => maxHealth;
        public int Current { get; private set; }
        public bool IsDead => Current <= 0;
        public bool Invulnerable { get; set; }
        public event Action<Health> Changed;
        public event Action<Health> Damaged;
        public event Action<Health> Died;

        private void OnEnable()
        {
            Current = maxHealth;
            Invulnerable = false;
            Changed?.Invoke(this);
        }
        public void SetMax(int value)
        {
            maxHealth = Mathf.Max(1, value);
            Current = maxHealth;
            Changed?.Invoke(this);
        }

        public void Heal(int amount)
        {
            if (IsDead || amount <= 0) return;
            Current = Mathf.Min(maxHealth, Current + amount);
            Changed?.Invoke(this);
        }

        public void TakeDamage(int amount)
        {
            if (IsDead || Invulnerable || amount <= 0) return;

            Current = Mathf.Max(0, Current - amount);
            Changed?.Invoke(this);
            Damaged?.Invoke(this);
            if (!IsDead) return;

            Died?.Invoke(this);
            if (!removeOnDeath) return;

            var pooled = GetComponent<PooledObject>();
            if (pooled != null) pooled.Release();
            else Destroy(gameObject);
        }
    }
}
```

`OnEnable` restores `Current` to `maxHealth` so pooled enemies always respawn at full HP. `[DefaultExecutionOrder(-100)]` ensures `Health` initializes before listeners that read `Current` during their own `OnEnable`.

Separating the three events keeps lessons 8 and 10 clean: `Changed` updates HUD on damage or heal, `Damaged` triggers hit flashes and SFX only on actual damage, and `Died` fires once at zero HP.

Next, create `DamageOnContact.cs`:

**Assets/_ShootEmUp/Scripts/Combat/DamageOnContact.cs**

```csharp
using BillLab.Common.Pooling;
using UnityEngine;
namespace ShootEmUp.Combat
{
    [RequireComponent(typeof(Collider2D))]
    public sealed class DamageOnContact : MonoBehaviour
    {
        [SerializeField, Min(0)] private int damage = 1;
        [SerializeField] private bool releaseSelfOnHit = true;
        public int Damage { get => damage; set => damage = Mathf.Max(0, value); }
        private bool consumed;
        private void OnEnable() => consumed = false;
        private void OnTriggerEnter2D(Collider2D other)
        {
            if (consumed || !isActiveAndEnabled) return;
            var health = other.GetComponentInParent<Health>();
            if (health == null || health.IsDead) return;
            if (releaseSelfOnHit) consumed = true;
            health.TakeDamage(damage);
            if (!releaseSelfOnHit) return;
            var pooled = GetComponent<PooledObject>();
            if (pooled != null) pooled.Release();
            else Destroy(gameObject);
        }
    }
}
```

Setting `consumed = true` **before** calling `health.TakeDamage(damage)` is a tiny detail that saves you from a very real physics bug. If a bullet overlaps two colliders in the same physics step, Unity invokes `OnTriggerEnter2D` twice before deactivation finishes. Flipping `consumed` first blocks the second callback so one laser can't accidentally double-kill two stacked enemies.

Using `GetComponentInParent<Health>()` supports colliders mounted on child objects.

## ScreenBounds and EnemyMover

Create `ScreenBounds.cs` and `EnemyMover.cs`:

**Assets/_ShootEmUp/Scripts/Core/ScreenBounds.cs**

```csharp
using UnityEngine;

namespace ShootEmUp.Core
{
    public static class ScreenBounds
    {
        public static Rect Get(Camera camera = null)
        {
            if (camera == null) camera = Camera.main;

            var halfHeight = camera.orthographicSize;
            var halfWidth = halfHeight * camera.aspect;
            var center = (Vector2)camera.transform.position;
            return new Rect(center.x - halfWidth, center.y - halfHeight, halfWidth * 2f, halfHeight * 2f);
        }
    }
}
```

**Assets/_ShootEmUp/Scripts/Enemies/EnemyMover.cs**

```csharp
using BillLab.Common.Pooling;
using ShootEmUp.Core;
using UnityEngine;

namespace ShootEmUp.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(PooledObject))]
    public sealed class EnemyMover : MonoBehaviour
    {
        [Tooltip("World units per second, downwards.")]
        [SerializeField] private float speed = 3f;

        [Tooltip("Extra distance below the screen before the enemy is recycled, so it fully disappears first.")]
        [SerializeField] private float despawnMargin = 2f;

        private Rigidbody2D body;
        private PooledObject pooled;
        private float despawnY;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            pooled = GetComponent<PooledObject>();
        }

        private void OnEnable()
        {
            despawnY = ScreenBounds.Get().yMin - despawnMargin;
        }

        private void FixedUpdate()
        {
            body.MovePosition(body.position + Vector2.down * (speed * Time.fixedDeltaTime));

            if (body.position.y < despawnY)
            {
                pooled.Release();
            }
        }
    }
}
```

`ScreenBounds` centralizes orthographic viewport math for lessons 7 and 9. Off-screen enemies call `pooled.Release()` directly instead of `TakeDamage()`, so escaping enemies never trigger `Died` or award score in lesson 8. `despawnMargin` keeps them from popping out while still visible at the bottom edge.

## Configure the three prefabs and objects

- **`Bullet_Player.prefab`**: Layer **PlayerProjectile**, **CapsuleCollider2D** (`Is Trigger = true`, ~`(0.35, 1.1)`), Kinematic Rigidbody 2D, and `DamageOnContact` (**Damage = 1**, **Release Self On Hit = true**).

![The trigger collider on the bullet prefab](/images/posts/unity-shmup/05/enemy_03_bullet-prefab-collider.webp)

- **`Enemy_Insect.prefab`**: Layer **Enemy**, **CircleCollider2D** (`Is Trigger = true`, radius ~`0.45`), Kinematic Rigidbody 2D, `PooledObject`, `Health` (**Max = 2**, **Remove On Death = true**), `EnemyMover` (**Speed = 3**), and `DamageOnContact` (**Damage = 1**, **Release Self On Hit = false** so ramming enemies keep flying).

![The components on the Enemy_Insect prefab](/images/posts/unity-shmup/05/enemy_04_enemy-prefab.webp)

- **`Player` (in scene)**: Layer **Player**, **PolygonCollider2D** (`Is Trigger = true`, fitted to hull), Kinematic Rigidbody 2D, and `Health` (**Max = 3**, **Remove On Death = false**).

![The collider and Health on the ship](/images/posts/unity-shmup/05/enemy_05_player-collider-health.webp)

Collider sizes scale with the object's Transform, so verify hitboxes visually with Gizmos enabled in Scene view. Scene-placed enemies have no owning `PrefabPool` yet and fall back to `Destroy` via `PooledObject` until lesson 7 pools them.

## Place three test enemies

Drag three `Enemy_Insect` instances into the scene above the top edge (`Y = 8`) at `(−2.2, 9.5)`, `(0, 11)`, and `(2.2, 12.5)` so they enter staggered:

![The three enemies in the Hierarchy](/images/posts/unity-shmup/05/enemy_06_hierarchy.webp)

![Game view at the start, enemies not yet in frame](/images/posts/unity-shmup/05/enemy_07_game-view-start.webp)

## Run the verification matrix

Test each rule one by one (flip the Inspector to Debug mode so you can watch `Health.Current` tick down live):

1. **Bullet vs enemy**: first hit leaves 1 HP; second hit removes the enemy. Each bullet returns to the pool immediately on contact.
2. **Enemy vs player**: ship loses 1 HP on overlap entry only (`OnTriggerEnter2D` fires once per contact, not every frame).
3. **Overlap penetration guard**: stack two enemies and shoot the overlap. Only one takes damage, with zero `already released` Console errors.
4. **Off-screen cleanup**: do not shoot; confirm all three enemies despawn below the frame.
5. **Zero HP survival**: take three hits on `Player`; ship reaches 0 HP without being destroyed.

![Shooting down enemies in Game view](/images/posts/unity-shmup/05/enemy_08_shooting-enemies.webp)

If collisions fail completely, check in order: **Layer Collision Matrix → Is Trigger → Rigidbody2D → collider bounds → positions**. If hits fire with wrong numbers, inspect `Damage` and `Max Health`.

Once all five checks pass, give yourself a quick high-five: you've got real combat! Next time, we pull all these hardcoded stats out of our prefabs and move them into ScriptableObjects.

## Source for this stage

[Download the lesson 5 scripts](/downloads/shmup/lesson-05.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #6](/lab/unity-shmup-06-scriptable-objects-en).
