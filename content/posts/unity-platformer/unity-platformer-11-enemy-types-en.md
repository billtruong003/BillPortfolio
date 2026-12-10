---
title: "Platformer #11: Three Enemy Types From One ScriptableObject"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-11-enemy-types
series: "platformer"
order: 11
excerpt: "A Charger that rushes and stuns itself against walls, a Cannon firing pooled projectiles reused from the shmup series, and a diving Flyer. Three behaviors sharing one EnemyData ScriptableObject, plus six silent bugs that compiled cleanly and did the wrong thing."
coverImage: "/images/posts/unity-platformer/11/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Enemy AI", "ScriptableObject", "Object Pool", "Tutorial"]
published: true
featured: false
---

With our baseline patroller working from lesson 10, lesson 11 upgrades the roster with three completely different enemy archetypes so rooms feel varied. Best of all, all three pull their tuning numbers from a single shared `ScriptableObject` (the exact same pattern we used for `PlayerData` in lesson 7):

| Enemy type | Core behavior | How to kill |
|---|---|---|
| `Charger` | Patrols, pauses 0.5 s on spotting the player, then rushes fast; slams into a wall and gets stunned | Only stompable while `Stunned` |
| `Cannon` | Stays stationary and fires pooled cannonballs whenever the player enters sight | Direct stomp |
| `Flyer` | Bobs across the air and dives straight down when the player passes underneath | Direct stomp |

## Reading the Charger's state machine straight from its sprites

Before writing a line of code, I always inspect the art folder first. Opening `Enemies/Charger` shows the artist already drew 5 sheets, including both `Charge` and `Stun` (wobbling in place with stars circling its head):

![Five sheets for Charger: Idle 11 frames, Walk 12 frames, Charge 12 frames, Stun 8 frames with circling stars, Hit 5 frames](/images/posts/unity-platformer/11/charger-sheets.webp)

The sprite pack hands you the entire state machine without drawing a single extra pixel: `Telegraph` uses `Idle` to freeze for `0.5 s` so the player has time to jump over the `11` unit/s rush; slamming into a wall triggers `Stunned` for `1.6 s`, which doubles as the only safe window to stomp it.

![Charger state diagram: Walk probes ledges, spotting the player enters Telegraph pause, after 0.5 s enters Charge at 11 unit/s, hitting a wall enters Stunned for 1.6 s, timer expiring returns to Walk. Stompable only while Stunned](/images/posts/unity-platformer/11/charger-states.webp)

## EnemyData

Create `Assets/_Platformer/Scripts/Enemies/EnemyData.cs`:

```csharp
using UnityEngine;

namespace Platformer.Enemies
{
    [CreateAssetMenu(menuName = "Platformer/Enemy Data", fileName = "Enemy_New")]
    public sealed class EnemyData : ScriptableObject
    {
        [Header("Identity")]
        public string displayName = "Enemy";

        [Header("Collider")]
        public Vector2 colliderSize = new Vector2(1.6f, 1.7f);
        public Vector2 colliderOffset = new Vector2(0f, 0.85f);

        [Header("Movement")]
        [Min(0f)] public float moveSpeed = 3f;
        [Min(0f)] public float chargeSpeed = 9f;

        [Header("Senses")]
        [Tooltip("How far ahead the enemy notices the player.")]
        [Min(0f)] public float sightRange = 9f;
        [Tooltip("Vertical tolerance for 'the player is on my level'.")]
        [Min(0f)] public float sightHeight = 2f;

        [Header("Timing")]
        [Min(0f)] public float telegraphSeconds = 0.5f;
        [Min(0f)] public float stunSeconds = 1.6f;
        [Min(0f)] public float attackCooldown = 2f;

        [Header("Stomp")]
        [Min(0f)] public float bounceVelocity = 20f;
        [Tooltip("When true the enemy can only be stomped during its vulnerable window (stunned charger, boss recovery).")]
        public bool stompableOnlyWhenVulnerable = false;

        [Header("Sprites")]
        public Sprite[] idle;
        public Sprite[] walk;
        public Sprite[] charge;
        public Sprite[] stun;
        public Sprite[] attack;
        public Sprite[] hit;
        [Min(1f)] public float fps = 20f;
    }
}
```

