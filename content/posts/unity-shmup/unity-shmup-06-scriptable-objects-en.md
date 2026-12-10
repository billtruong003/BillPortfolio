---
title: "Shmup #6: Data-Driven Enemies and Weapons with ScriptableObjects"
date: "2026-09-19"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-06-scriptable-objects
series: "shmup"
order: 6
excerpt: "Separate static config from runtime state using EnemyData, WeaponData, and runtime Apply()."
coverImage: "/images/posts/unity-shmup/06/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Separate configuration from structure

Right now we have one enemy prefab with numbers typed straight into its Inspector. That feels totally fine for a single bug, right up until you want five enemy types and have to edit five prefabs every time you nudge a collider. Both of our enemy types share the exact same components (`SpriteRenderer`, `Rigidbody2D`, `Collider2D`, `Health`, `EnemyMover`, `DamageOnContact`) and differ only in data:

| Type | HP | Speed | Score |
|---|---|---|---|
| **InsectBasic** | 2 | 3 | 10 |
| **InsectFast** | 1 | 5.5 | 20 |

Keep **one prefab** and move variant stats into **ScriptableObject assets**. Save the scene as `SEU_06_Data`.

## Three data layers that must stay separate

| Layer | Responsibility | Example |
|---|---|---|
| **Prefab** | Component hierarchy and shared setup | `Rigidbody2D`, collider, `Enemy` |
| **ScriptableObject** | Shared read-only type config | `maxHealth = 2`, `speed = 3` |
| **Instance component** | Mutable per-object runtime state | Enemy A at 1 HP, Enemy B at 2 HP |

Never store mutable runtime HP on a `ScriptableObject`: if you do, every enemy sharing that asset loses health together and drops dead the moment you shoot one of them (funny once, awful in a real game). Runtime HP stays on `Health.Current`.

## Define EnemyData

**Assets/_ShootEmUp/Scripts/Data/EnemyData.cs**

```csharp
using UnityEngine;

namespace ShootEmUp.Data
{
    [CreateAssetMenu(menuName = "ShootEmUp/Enemy Data", fileName = "Enemy_New")]
    public sealed class EnemyData : ScriptableObject
    {
        [Header("Look")]
        public Sprite sprite;

        [Header("Stats")]
        [Min(1)] public int maxHealth = 2;
        [Min(0f)] public float speed = 3f;
        [Min(0)] public int contactDamage = 1;

        [Header("Reward")]
        [Min(0)] public int scoreValue = 10;
    }
}
```

`[CreateAssetMenu]` exposes the asset in the Project window's **Create** menu. Including `scoreValue` now avoids revisiting every enemy asset in lesson 8.

In `ScriptableObjects/Enemies`, create two assets via **Create → ShootEmUp → Enemy Data**:

| Asset | Sprite | Max Health | Speed | Contact Damage | Score |
|---|---|---|---|---|---|
| `Enemy_InsectBasic` | Standard enemy | 2 | 3 | 1 | 10 |
| `Enemy_InsectFast` | Second enemy | 1 | 5.5 | 1 | 20 |

![An EnemyData asset in the Inspector](/images/posts/unity-shmup/06/data_02_enemydata-inspector.webp)

## Apply config to components at runtime

Data flow at activation:

`EnemyData → Enemy.Apply() → SpriteRenderer / Health / EnemyMover / DamageOnContact`

Before creating `Enemy`, overwrite `Health`, `DamageOnContact`, and `EnemyMover` with the lesson 6 versions (which expose `SetMax`, `Speed`, and `Damage`) at their existing paths so prefab GUID references stay intact.

**Assets/_ShootEmUp/Scripts/Enemies/Enemy.cs**

```csharp
using ShootEmUp.Combat;
using ShootEmUp.Data;
using UnityEngine;

namespace ShootEmUp.Enemies
{
    [RequireComponent(typeof(SpriteRenderer), typeof(Health), typeof(EnemyMover))]
    [RequireComponent(typeof(DamageOnContact))]
    public sealed class Enemy : MonoBehaviour
    {
        [Tooltip("Which enemy type this instance is. Swap the asset, not the prefab.")]
        [SerializeField] private EnemyData data;

        public EnemyData Data => data;

        private SpriteRenderer spriteRenderer;
        private Health health;
        private EnemyMover mover;
        private DamageOnContact contactDamage;

        private void Awake()
        {
            spriteRenderer = GetComponent<SpriteRenderer>();
            health = GetComponent<Health>();
            mover = GetComponent<EnemyMover>();
            contactDamage = GetComponent<DamageOnContact>();
        }

        private void OnEnable()
        {
            if (data == null)
            {
                Debug.LogError($"{name}: no EnemyData assigned, enemy will use prefab defaults.", this);
                return;
            }

            Apply(data);
        }
        public void Apply(EnemyData newData)
        {
            data = newData;
            spriteRenderer.sprite = data.sprite;
            health.SetMax(data.maxHealth);
            mover.Speed = data.speed;
            contactDamage.Damage = data.contactDamage;
        }
    }
}
```

