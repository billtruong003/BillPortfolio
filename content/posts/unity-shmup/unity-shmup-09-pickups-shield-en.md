---
title: "Shmup #9: Pickups, Timed Buffs, and Weighted Drop Tables"
date: "2026-09-22"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-09-pickups-shield
series: "shmup"
order: 9
excerpt: "Implement heal, shield, and rapid-fire pickups with refreshable timers and two-stage weighted loot drops."
coverImage: "/images/posts/unity-shmup/09/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Define buff rules before adding drop randomness

Now that we have a real game loop, let's give runs some momentum and reward. Today we're adding three classic arcade pickups: Extra Life, Shield, and Rapid Fire.

Save the scene as `SEU_09_Pickups`. The sneaky part of pickups isn't loot probability; it's cleanly refreshing active timers and wiping buffs on death. Lock down each pickup's exact rules first:

| Type | Effect | On re-collect | Expiration |
|---|---|---|---|
| `ExtraLife` | Heal 1 HP (clamped to `Max`) | Heals again if below `Max` | Instant |
| `Shield` | Invulnerable for 6 s | Resets timer to 6 s from now | Disables invulnerability and visual |
| `RapidFire` | Swaps in `Weapon_Rapid` for 6 s | Resets timer to 6 s from now | Restores `Weapon_Laser` |

`ExtraLife` is consumed even at full HP without exceeding `Max`. On Game Over, no pickups can be collected and all active buffs clear immediately.

## Define PickupData and PlayerPowerups

**Assets/_ShootEmUp/Scripts/Data/PickupData.cs**

```csharp
using UnityEngine;

namespace ShootEmUp.Data
{
    public enum PickupKind
    {
        ExtraLife,
        Shield,
        RapidFire,
    }
    [CreateAssetMenu(menuName = "ShootEmUp/Pickup Data", fileName = "Pickup_New")]
    public sealed class PickupData : ScriptableObject
    {
        public Sprite sprite;
        public PickupKind kind;

        [Tooltip("Seconds the effect lasts. Ignored by instant effects like Extra Life.")]
        [Min(0f)] public float duration = 6f;

        [Tooltip("Weapon swapped in while a Rapid Fire pickup is active.")]
        public WeaponData weaponOverride;

        [Min(0f)] public float fallSpeed = 2f;
    }
}
```

In `ScriptableObjects/Pickups`, create `Pickup_ExtraLife` (`ExtraLife`, Fall Speed `2`), `Pickup_Shield` (`Duration = 6`), and `Pickup_RapidFire` (`Duration = 6`):

![A PickupData asset in the Inspector](/images/posts/unity-shmup/09/pickup_01_pickupdata.webp)

Create **`Weapon_Rapid`** (**Shots Per Second = 15**, **Projectile Speed = 14**, **Damage = 1**) and assign it to `Pickup_RapidFire.weaponOverride`.

Update `PlayerShooting` from the lesson 9 package, which adds `OverrideWeapon` and `ClearOverride`. Never cheat by mutating `Weapon_Laser` fields at runtime for rapid fire: remember from lesson 6 that ScriptableObject edits persist after Play Mode ends, which would leave your base laser firing like a minigun on the next run.

**Assets/_ShootEmUp/Scripts/Player/PlayerPowerups.cs**

```csharp
using System.Collections;
using ShootEmUp.Combat;
using ShootEmUp.Data;
using UnityEngine;

namespace ShootEmUp.Player
{
    [RequireComponent(typeof(Health), typeof(PlayerShooting))]
    public sealed class PlayerPowerups : MonoBehaviour
    {
        [Tooltip("Child object shown while the shield is active (sprite 'shield').")]
        [SerializeField] private GameObject shieldVisual;

        private Health health;
        private PlayerShooting shooting;
        private Coroutine shieldRoutine;
        private Coroutine weaponRoutine;

        private void Awake()
        {
            health = GetComponent<Health>();
            shooting = GetComponent<PlayerShooting>();
        }

        private void OnEnable()
        {
            ClearEffects();
            health.Died += OnDied;
        }

        private void OnDisable()
        {
            health.Died -= OnDied;
            ClearEffects();
        }
        private void OnDied(Health _) => ClearEffects();
        private void ClearEffects()
        {
            StopAllCoroutines();
            shieldRoutine = null;
            weaponRoutine = null;
            health.Invulnerable = false;
            shooting.ClearOverride();
            if (shieldVisual != null) shieldVisual.SetActive(false);
        }

        public void Collect(PickupData data)
        {
            if (!isActiveAndEnabled || health.IsDead || data == null) return;
            switch (data.kind)
            {
                case PickupKind.ExtraLife:
                    health.Heal(1);
                    break;
                case PickupKind.Shield:
                    Restart(ref shieldRoutine, ShieldFor(data.duration));
                    break;
                case PickupKind.RapidFire:
                    Restart(ref weaponRoutine, WeaponFor(data.weaponOverride, data.duration));
                    break;
            }
        }

        private void Restart(ref Coroutine slot, IEnumerator routine)
        {
            if (slot != null) StopCoroutine(slot);
            slot = StartCoroutine(routine);
        }

        private IEnumerator ShieldFor(float seconds)
        {
            health.Invulnerable = true;
            if (shieldVisual != null) shieldVisual.SetActive(true);
            yield return new WaitForSeconds(seconds);
            health.Invulnerable = false;
            if (shieldVisual != null) shieldVisual.SetActive(false);
        }

        private IEnumerator WeaponFor(WeaponData weapon, float seconds)
        {
            shooting.OverrideWeapon(weapon);
            yield return new WaitForSeconds(seconds);
            shooting.ClearOverride();
        }
    }
}
```