All three enemies share one asset type: fill in the fields a given archetype uses and leave the rest blank. Storing collider size and offset right inside `EnemyData` and applying them to `BoxCollider2D` in `Awake` also saves us from manually typing collider numbers onto every scene instance.

Slice all sheets in `Enemies/Charger`, `Enemies/Cannon`, and `Enemies/Flyer` into `48 × 48` cells. Charger and Cannon use `Bottom Center` just like Jumper; Flyer uses `Center` with collider offset `(0, 0.38)` because its red body sits above the cell midpoint, and we deliberately leave the dangling spikes below out of its solid box. Then create three assets in `Assets/_Platformer/ScriptableObjects/Enemies`:

| Field | `Enemy_Charger` | `Enemy_Cannon` | `Enemy_Flyer` |
|---|---|---|---|
| Collider Size / Offset | `1.6 × 1.7` / `(0, 0.85)` | `1.6 × 1.7` / `(0, 0.85)` | `1.6 × 1.4` / `(0, 0.38)` |
| Move Speed | `2.5` | `0` | `3.5` |
| Charge Speed | `11` | | |
| Sight Range / Height | `9` / `3.5` | `14` / `2.5` | |
| Telegraph / Stun | `0.5` / `1.6` | | |
| Attack Cooldown | | `1.8` | |
| Stompable Only When Vulnerable | **on** | off | off |
| Sprites | Idle 11, Walk 12, Charge 12, Stun 8, Hit 5 | Idle 11, Walk 12, Attack 7, Hit 5 | Idle 6, Walk 6, Attack 8, Hit 5 |

![Inspector for Enemy_Charger: Display Name Charger, Collider Size 1.6 1.7, Offset 0 0.85, Move Speed 2.5, Charge Speed 11, Sight Range 9, Sight Height 3.5, Telegraph 0.5, Stun 1.6, Bounce Velocity 20, Stompable Only When Vulnerable checked, sprite arrays](/images/posts/unity-platformer/11/enemydata-inspector.webp)

## Charger

### OverlapBox instead of a horizontal raycast

My first version fired a horizontal raycast at eye level and checked vertical distance against `sightHeight` afterward. The catch: when the player stood on a step 2 tiles higher, the thin ray sailed straight underneath their boots and returned null, so the `sightHeight` check never even ran, turning an Inspector field into a dead knob. Switching to a `Physics2D.OverlapBox` sized `sightRange` wide by `sightHeight × 2` tall in front of the enemy catches the whole sight volume reliably.

