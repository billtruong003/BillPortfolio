---
title: "Shmup #4: Object Pooling for Projectiles"
date: "2026-09-17"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-04-object-pool
series: "shmup"
order: 4
excerpt: "Replace Instantiate/Destroy with Unity ObjectPool<T>, define OnEnable reset rules, and migrate shooting to pooled bullets."
coverImage: "/images/posts/unity-shmup/04/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## 360 Instantiate calls per minute

Remember that wall of `Bullet_Player(Clone)` rows flashing in the Hierarchy at the end of lesson 3? Today we clean that up.

At 6 shots/sec, holding Fire triggers 360 `Instantiate` and 360 `Destroy` calls per minute from the player alone. Each `Instantiate` allocates a GameObject and its components; each `Destroy` leaves managed garbage behind, and sooner or later the garbage collector picks the exact moment you're dodging a tight shot to hiccup the frame.

| Approach | Lifecycle | Allocation |
|---|---|---|
| **Lesson 3** | `Instantiate → travel → Destroy` | New instance every shot |
| **Lesson 4** | `Rent → position → enable → travel → return` | Reuses prewarmed instances |

Gameplay behavior stays identical to lesson 3; only object ownership changes. Save the scene as `SEU_04_Pool`.

## How an object pool works

A pool pre-allocates inactive instances and cycles them between two live states instead of destroying them:

```text
Inactive (in the pool)
      │ Get()
      ▼
   Active (in flight)
      │ Release()
      ▼
Inactive (in the pool)
```

If the pool runs empty, it allocates a new copy on demand. Pooling buys predictable allocation timing; actual frame-time gains always depend on profiling.

## Trade-offs and when to pool

Pooling introduces two real costs:

1. **Permanent memory footprint**: prewarmed instances stay allocated for the entire scene lifetime, even when idle.
2. **Manual state reset**: a rented instance keeps stale fields from its previous life (position, velocity, HP, running coroutines). Forgetting to reset state in `OnEnable` is easily the #1 bug people hit with pooling, where a fresh bullet suddenly expires on frame one or an enemy spawns half-dead.

Pool objects with **high count, short lifetime, and identical structure**: bullets, enemies, asteroids, VFX bursts, floating damage numbers, one-shot `AudioSource`s, and virtualized UI rows. Never pool singletons or low-count entities (`Player`, `Camera`, `GameManager`, a boss).

## Unity's ObjectPool callbacks

`UnityEngine.Pool.ObjectPool<T>` is generic and knows nothing about `GameObject`, so we supply four callbacks:

| Callback | Trigger | Implementation |
|---|---|---|
| `createFunc` | Pool has no inactive spares | `Instantiate` prefab |
| `actionOnGet` | Caller invokes `Get()` | Position, reset physics, enable |
| `actionOnRelease` | Caller invokes `Release()` | Disable (`SetActive(false)`) |
| `actionOnDestroy` | Inactive count exceeds `maxSize` | `Destroy` |

Renting and returning toggle `SetActive` with zero heap allocations.

## Responsibility split

| Component | Owns | Does not own |
|---|---|---|
| `PrefabPool` | Creation, prewarming, transform/body reset, enabling | Damage rules |
| `PooledObject` | Owning pool reference; idempotent `Release()` guard | Lifetime timers |
| `Projectile` | Flight and expiration timing | Pool storage |

`Projectile` talks to `PooledObject`, never `PrefabPool`, so the same prefab works both inside a pool and when dropped manually into a scene for testing.

## Build the pool in a shared assembly

Because pooling is not shmup-specific, put it in `_Common`. Create `_Common/Scripts/BillLab.Common.asmdef` (**Name = BillLab.Common**), then add **BillLab.Common** to `ShootEmUp.asmdef` under **Assembly Definition References**.

Keep dependencies strictly one-way (`ShootEmUp → BillLab.Common`). Referencing `ShootEmUp` from `Common` breaks compilation with a circular dependency.

Create `_Common/Scripts/Pooling/PooledObject.cs`:

**Assets/_Common/Scripts/Pooling/PooledObject.cs**