Calling `ClearEffects` in `OnEnable`, `OnDisable`, and `OnDied` guarantees no shield coroutine or weapon override leaks across death or restart.

![PlayerPowerups on the ship](/images/posts/unity-shmup/09/pickup_07_player-powerups.webp)

Add a child under `Player` named **Shield** with the shield sprite (**Sorting Layer = Player**, **Order = 1**), inactive by default, and assign it to **Shield Visual**:

![Shield as a disabled child object](/images/posts/unity-shmup/09/pickup_08_shield-child.webp)

## Implement Pickup and test manually first

**Assets/_ShootEmUp/Scripts/Pickups/Pickup.cs**

```csharp
using BillLab.Common.Pooling;
using ShootEmUp.Core;
using ShootEmUp.Data;
using ShootEmUp.Player;
using UnityEngine;

namespace ShootEmUp.Pickups
{
    [RequireComponent(typeof(SpriteRenderer), typeof(Rigidbody2D), typeof(PooledObject))]
    public sealed class Pickup : MonoBehaviour
    {
        [SerializeField] private PickupData data;

        [Tooltip("Extra distance below the screen before the pickup is recycled.")]
        [SerializeField] private float despawnMargin = 1.5f;

        private SpriteRenderer spriteRenderer;
        private Rigidbody2D body;
        private PooledObject pooled;
        private float despawnY;
        private bool consumed;

        private void Awake()
        {
            spriteRenderer = GetComponent<SpriteRenderer>();
            body = GetComponent<Rigidbody2D>();
            pooled = GetComponent<PooledObject>();
        }

        private void OnEnable()
        {
            consumed = false;
            despawnY = ScreenBounds.Get().yMin - despawnMargin;
            if (data != null) Apply(data);
        }

        public void Apply(PickupData newData)
        {
            data = newData;
            spriteRenderer.sprite = data.sprite;
        }

        private void FixedUpdate()
        {
            body.MovePosition(body.position + Vector2.down * (data.fallSpeed * Time.fixedDeltaTime));
            if (body.position.y < despawnY) pooled.Release();
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (consumed || !isActiveAndEnabled) return;
            var health = other.GetComponentInParent<ShootEmUp.Combat.Health>();
            if (health == null || health.IsDead) return;
            var powerups = other.GetComponentInParent<PlayerPowerups>();
            if (powerups == null) return;

            if (!powerups.isActiveAndEnabled) return;
            consumed = true;
            powerups.Collect(data);
            pooled.Release();
        }
    }
}
```

Setting `consumed = true` before `powerups.Collect(data)` mirrors `DamageOnContact`, blocking double-collection within one physics step. Pickups falling past `despawnY` recycle cleanly.

Create **`Pickup_Generic.prefab`**: Layer **Pickup**, Sprite Renderer on Sorting Layer **Projectiles**, Kinematic Rigidbody2D, **CircleCollider2D** (`Is Trigger = true`, radius `0.4`), `PooledObject`, and `Pickup` defaulting to `Pickup_ExtraLife` (`Player × Pickup` is already enabled in the Layer Collision Matrix from lesson 5).

![The Pickup_Generic prefab](/images/posts/unity-shmup/09/pickup_04_pickup-prefab.webp)

Drop one `Pickup_Generic` manually above the ship and test all three `PickupData` assets before wiring up RNG. Always test pickups deterministically first; nothing eats an afternoon faster than debugging a broken pickup while wondering if you're just rolling unlucky drops. Delete the test instance once verified.

## Refresh timers instead of overlapping coroutines

| Time | Event |
|---|---|
| `t = 0` | Collect Shield (expires at `t = 6`) |
| `t = 4` | Collect Shield again; cancel old coroutine, new expiry at `t = 10` |
| `t = 6` | Shield remains active |
| `t = 10` | Shield expires |

`Restart(ref slot, routine)` stops the previous coroutine before starting a new one. Forget to cancel it and the first coroutine wakes up right on schedule at `t = 6`, ripping away your freshly refreshed shield way too early. Separate `shieldRoutine` and `weaponRoutine` slots let both buffs run at the same time.