`Apply` runs in `OnEnable` so pooled enemies always reload their stats and refill HP via `SetMax`. Making `Apply` public lets lesson 7's spawner rent a generic enemy and assign its type on the fly.

Open `Enemy_Insect.prefab`, attach `Enemy`, and assign **`Enemy_InsectBasic`** to `Data`. Individual component numbers now act only as fallback defaults before `OnEnable` overwrites them.

Before Play Mode (prefab defaults):

![Components on the enemy before Apply runs](/images/posts/unity-shmup/06/data_04_enemy-component-before.webp)

In Play Mode (populated from `EnemyData`):

![Components on the enemy after Apply runs](/images/posts/unity-shmup/06/data_05_enemy-component-after.webp)

If values stay unchanged, check that `Data` is assigned and check the Console for `no EnemyData assigned`.

## Test a variant via instance override

Select the middle hand-placed enemy in the scene and override its `Data` field to `Enemy_InsectFast`:

![The overridden Data row shown in bold on the instance](/images/posts/unity-shmup/06/data_06_instance-override.webp)

Resist the muscle memory to click **Apply All** here, or `InsectFast` will overwrite the prefab default for every bug. Press Play and verify all three properties: the outer enemies move slowly and take 2 hits, while the middle enemy zips down fast and pops in 1 hit.

![Two different enemy types produced from one prefab](/images/posts/unity-shmup/06/data_08_two-enemy-types.webp)

## Extract WeaponData

**Assets/_ShootEmUp/Scripts/Data/WeaponData.cs**

```csharp
using UnityEngine;

namespace ShootEmUp.Data
{
    [CreateAssetMenu(menuName = "ShootEmUp/Weapon Data", fileName = "Weapon_New")]
    public sealed class WeaponData : ScriptableObject
    {
        [Min(0.1f)] public float shotsPerSecond = 6f;
        [Min(0f)] public float projectileSpeed = 14f;
        [Min(1)] public int damage = 1;
    }
}
```

Create **`Weapon_Laser`** with **Shots Per Second = 6**, **Projectile Speed = 14**, and **Damage = 1**:

![The WeaponData asset in the Inspector](/images/posts/unity-shmup/06/data_03_weapondata-inspector.webp)

Update `Projectile` and `PlayerShooting` from the lesson 6 package. `PlayerShooting` replaces its raw fire-rate field with a `WeaponData` reference and calls `Configure(speed, damage)` on each rented projectile.

**Assets/_ShootEmUp/Scripts/Combat/Projectile.cs**

```csharp
using BillLab.Common.Pooling;
using UnityEngine;

namespace ShootEmUp.Combat
{
    [RequireComponent(typeof(Rigidbody2D), typeof(PooledObject), typeof(DamageOnContact))]
    public sealed class Projectile : MonoBehaviour
    {
        [Tooltip("World units per second. Overridden by WeaponData when fired by PlayerShooting.")]
        [SerializeField] private float speed = 14f;

        [Tooltip("Seconds before the projectile goes back to the pool, even if it hit nothing.")]
        [SerializeField] private float lifetime = 2f;

        private Rigidbody2D body;
        private PooledObject pooled;
        private DamageOnContact contactDamage;
        private float despawnTime;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            pooled = GetComponent<PooledObject>();
            contactDamage = GetComponent<DamageOnContact>();
        }

        private void OnEnable()
        {
            despawnTime = Time.time + lifetime;
        }

        public void Configure(float newSpeed, int damage)
        {
            speed = newSpeed;
            contactDamage.Damage = damage;
        }

        private void Update()
        {
            if (Time.time >= despawnTime)
            {
                pooled.Release();
            }
        }

        private void FixedUpdate()
        {
            body.MovePosition(body.position + (Vector2)transform.up * (speed * Time.fixedDeltaTime));
        }
    }
}
```

Select `Player`, assign `Weapon_Laser` to **Weapon**, and confirm `Controls`, `Projectile Pool`, and `Muzzle` remain wired:

![PlayerShooting with the Weapon field wired](/images/posts/unity-shmup/06/data_07_playershooting-weapon.webp)

## When ScriptableObject edits take effect

During Play Mode, changing `Weapon_Laser.shotsPerSecond` from 6 to 12 alters fire rate immediately because `PlayerShooting` reads `WeaponData` **on every shot**. Changing `Enemy_InsectBasic.speed` affects only newly enabled enemies because `Enemy` reads `EnemyData` **once in `OnEnable`**. ScriptableObjects do not push updates to existing instances.

One Unity quirk to keep in mind: **ScriptableObject edits persist after you exit Play Mode** (unlike regular scene component edits). That's awesome for live balancing, and super sneaky if you forget to revert a test tweak. Reset `Weapon_Laser` back to `6 / 14 / 1` once you're done playing around.

Save your scene when both enemy types and the weapon asset behave cleanly. In lesson 7, we ditch the three hand-placed enemies and build a proper wave spawner.

## Source for this stage

[Download the lesson 6 scripts](/downloads/shmup/lesson-06.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #7](/lab/unity-shmup-07-waves-asteroids-en).