```csharp
using UnityEngine;
namespace BillLab.Common.Pooling
{
    [DisallowMultipleComponent]
    public sealed class PooledObject : MonoBehaviour
    {
        public PrefabPool Pool { get; internal set; }
        private bool released;
        private void OnEnable() => released = false;
        public void Release()
        {
            if (released) return;
            released = true;
            if (Pool != null) Pool.Release(gameObject);
            else Destroy(gameObject);
        }
    }
}
```

`OnEnable` clears `released` on every reuse, preventing duplicate returns from corrupting the pool (combat code still guards against applying damage twice). The `else Destroy(gameObject)` fallback keeps unpooled test instances working normally.

Next, create `_Common/Scripts/Pooling/PrefabPool.cs`:

**Assets/_Common/Scripts/Pooling/PrefabPool.cs**

```csharp
using UnityEngine;
using UnityEngine.Pool;
namespace BillLab.Common.Pooling
{
    public sealed class PrefabPool : MonoBehaviour
    {
        [SerializeField] private GameObject prefab;
        [SerializeField, Min(0)] private int prewarm = 20;
        [SerializeField, Min(1)] private int maxSize = 100;
        private ObjectPool<GameObject> pool;
        private Transform staging;
        public int CountActive => pool.CountActive;
        public int CountInactive => pool.CountInactive;
        private void Awake()
        {
            var holder = new GameObject("Inactive factory");
            holder.SetActive(false);
            staging = holder.transform;
            staging.SetParent(transform, false);
            pool = new ObjectPool<GameObject>(Create, null,
                go => go.SetActive(false), go => Destroy(go), true,
                Mathf.Max(1, prewarm), Mathf.Max(1, maxSize));
            var warm = new GameObject[Mathf.Min(prewarm, Mathf.Max(1, maxSize))];
            for (var i = 0; i < warm.Length; i++) warm[i] = pool.Get();
            foreach (var go in warm) pool.Release(go);
        }
        private GameObject Create()
        {
            var go = Instantiate(prefab, staging);
            go.SetActive(false);
            go.transform.SetParent(transform, false);
            var pooled = go.GetComponent<PooledObject>();
            if (pooled == null) pooled = go.AddComponent<PooledObject>();
            pooled.Pool = this;
            return go;
        }
        public GameObject Get(Vector3 position, Quaternion rotation, Vector3? scale = null)
        {
            var go = pool.Get();
            go.transform.SetPositionAndRotation(position, rotation);
            go.transform.localScale = scale ?? prefab.transform.localScale;
            var body = go.GetComponent<Rigidbody2D>();
            if (body != null)
            {
                body.position = position;
                body.rotation = rotation.eulerAngles.z;
                body.linearVelocity = Vector2.zero;
                body.angularVelocity = 0f;
            }
            go.SetActive(true);
            return go;
        }
        public void Release(GameObject go) => pool.Release(go);
        private void OnDestroy() => pool?.Clear();
    }
}
```

Key implementation details in `PrefabPool`:

- **Inactive staging parent (`Inactive factory`)**: this is a handy Unity trick worth keeping in your toolkit. Calling `Instantiate` and then `SetActive(false)` still fires `Awake` and `OnEnable` before deactivation (triggering timers or VFX during prewarm). Instantiating under a disabled parent creates objects inactive from birth.
- **Batch prewarm**: `ObjectPool<T>` only invokes `Create` on `Get()`; `defaultCapacity` only sizes the internal array. Renting all `N` instances before releasing them forces `N` distinct copies instead of recycling one copy `N` times.
- **`maxSize` caps stored spares**, not live active instances. Excess returns are destroyed (see [Unity's ObjectPool documentation](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Pool.ObjectPool_1.html)).
- **Nullable struct vs UnityEngine.Object**: `scale ?? prefab.transform.localScale` works because `Vector3?` is a C# nullable struct. For Unity components (`pooled == null`), keep explicit `== null` checks because Unity overrides equality for destroyed objects.

## Migrate Projectile and PlayerShooting

Replace `Projectile.cs` completely (remove lesson 3's `Destroy(gameObject, lifetime)`):

**Assets/_ShootEmUp/Scripts/Combat/Projectile.cs**

```csharp
using BillLab.Common.Pooling;
using UnityEngine;

namespace ShootEmUp.Combat
{
    [RequireComponent(typeof(Rigidbody2D), typeof(PooledObject))]
    public sealed class Projectile : MonoBehaviour
    {
        [Tooltip("World units per second.")]
        [SerializeField] private float speed = 14f;

        [Tooltip("Seconds before the projectile goes back to the pool, even if it hit nothing.")]
        [SerializeField] private float lifetime = 2f;

        private Rigidbody2D body;
        private PooledObject pooled;
        private float despawnTime;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            pooled = GetComponent<PooledObject>();
        }

        private void OnEnable()
        {
            despawnTime = Time.time + lifetime;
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

`despawnTime` resets in `OnEnable` so every rented bullet gets a full lifetime. Follow this rule across all pooled components: **any per-life state must reset in `OnEnable`**. Because `Update` stops running while a GameObject is inactive, a returned bullet never double-releases.

In `PlayerShooting`, change `GameObject projectilePrefab` to `PrefabPool projectilePool`, and replace `Instantiate(...)` with `projectilePool.Get(muzzle.position, muzzle.rotation)`. The full script is in the [lesson 4 source package](/downloads/shmup/lesson-04.zip).

## Wire the pool in five steps

1. Open `Bullet_Player.prefab` and verify **Rigidbody 2D**, `Projectile`, and **`PooledObject`** are all there (`[RequireComponent]` doesn't always backfill prefabs already sitting on disk, so add `PooledObject` manually if it's missing):

![The Bullet_Player prefab showing the PooledObject component](/images/posts/unity-shmup/04/pool_02_prefab-with-pooledobject.webp)

2. Create an Empty in the Hierarchy named `BulletPool`.
3. Attach `PrefabPool` with **Prefab = `Bullet_Player`**, **Prewarm = 20**, **Max Size = 100**:

![PrefabPool on BulletPool with all three fields filled](/images/posts/unity-shmup/04/pool_01_bulletpool-inspector.webp)

4. Select `Player`. Changing the field type cleared the old reference, leaving **Projectile Pool = None**:

![PlayerShooting with the Projectile Pool field unwired](/images/posts/unity-shmup/04/pool_03_player-inspector-before-wire.webp)

5. Drag `BulletPool` **from the Hierarchy** into **Projectile Pool** and verify `Controls` and `Muzzle` remain wired:

![PlayerShooting after wiring Projectile Pool](/images/posts/unity-shmup/04/pool_04_player-inspector-after-wire.webp)

## Verify reuse and profile GC allocations

Press Play and expand `BulletPool` before firing:

![Twenty inactive bullets parented under BulletPool](/images/posts/unity-shmup/04/pool_05_hierarchy-in-play.webp)

You should see 20 inactive `Bullet_Player` instances plus `Inactive factory`. Hold Fire and confirm instances toggle active/inactive without new rows appearing:

![Firing continuously without the row count changing](/images/posts/unity-shmup/04/pool_06_firing.webp)

At 6 shots/sec, the pool holds 20 instances total, peaking around **11 active / 9 inactive**, with zero runtime allocations after `Awake`.

Run three quick checks:
- **Reuse cycle**: fire, release, wait >2 seconds, fire again. Recycled bullets must fly a full lifetime instead of expiring immediately.
- **On-demand growth**: temporarily set **Prewarm = 1** to confirm the pool expands cleanly under load, then restore to `20`.
- **Double-release check**: if the Console logs `already released`, find the duplicate caller instead of disabling `collectionCheck`.

To see the real impact, open **Window → Analysis → Profiler** (CPU Usage → **GC Alloc**) and compare lessons 3 and 4 under the same fire rate and duration once prewarm finishes. A calm Hierarchy confirms pooling works; the Profiler shows the actual allocation drop.

Once your bullet count stays rock-steady under continuous fire, save the scene. In lesson 5, we finally give these lasers something to shoot at.

## Source for this stage

[Download the lesson 4 scripts](/downloads/shmup/lesson-04.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #5](/lab/unity-shmup-05-enemies-collision-en).