![Scene view: yellow box 9 wide by 7 tall in front of the charger encloses the player standing on the step, while the red eye-level ray passes underneath the player's feet](/images/posts/unity-platformer/11/sight-box-vs-ray.webp)

Create `Assets/_Platformer/Scripts/Enemies/ChargerEnemy.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D), typeof(SpriteRenderer))]
    [RequireComponent(typeof(SpriteSequence))]
    public sealed class ChargerEnemy : MonoBehaviour
    {
        public enum State { Walk, Telegraph, Charge, Stunned, Dead }

        [SerializeField] private EnemyData data;
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private LayerMask playerMask;
        [SerializeField] private int startDirection = -1;
        [SerializeField, Min(0f)] private float probeAhead = 0.2f;
        [SerializeField, Min(0f)] private float probeDepth = 0.6f;
        [SerializeField, Min(0.02f)] private float wallThickness = 0.12f;
        [SerializeField, Min(0f)] private float wallMargin = 0.25f;
        [SerializeField, Min(0f)] private float turnDelay = 0.1f;

        public State Current { get; private set; } = State.Walk;
        public int Direction { get; private set; }
        public bool Vulnerable => Current == State.Stunned;
        public EnemyData Data => data;
        public System.Action<ChargerEnemy> Killed;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private float stateUntil;
        private float turnCooldown;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            body.bodyType = RigidbodyType2D.Kinematic;
            body.freezeRotation = true;
            Direction = startDirection >= 0 ? 1 : -1;
            if (data != null) { box.size = data.colliderSize; box.offset = data.colliderOffset; }
        }

        private void OnEnable() { Current = State.Walk; PlayClip(data != null ? data.walk : null, true); }

        private void FixedUpdate()
        {
            if (Current == State.Dead || data == null) return;
            turnCooldown -= Time.fixedDeltaTime;

            switch (Current)
            {
                case State.Walk: TickWalk(); break;
                case State.Telegraph: if (Time.time >= stateUntil) Enter(State.Charge); break;
                case State.Charge: TickCharge(); break;
                case State.Stunned: if (Time.time >= stateUntil) Enter(State.Walk); break;
            }
            sr.flipX = Direction > 0;
        }

        private void TickWalk()
        {
            if (turnCooldown <= 0f && (!GroundAhead() || WallAhead())) { Direction = -Direction; turnCooldown = turnDelay; }
            Move(data.moveSpeed);
            if (SeesPlayerAhead()) Enter(State.Telegraph);
        }

        private void TickCharge()
        {
            // Only a wall stuns it. A Kinematic body has no gravity, so a charge that ran
            // past a ledge would carry on through thin air; at a ledge the charge just ends.
            if (WallAhead()) { Enter(State.Stunned); return; }
            if (!GroundAhead()) { Direction = -Direction; turnCooldown = turnDelay; Enter(State.Walk); return; }
            Move(data.chargeSpeed);
        }

        private void Move(float speed) =>
            body.MovePosition(body.position + new Vector2(Direction * speed * Time.fixedDeltaTime, 0f));

        private void Enter(State s)
        {
            Current = s;
            switch (s)
            {
                case State.Telegraph:
                    stateUntil = Time.time + data.telegraphSeconds;
                    PlayClip(data.idle, true);
                    break;
                case State.Charge:
                    PlayClip(data.charge, true);
                    break;
                case State.Stunned:
                    stateUntil = Time.time + data.stunSeconds;
                    PlayClip(data.stun, true);
                    break;
                case State.Walk:
                    PlayClip(data.walk, true);
                    break;
            }
        }

        private void PlayClip(Sprite[] frames, bool loop)
        {
            if (seq == null || frames == null || frames.Length == 0) return;
            seq.Play(frames, data.fps, loop);
        }

        private bool SeesPlayerAhead()
        {
            var b = box.bounds;
            var centre = new Vector2(b.center.x + Direction * data.sightRange * 0.5f, b.center.y);
            var size = new Vector2(data.sightRange, data.sightHeight * 2f);
            var hit = Physics2D.OverlapBox(centre, size, 0f, playerMask);
            if (hit == null) return false;
            // Only what is actually in front counts.
            return Mathf.Sign(hit.bounds.center.x - b.center.x) == Direction;
        }

        private bool GroundAhead()
        {
            var b = box.bounds;
            var edgeX = Direction > 0 ? b.max.x : b.min.x;
            var origin = new Vector2(edgeX + Direction * probeAhead, b.min.y + 0.05f);
            return Physics2D.Raycast(origin, Vector2.down, probeDepth, groundMask).collider != null;
        }

        private bool WallAhead() => Probe.WallAhead(box, Direction, groundMask, wallThickness, wallMargin);

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (Current == State.Dead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            var stomped = StompCheck.IsStomp(other, box, motor.Velocity);
            var allowed = !data.stompableOnlyWhenVulnerable || Vulnerable;

            if (stomped && allowed)
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, data.bounceVelocity);
                Die();
            }
            else
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(data.displayName);
            }
        }

        public void Die()
        {
            if (Current == State.Dead) return;
            Current = State.Dead;
            box.enabled = false;
            Killed?.Invoke(this);
            PlayClip(data.hit, false);
            Invoke(nameof(HideNow), 0.35f);
        }

        private void HideNow() => gameObject.SetActive(false);

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null || data == null) return;
            var b = bc.bounds;
            var dir = Application.isPlaying ? Direction : (startDirection >= 0 ? 1 : -1);
            Gizmos.color = Vulnerable ? Color.green : Color.red;
            Gizmos.DrawWireCube(b.center, b.size);
            Gizmos.color = Color.yellow;
            var eye = new Vector3(dir > 0 ? b.max.x : b.min.x, b.center.y, 0f);
            Gizmos.DrawLine(eye, eye + Vector3.right * dir * data.sightRange);
        }
    }
}
```

`Enter` is the single funnel that switches states and swaps sprite clips together. Inside `Touch`, when `stompableOnlyWhenVulnerable` is enabled and `Vulnerable` is false, stomping from above still kills the player; lesson 12's boss reuses this exact flag.

Build `Enemy_Charger` under `Enemies` at `(40, 2, 0)` (patrolling between the step at `x = 34` and the left pillar at `x = 48`): layer `Enemy`, `Sprite Renderer` (`Idle_0`, Sorting `Enemies`), `Sprite Sequence` (Play On Enable unchecked), `Rigidbody 2D` Kinematic with Freeze Rotation Z, `Box Collider 2D` (leave at default; in Edit mode it spans the `3 × 3` cell and snaps down to `EnemyData` dimensions when Play starts), and `Charger Enemy` wired to `Enemy_Charger`, Ground Mask `Ground`, Player Mask `Player`, Start Direction `-1`.

## Cannon and object pooling

The cannon fires every `1.8` seconds and each cannonball lives up to `4` seconds. Rather than churning GC garbage with `Instantiate`/`Destroy`, we reuse `PrefabPool` and `PooledObject` straight from `Assets/_Common/Scripts/Pooling/` built in [Shmup #4: Object Pooling for Projectiles](/lab/unity-shmup-04-object-pool-en/):

```csharp
using UnityEngine;
using UnityEngine.Pool;

namespace BillLab.Common.Pooling
{
    public sealed class PrefabPool : MonoBehaviour
    {
        [SerializeField] private GameObject prefab;
        [SerializeField] private int prewarm = 20;
        [SerializeField] private int maxSize = 100;

        private ObjectPool<GameObject> pool;

        public int CountActive => pool.CountActive;
        public int CountInactive => pool.CountInactive;

        private void Awake()
        {
            pool = new ObjectPool<GameObject>(
                createFunc: Create,
                actionOnGet: go => go.SetActive(true),
                actionOnRelease: go => go.SetActive(false),
                actionOnDestroy: Destroy,
                collectionCheck: true,
                defaultCapacity: prewarm,
                maxSize: maxSize);

            var warm = new GameObject[prewarm];
            for (var i = 0; i < prewarm; i++) warm[i] = pool.Get();
            for (var i = 0; i < prewarm; i++) pool.Release(warm[i]);
        }

        public GameObject Get(Vector3 position, Quaternion rotation)
        {
            var go = pool.Get();
            go.transform.SetPositionAndRotation(position, rotation);
            return go;
        }

        public void Release(GameObject go) => pool.Release(go);

        private GameObject Create()
        {
            var go = Instantiate(prefab, transform);
            go.name = prefab.name;
            var pooled = go.GetComponent<PooledObject>();
            if (pooled == null) pooled = go.AddComponent<PooledObject>();
            pooled.Pool = this;
            return go;
        }
    }
}
```

```csharp
using UnityEngine;

namespace BillLab.Common.Pooling
{
    [DisallowMultipleComponent]
    public sealed class PooledObject : MonoBehaviour
    {
        public PrefabPool Pool { get; internal set; }

        public void Release()
        {
            if (Pool != null) Pool.Release(gameObject);
            else Destroy(gameObject);
        }
    }
}
```

`PrefabPool` wraps Unity's `ObjectPool<T>` and prewarms `prewarm` instances in `Awake` so the very first shot never hitches; `PooledObject` lets each cannonball return itself to the pool without holding a direct reference to it.

### The projectile (`Cannonball`)

Create `Assets/_Platformer/Scripts/Enemies/Cannonball.cs`:

```csharp
using UnityEngine;
using BillLab.Common.Pooling;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(Collider2D), typeof(PooledObject))]
    public sealed class Cannonball : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float speed = 8f;
        [SerializeField, Min(0f)] private float lifetime = 4f;
        [SerializeField] private LayerMask blockMask;     // ground: the ball dies on impact

        private Rigidbody2D body;
        private PooledObject pooled;
        private float despawnTime;
        private Vector2 direction = Vector2.right;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            pooled = GetComponent<PooledObject>();
            body.bodyType = RigidbodyType2D.Kinematic;
            GetComponent<Collider2D>().isTrigger = true;
        }

        private void OnEnable() => despawnTime = Time.time + lifetime;

        public void Fire(Vector2 dir, float newSpeed = -1f)
        {
            direction = dir.normalized;
            if (newSpeed > 0f) speed = newSpeed;
            despawnTime = Time.time + lifetime;
        }

        private void FixedUpdate()
        {
            body.MovePosition(body.position + direction * (speed * Time.fixedDeltaTime));
            if (Time.time >= despawnTime) pooled.Release();
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if ((blockMask.value & (1 << other.gameObject.layer)) != 0) { pooled.Release(); return; }
            var life = other.GetComponentInParent<Player.PlayerLife>();
            if (life != null) { life.Kill("cannonball"); pooled.Release(); }
        }
    }
}
```

Recycled pooled objects keep stale state from their previous run, so always reset `despawnTime` inside both `OnEnable` and `Fire`. Now build the prefab `Assets/_Platformer/Prefabs/Cannonball.prefab`: layer `EnemyProjectile` (add a new User Layer and make sure `EnemyProjectile × Player` and `EnemyProjectile × Ground` are checked in the Layer Collision Matrix so shots do not phase through you), `Sprite Renderer` (`Cannonball1` 10 × 10 pivot `Center`, Sorting `Projectiles`), `Rigidbody 2D` Kinematic, `Circle Collider 2D` Radius `0.3` Trigger, `Pooled Object`, and `Cannonball` with Block Mask `Ground`.

### The turret (`CannonEnemy`)

Create `Assets/_Platformer/Scripts/Enemies/CannonEnemy.cs`:

```csharp
using UnityEngine;
using BillLab.Common.Pooling;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(BoxCollider2D), typeof(SpriteRenderer), typeof(SpriteSequence))]
    public sealed class CannonEnemy : MonoBehaviour
    {
        [SerializeField] private EnemyData data;
        [SerializeField] private LayerMask playerMask;
        [SerializeField] private PrefabPool ballPool;
        [SerializeField] private Transform muzzle;
        [SerializeField] private int startDirection = -1;
        [SerializeField, Min(0f)] private float ballSpeed = 9f;

        public bool IsDead { get; private set; }
        public int Direction { get; private set; }
        public int ShotsFired { get; private set; }
        public System.Action<CannonEnemy> Killed;

        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private float nextShotTime;

        private void Awake()
        {
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            Direction = startDirection >= 0 ? 1 : -1;
            if (data != null) { box.size = data.colliderSize; box.offset = data.colliderOffset; }
        }

        private void OnEnable()
        {
            IsDead = false;
            if (data != null) seq.Play(data.idle, data.fps, true);
        }

        private void Update()
        {
            if (IsDead || data == null) return;
            sr.flipX = Direction > 0;
            if (Time.time < nextShotTime || !SeesPlayer()) return;
            Shoot();
        }

        private bool SeesPlayer()
        {
            var b = box.bounds;
            var centre = new Vector2(b.center.x + Direction * data.sightRange * 0.5f, b.center.y);
            var size = new Vector2(data.sightRange, data.sightHeight * 2f);
            var hit = Physics2D.OverlapBox(centre, size, 0f, playerMask);
            if (hit == null) return false;
            return Mathf.Sign(hit.bounds.center.x - b.center.x) == Direction;
        }

        private void Shoot()
        {
            nextShotTime = Time.time + data.attackCooldown;
            ShotsFired++;
            if (data.attack != null && data.attack.Length > 0)
            {
                seq.Play(data.attack, data.fps, false);
                seq.Completed = null;
                seq.Completed += () => { if (!IsDead) seq.Play(data.idle, data.fps, true); };
            }
            if (ballPool == null) return;

            var from = muzzle != null ? (Vector2)muzzle.position : (Vector2)box.bounds.center;
            var go = ballPool.Get(from, Quaternion.identity);
            var ball = go.GetComponent<Cannonball>();
            if (ball != null) ball.Fire(new Vector2(Direction, 0f), ballSpeed);
        }

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (IsDead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;
            if (StompCheck.IsStomp(other, box, motor.Velocity))
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, data.bounceVelocity);
                Die();
            }
            else
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(data.displayName);
            }
        }

        public void Die()
        {
            if (IsDead) return;
            IsDead = true;
            box.enabled = false;
            Killed?.Invoke(this);
            if (data.hit != null && data.hit.Length > 0) seq.Play(data.hit, data.fps, false);
            Invoke(nameof(HideNow), 0.35f);
        }

        private void HideNow() => gameObject.SetActive(false);
    }
}
```

The cannon never moves, so it does not need a `Rigidbody2D`. In the scene, create `CannonballPool` at the root (`PrefabPool`: Prefab `Cannonball`, Prewarm `8`, Max Size `40`), create `Enemy_Cannon` at `(55, 23, 0)` atop the right pillar (layer `Enemy`, Sorting `Enemies`, `Sprite Sequence` with Play On Enable unchecked, `BoxCollider2D`), add a child `Muzzle` at `(-1.0, 1.0, 0)` (measured directly on the `Idle` sheet: barrel opening sits 16 px left of center and 16 px above the bottom), and wire `Enemy_Cannon`, Player Mask `Player`, `CannonballPool`, and `Muzzle`. Because the sight box extends `2.5` units vertically in each direction, the cannon holds fire until the player climbs up to pillar height.

## Flyer

Create `Assets/_Platformer/Scripts/Enemies/FlyerEnemy.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D), typeof(SpriteRenderer))]
    [RequireComponent(typeof(SpriteSequence))]
    public sealed class FlyerEnemy : MonoBehaviour
    {
        public enum State { Patrol, Dive, Return, Dead }

        [SerializeField] private EnemyData data;
        [SerializeField] private LayerMask playerMask;
        [SerializeField, Min(0f)] private float patrolHalfWidth = 4f;
        [SerializeField, Min(0f)] private float bobAmplitude = 0.4f;
        [SerializeField, Min(0f)] private float bobSpeed = 2f;
        [SerializeField, Min(0f)] private float diveRange = 7f;
        [SerializeField, Min(0f)] private float diveSpeed = 12f;
        [SerializeField, Min(0f)] private float returnSpeed = 5f;

        public State Current { get; private set; } = State.Patrol;
        public System.Action<FlyerEnemy> Killed;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private Vector2 home;
        private int dir = 1;
        private float diveTargetY;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            body.bodyType = RigidbodyType2D.Kinematic;
            body.freezeRotation = true;
            home = body.position;
            if (data != null) { box.size = data.colliderSize; box.offset = data.colliderOffset; }
        }

        private void OnEnable()
        {
            Current = State.Patrol;
            if (data != null && data.walk != null && data.walk.Length > 0) seq.Play(data.walk, data.fps, true);
        }

        private void FixedUpdate()
        {
            if (Current == State.Dead || data == null) return;
            var pos = body.position;

            switch (Current)
            {
                case State.Patrol:
                    if (pos.x > home.x + patrolHalfWidth) dir = -1;
                    if (pos.x < home.x - patrolHalfWidth) dir = 1;
                    pos.x += dir * data.moveSpeed * Time.fixedDeltaTime;
                    pos.y = home.y + Mathf.Sin(Time.time * bobSpeed) * bobAmplitude;
                    if (PlayerBelow(out var hitY)) { diveTargetY = hitY; Enter(State.Dive); }
                    break;

                case State.Dive:
                    pos.y -= diveSpeed * Time.fixedDeltaTime;
                    if (pos.y <= diveTargetY) Enter(State.Return);
                    break;

                case State.Return:
                    pos.y = Mathf.MoveTowards(pos.y, home.y, returnSpeed * Time.fixedDeltaTime);
                    if (Mathf.Abs(pos.y - home.y) < 0.05f) Enter(State.Patrol);
                    break;
            }

            body.MovePosition(pos);
            sr.flipX = dir > 0;
        }

        private void Enter(State s)
        {
            Current = s;
            if (data == null) return;
            if (s == State.Dive && data.attack != null && data.attack.Length > 0) seq.Play(data.attack, data.fps, true);
            else if (data.walk != null && data.walk.Length > 0) seq.Play(data.walk, data.fps, true);
        }

        private bool PlayerBelow(out float y)
        {
            y = 0f;
            var b = box.bounds;
            var hit = Physics2D.Raycast(new Vector2(b.center.x, b.min.y - 0.05f), Vector2.down, diveRange, playerMask);
            if (hit.collider == null) return false;
            // Stop where the collider's bottom meets the top of the player's head. The
            // offset matters: with the pivot at the sprite centre the collider sits higher
            // than the transform, and ignoring it leaves the dive hovering above the head.
            y = hit.collider.bounds.max.y - box.offset.y + box.size.y * 0.5f;
            return true;
        }

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (Current == State.Dead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;
            if (StompCheck.IsStomp(other, box, motor.Velocity))
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, data.bounceVelocity);
                Die();
            }
            else
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(data.displayName);
            }
        }

        public void Die()
        {
            if (Current == State.Dead) return;
            Current = State.Dead;
            box.enabled = false;
            Killed?.Invoke(this);
            if (data.hit != null && data.hit.Length > 0) seq.Play(data.hit, data.fps, false);
            Invoke(nameof(HideNow), 0.35f);
        }

        private void HideNow() => gameObject.SetActive(false);

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.cyan;
            var h = Application.isPlaying ? home : (Vector2)transform.position;
            Gizmos.DrawLine(new Vector3(h.x - patrolHalfWidth, h.y, 0f), new Vector3(h.x + patrolHalfWidth, h.y, 0f));
            Gizmos.color = Color.yellow;
            Gizmos.DrawLine(transform.position, transform.position + Vector3.down * diveRange);
        }
    }
}
```

The Flyer ignores terrain, bobs gently around `home` within `patrolHalfWidth`, and casts a downward ray of length `diveRange` to spot the player underneath. When it gets a hit, it dives at `12` unit/s right down to head level and climbs back to `home.y` at `5` unit/s. Place `Enemy_Flyer` at `(12, 13, 0)` above platform 1: layer `Enemy`, `Idle_0` on `Enemies`, `Sprite Sequence` with Play On Enable unchecked, `Rigidbody 2D` Kinematic Freeze Rotation Z, `Box Collider 2D`, and `Flyer Enemy` wired to `Enemy_Flyer`, Player Mask `Player`, Patrol Half Width `4`.

![Two frames: Flyer hovering above while the player stands on platform 1 underneath; Flyer diving down until its spikes touch the player's head](/images/posts/unity-platformer/11/flyer-dive.webp)

## Six silent bugs that compiled cleanly

This is the real gold of the lesson: every single one of these six bugs compiled with zero warnings and zero red Console errors. The first three bit me while assembling the scene, and the last three only showed up when I actually measured live interactions against the player:

| # | Symptom | Cause & fix |
|---|---|---|
| 1 | Charger patrolled fine but never charged | The project had two layers both named `Player`: layer 6 from the shmup series and layer 12 added later. The player sat on layer 12, while `LayerMask.NameToLayer("Player")` always returns the first match (6). Always audit the full layer list before creating a new name. |
| 2 | Tweaking `sightHeight` in the Inspector did nothing | The eye-level raycast passed right under the feet of a player standing on a raised step, so the `sightHeight` check never ran. Switched to `OverlapBox`. |
| 3 | Disabling `PlayerLife` still killed the player on projectile hits | `enabled = false` only pauses `Update`/`FixedUpdate`; external scripts can still call a public `Kill()` found via `GetComponentInParent`. That is why lesson 8's `Kill()` checks `!enabled` and exposes a dedicated `Invulnerable` property. |
| 4 | Charger rushed off platform 1 and kept charging through mid-air to `x = 39` | Kinematic bodies have no gravity, so it could not drop off the edge. Added `!GroundAhead()` inside `TickCharge()` to abort the charge at ledges (stopping cleanly at `x = 16.13`); only a wall stuns it. |
| 5 | Cannon fired 3 shots in 5 s and zero cannonballs appeared | The old `Muzzle` at `(-1.1, -0.1)` sank down to floor level after switching the pivot to Bottom Center, spawning every cannonball inside the `Ground` pillar so it released back to the pool on the very first physics step. Moving it to `(-1.0, 1.0)` killed a player on the left pillar after `0.46 s`. |
| 6 | Flyer dove 4 times and stopped hovering `0.37..0.46` units above the player's head | Forgot to subtract `box.offset.y` (`0.38`) when computing `diveTargetY`, assuming collider center equaled `transform.position`. Subtracting `box.offset.y` landed the kill on the very first dive after `0.34 s`. |

![Left: old Muzzle position, zero cannonballs leave the barrel. Right: corrected Muzzle position, cannonball flying cleanly from the barrel toward the player](/images/posts/unity-platformer/11/cannon-muzzle.webp)

## Verification

Placing the player on the raised step at `x = 33` and logging Charger state transitions:

| Time | State | Charger X |
|---|---|---|
| `0.00 s` | `Telegraph` (spotted immediately on start) | `40.00` |
| `0.52 s` | `Charge` | `39.95` |
| `1.00 s` | `Stunned`, slammed into step face at `x = 34` | `34.89` |

The `0.52 s` pause matches `0.5 s` (within one physics step), and stopping at `34.89` matches the expected `34.94` (`34 + 0.8 + 0.12 + 0.02`, with each charge step covering `0.22` units).

![Four frames: charger spots the player on the step and freezes, rushes forward, slams into the step stunned with stars overhead, player jumps down to stomp it](/images/posts/unity-platformer/11/charger-sequence.webp)

- Stomping the Charger during `Stunned`: kills it and bounces the player at velocity `20`; dropping on its head during `Telegraph` or `Walk` kills the player after `0.22 s`.
- Standing invulnerable atop the left pillar for 31 s in front of `Enemy_Cannon`: fires 18 shots spaced at exactly `1.80 s`, while `CannonballPool` stays at 8 child objects the entire time.
- Standing on platform 1 beneath `Enemy_Flyer`: dive kills the player after `0.34 s`; running forward the moment it starts diving dodges cleanly.

That wraps up lesson 11. Now that we have `EnemyData`, `stompableOnlyWhenVulnerable`, and `Probe` ready to go, lesson 12 combines everything to build the Brute boss, along with a hilarious bug where the player died right after landing their very first stomp.