![The shield active around the ship](/images/posts/unity-shmup/09/pickup_09_shield-active.webp)

![Firing rapidly with Weapon_Rapid](/images/posts/unity-shmup/09/pickup_10_rapidfire.webp)

## Two-stage drop probability: drop chance + weighted table

Separate **"does it drop?"** (`EnemyData.dropChance`) from **"what drops?"** (`PickupTable`).

Update `EnemyData.cs` from the lesson 9 package to expose `dropChance`. Set it to `1` while testing, then tune for gameplay: `InsectBasic = 0.3`, `InsectFast = 0.4`, `Asteroid_Small = 0.1`, `Asteroid_Medium = 0.25`, `Asteroid_Large = 1`.

![Drop Chance on EnemyData](/images/posts/unity-shmup/09/pickup_03_enemydata-dropchance.webp)

**Assets/_ShootEmUp/Scripts/Data/PickupTable.cs**

```csharp
using System;
using UnityEngine;

namespace ShootEmUp.Data
{
    [CreateAssetMenu(menuName = "ShootEmUp/Pickup Table", fileName = "Pickups_New")]
    public sealed class PickupTable : ScriptableObject
    {
        [Serializable]
        public struct Entry
        {
            public PickupData pickup;
            [Min(0f)] public float weight;
        }

        public Entry[] entries = Array.Empty<Entry>();

        public PickupData Roll()
        {
            var total = 0f;
            if (entries == null) return null;
            foreach (var e in entries) if (e.pickup != null && e.weight > 0f) total += e.weight;
            if (total <= 0f) return null;

            var r = UnityEngine.Random.Range(0f, total);
            PickupData lastValid = null;
            foreach (var e in entries)
            {
                if (e.pickup == null || e.weight <= 0f) continue;
                lastValid = e.pickup;
                if (r < e.weight) return e.pickup;
                r -= e.weight;
            }
            return lastValid;
        }
    }
}
```

Create **`Pickups_Default`** with weights `ExtraLife = 1`, `Shield = 2`, `RapidFire = 3`:

![The PickupTable with three entries](/images/posts/unity-shmup/09/pickup_02_pickuptable.webp)

Weights normalize automatically by their sum (`6`), giving conditional odds of `1/6`, `2/6`, and `3/6`. Combined with `InsectBasic`'s `0.3` drop chance, a Shield drops at `0.3 × 2/6 = 10%` per kill.

## Wire PickupDropper to Enemy.Killed

**Assets/_ShootEmUp/Scripts/Pickups/PickupDropper.cs**

```csharp
using BillLab.Common.Pooling;
using ShootEmUp.Data;
using ShootEmUp.Enemies;
using UnityEngine;

namespace ShootEmUp.Pickups
{
    public sealed class PickupDropper : MonoBehaviour
    {
        [SerializeField] private PrefabPool pickupPool;
        [SerializeField] private PickupTable table;

        private void OnEnable()
        {
            Enemy.Killed += OnEnemyKilled;
        }

        private void OnDisable()
        {
            Enemy.Killed -= OnEnemyKilled;
        }

        private void OnEnemyKilled(Enemy enemy)
        {
            if (enemy.Data.dropChance <= 0f || Random.value >= enemy.Data.dropChance) return;

            var pickup = table.Roll();
            if (pickup == null) return;

            pickupPool.Get(enemy.transform.position, Quaternion.identity).GetComponent<Pickup>().Apply(pickup);
        }
    }
}
```

`PickupDropper` subscribes to lesson 8's `Enemy.Killed` without modifying scoring or event signatures, reading both `enemy.Data.dropChance` and `enemy.transform.position` before the enemy returns to its pool.

Create **PickupPool** (`Prefab = Pickup_Generic`, `Prewarm = 5`, `Max Size = 30`) and **PickupDropper**, then wire both references:

![PickupDropper before wiring](/images/posts/unity-shmup/09/pickup_05_dropper-before.webp)

![PickupDropper after wiring](/images/posts/unity-shmup/09/pickup_06_dropper-after.webp)

## Verification pass

Run through six quick checks: `ExtraLife` clamps at `Max`, `Shield` blocks damage and expires cleanly, `RapidFire` reverts to `Weapon_Laser`, grabbing a duplicate refreshes the timer without cutting out early, pickups ignore a dead ship after Game Over, and Restart clears every active buff. Keep in mind that at `dropChance = 0.3`, dry streaks of 5 to 7 kills are totally normal.

Play a couple of runs, chain a Shield straight into Rapid Fire, and save the scene once everything resets cleanly. Next up is easily my favorite lesson in the series: sound, hit flashes, explosions, and screen shake.

## Source for this stage

[Download the lesson 9 scripts](/downloads/shmup/lesson-09.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #10](/lab/unity-shmup-10-audio-juice-en).
