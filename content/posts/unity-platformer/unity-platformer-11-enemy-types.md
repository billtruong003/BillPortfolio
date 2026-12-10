---
title: "Platformer #11: Ba kiểu địch từ một ScriptableObject"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-11-enemy-types
series: "platformer"
order: 11
excerpt: "Charger lao tới rồi choáng khi đâm tường, khẩu pháo bắn đạn từ object pool của series shmup, Flyer bay bổ nhào. Ba hành vi đọc chung EnemyData ScriptableObject, và sáu lỗi code vẫn chạy im lặng mà không làm đúng việc."
coverImage: "/images/posts/unity-platformer/11/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Enemy AI", "ScriptableObject", "Object Pool", "Tutorial"]
published: true
featured: false
---

Có con địch đi tuần cơ bản ở bài 10 rồi, bài 11 này mình lên đời thêm hẳn ba kiểu địch mới cho màn chơi đỡ đơn điệu nhé các bạn. Điểm gọn gàng là cả ba sẽ đọc chung thông số từ một `ScriptableObject` (y hệt cách tổ chức `PlayerData` hồi bài 7):

| Kiểu địch | Hành vi chính | Cách giết |
|---|---|---|
| `Charger` | Đi tuần, thấy nhân vật thì khựng 0.5s rồi lao nhanh; đâm tường thì choáng | Chỉ giẫm được khi đang `Stunned` |
| `Cannon` | Đứng yên, bắn đạn từ object pool khi nhân vật vào tầm nhìn | Giẫm trực tiếp |
| `Flyer` | Bay nhấp nhô trên cao, bổ nhào xuống khi nhân vật đi bên dưới | Giẫm trực tiếp |

## Đọc sprite ra máy trạng thái Charger

Trước khi đụng vào code, mình hay có thói quen soi thư mục sprite trước. Mở `Enemies/Charger` ra thấy họa sĩ vẽ sẵn 5 sheet, có đủ cả `Charge` lẫn `Stun` (đứng lảo đảo, sao quay quanh đầu):

![Năm sheet của Charger: Idle 11 frame, Walk 12 frame, Charge 12 frame, Stun 8 frame với sao bay quanh đầu, Hit 5 frame](/images/posts/unity-platformer/11/charger-sheets.webp)

Nhìn bộ sprite là suy thẳng ra máy trạng thái luôn mà không cần vẽ thêm asset nào: `Telegraph` dùng `Idle` đứng khựng `0.5s` để người chơi kịp nhảy tránh cú lao `11` unit/giây; húc tường thì chuyển sang `Stunned` `1.6s`, cũng là cửa sổ duy nhất để anh em nhảy lên giẫm.

![Sơ đồ trạng thái Charger: Walk dò mép, thấy người thì sang Telegraph đứng khựng, hết 0.5 giây sang Charge 11 unit/giây, đâm tường sang Stunned 1.6 giây, hết giờ về Walk. Chỉ ở Stunned mới giẫm được](/images/posts/unity-platformer/11/charger-states.webp)

## EnemyData

Tạo `Assets/_Platformer/Scripts/Enemies/EnemyData.cs`:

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

Cả ba kiểu địch dùng chung một asset type, loại nào cần trường nào thì điền, còn lại cứ để trống cho khỏe. Kích thước và offset collider mình nhét luôn vào `EnemyData` rồi gán cho `BoxCollider2D` trong `Awake`, khỏi phải ngồi chỉnh tay từng con trong scene.

Anh em cắt toàn bộ sheet trong `Enemies/Charger`, `Enemies/Cannon` và `Enemies/Flyer` thành ô `48 × 48`. Charger và Cannon dùng pivot `Bottom Center` giống Jumper; riêng Flyer dùng pivot `Center` và collider offset `(0, 0.38)` vì phần thân đỏ nằm cao hơn tâm ô, còn hàng gai treo bên dưới mình không tính vào hitbox. Xong rồi tạo ba asset trong `Assets/_Platformer/ScriptableObjects/Enemies`:

| Trường | `Enemy_Charger` | `Enemy_Cannon` | `Enemy_Flyer` |
|---|---|---|---|
| Collider Size / Offset | `1.6 × 1.7` / `(0, 0.85)` | `1.6 × 1.7` / `(0, 0.85)` | `1.6 × 1.4` / `(0, 0.38)` |
| Move Speed | `2.5` | `0` | `3.5` |
| Charge Speed | `11` | | |
| Sight Range / Height | `9` / `3.5` | `14` / `2.5` | |
| Telegraph / Stun | `0.5` / `1.6` | | |
| Attack Cooldown | | `1.8` | |
| Stompable Only When Vulnerable | **bật** | tắt | tắt |
| Sprites | Idle 11, Walk 12, Charge 12, Stun 8, Hit 5 | Idle 11, Walk 12, Attack 7, Hit 5 | Idle 6, Walk 6, Attack 8, Hit 5 |

![Inspector của Enemy_Charger: Display Name Charger, Collider Size 1.6 1.7, Offset 0 0.85, Move Speed 2.5, Charge Speed 11, Sight Range 9, Sight Height 3.5, Telegraph 0.5, Stun 1.6, Bounce Velocity 20, Stompable Only When Vulnerable bật, các mảng sprite](/images/posts/unity-platformer/11/enemydata-inspector.webp)

## Charger

### OverlapBox thay vì tia raycast ngang

Bản đầu mình bắn một tia raycast ngang ở tầm mắt charger rồi mới kiểm tra độ lệch Y với `sightHeight`. Ai ngờ khi nhân vật đứng trên bậc thang cao 2 ô, tia trượt thẳng dưới chân và trả về null, thế là đoạn kiểm tra `sightHeight` phía sau không bao giờ chạy, biến tham số trong Inspector thành số chết. Đổi sang `Physics2D.OverlapBox` rộng `sightRange`, cao `sightHeight × 2` đặt phía trước con địch là bắt trọn vùng nhìn ngay nhé.

![Scene view: hộp vàng rộng 9 cao 7 phía trước charger bao trọn người chơi đứng trên bậc, còn tia đỏ ở tầm mắt charger đi ngang qua bên dưới chân người chơi](/images/posts/unity-platformer/11/sight-box-vs-ray.webp)

Tạo `Assets/_Platformer/Scripts/Enemies/ChargerEnemy.cs`:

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

`Enter` là điểm duy nhất đổi trạng thái và đổi luôn dãy sprite. Trong `Touch`, khi `stompableOnlyWhenVulnerable` bật mà `Vulnerable` sai, giẫm từ trên xuống vẫn xử chết người chơi; boss ở bài 12 dùng lại đúng cờ này.

Dựng `Enemy_Charger` trong `Enemies` tại `(40, 2, 0)` (đi tuần giữa bậc thang `x = 34` và cột trái `x = 48`): layer `Enemy`, `Sprite Renderer` (`Idle_0`, Sorting `Enemies`), `Sprite Sequence` (bỏ tick Play On Enable), `Rigidbody 2D` Kinematic Freeze Rotation Z, `Box Collider 2D` (để mặc định, trong Edit mode khung sẽ to bằng ô `3 × 3` và chỉ co lại theo `EnemyData` lúc Play), và `Charger Enemy` gắn `Enemy_Charger`, Ground Mask `Ground`, Player Mask `Player`, Start Direction `-1`.

## Cannon và object pool

Khẩu pháo bắn mỗi `1.8` giây, mỗi viên đạn sống tối đa `4` giây. Để tránh xả rác GC bằng `Instantiate`/`Destroy`, mình lôi nguyên bộ `PrefabPool` và `PooledObject` trong `Assets/_Common/Scripts/Pooling/` từ [Shmup #4: Object Pool](/lab/unity-shmup-04-object-pool/) sang xài lại cho nhàn:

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

`PrefabPool` bọc `ObjectPool<T>` của Unity và tạo sẵn `prewarm` bản sao lúc `Awake` để phát bắn đầu tiên không bị giật; `PooledObject` cho phép viên đạn tự trả mình về pool mà không cần giữ tham chiếu tới pool.

### Viên đạn (`Cannonball`)

Tạo `Assets/_Platformer/Scripts/Enemies/Cannonball.cs`:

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

Object tái sử dụng từ pool sẽ giữ nguyên trạng thái lần sống trước, nên anh em nhớ đặt lại `despawnTime` trong `OnEnable` và `Fire` nhé. Giờ mình tạo prefab `Assets/_Platformer/Prefabs/Cannonball.prefab`: layer `EnemyProjectile` (thêm User Layer mới, nhớ tick `EnemyProjectile × Player` và `EnemyProjectile × Ground` trong Layer Collision Matrix kẻo đạn bay xuyên người), `Sprite Renderer` (`Cannonball1` 10 × 10 pivot `Center`, Sorting `Projectiles`), `Rigidbody 2D` Kinematic, `Circle Collider 2D` Radius `0.3` Trigger, `Pooled Object`, và `Cannonball` với Block Mask `Ground`.

### Khẩu pháo (`CannonEnemy`)

Tạo `Assets/_Platformer/Scripts/Enemies/CannonEnemy.cs`:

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

Pháo đứng yên nên không cần `Rigidbody2D`. Trong scene, tạo `CannonballPool` ở gốc scene (`PrefabPool`: Prefab `Cannonball`, Prewarm `8`, Max Size `40`), tạo `Enemy_Cannon` tại `(55, 23, 0)` trên đỉnh cột phải (layer `Enemy`, Sorting `Enemies`, `Sprite Sequence` tắt Play On Enable, `BoxCollider2D`), tạo con `Muzzle` tại `(-1.0, 1.0, 0)` (đếm trên sheet `Idle`: miệng nòng cách tâm ô 16 px về trái và cao hơn đáy 16 px), rồi gắn `Enemy_Cannon`, Player Mask `Player`, `CannonballPool` và `Muzzle`. Hộp nhìn cao `2.5` unit mỗi phía nên pháo chỉ bắn khi nhân vật leo lên tới độ cao đỉnh cột.

## Flyer

Tạo `Assets/_Platformer/Scripts/Enemies/FlyerEnemy.cs`:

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

Flyer bỏ qua địa hình, bay nhấp nhô quanh `home` trong phạm vi `patrolHalfWidth`, dùng một raycast dài `diveRange` chiếu thẳng xuống để dò nhân vật; thấy thì lao xuống `12` unit/giây tới đúng đỉnh đầu rồi bay ngược về `home.y` với `5` unit/giây. Dựng `Enemy_Flyer` tại `(12, 13, 0)` phía trên bệ 1: layer `Enemy`, `Idle_0` trên `Enemies`, `Sprite Sequence` tắt Play On Enable, `Rigidbody 2D` Kinematic Freeze Rotation Z, `Box Collider 2D`, `Flyer Enemy` gắn `Enemy_Flyer`, Player Mask `Player`, Patrol Half Width `4`.

![Hai khung: Flyer bay phía trên, người chơi đứng trên bệ 1 bên dưới; Flyer đã bổ nhào xuống, hàng gai chạm đầu người chơi](/images/posts/unity-platformer/11/flyer-dive.webp)

## Sáu lỗi code chạy im lặng

Phần này mới đáng tiền nè anh em: cả sáu con bug dưới đây đều biên dịch sạch bong, Console không một dòng đỏ; ba lỗi đầu mình dính ngay lúc dựng, còn ba lỗi sau chỉ chịu lòi mặt khi đo lại hành vi thực tế với nhân vật:

| # | Triệu chứng | Nguyên nhân & cách sửa |
|---|---|---|
| 1 | Charger đi tuần bình thường nhưng không bao giờ lao | Project có hai layer cùng tên `Player`: layer 6 từ series shmup và layer 12 mới thêm. Nhân vật ở layer 12 nhưng `LayerMask.NameToLayer("Player")` luôn trả về layer đầu tiên (6). Luôn soát hết danh sách layer trước khi thêm tên mới. |
| 2 | Sửa `sightHeight` trong Inspector không đổi gì | Raycast ngang tầm mắt trượt dưới chân nhân vật đứng trên bậc, làm đoạn so `sightHeight` không bao giờ chạy. Đổi sang `OverlapBox`. |
| 3 | Tắt component `PlayerLife` vẫn chết khi trúng đạn | `enabled = false` chỉ ngừng `Update`/`FixedUpdate`, không chặn code ngoài gọi hàm public `Kill()` qua `GetComponentInParent`. Do đó `Kill()` bài 8 phải kiểm tra `!enabled` và tách property `Invulnerable`. |
| 4 | Charger lao qua mép bệ 1 rồi bay ngang trên không tới `x = 39` | Kinematic không có trọng lực nên không thể tự rơi xuống vực. Thêm `!GroundAhead()` trong `TickCharge()` để ngắt cú lao tại mép (dừng gọn tại `x = 16.13`); chỉ đâm tường mới choáng. |
| 5 | Pháo bắn 3 phát trong 5s mà không có viên đạn nào bay ra | `Muzzle` cũ đặt ở `(-1.1, -0.1)` bị tụt xuống ngang chân pháo sau khi đổi pivot về đáy ô, nên đạn sinh ngay trong cột `Ground` và tự trả về pool ở bước vật lý đầu tiên. Đặt lại `(-1.0, 1.0)` thì giết nhân vật đứng trên cột trái sau `0.46s`. |
| 6 | Flyer bổ nhào 4 lần đều dừng lơ lửng cách đầu `0.37..0.46` unit | Quên trừ `box.offset.y` (`0.38`) khi tính `diveTargetY`, coi tâm collider trùng `transform.position`. Trừ thêm `box.offset.y` thì giết ngay lần bổ nhào đầu sau `0.34s`. |

![Bên trái: Muzzle cũ, không có viên đạn nào bay ra. Bên phải: Muzzle mới, viên đạn đang bay từ miệng nòng về phía người chơi](/images/posts/unity-platformer/11/cannon-muzzle.webp)

## Kiểm tra

Đặt nhân vật trên bậc cao tại `x = 33` và ghi log trạng thái Charger:

| Thời điểm | Trạng thái | Vị trí charger |
|---|---|---|
| `0.00 s` | `Telegraph` (thấy ngay lúc bắt đầu) | `40.00` |
| `0.52 s` | `Charge` | `39.95` |
| `1.00 s` | `Stunned`, đâm mặt bậc `x = 34` | `34.89` |

Khựng `0.52s` khớp `0.5s` (lệch một bước vật lý); dừng tại `34.89` khớp kỳ vọng `34.94` (`34 + 0.8 + 0.12 + 0.02`, mỗi bước lao đi `0.22` unit).

![Bốn khung: charger thấy người trên bậc và đứng khựng, lao tới, đâm vào bậc và choáng với sao quanh đầu, người chơi nhảy lên giẫm](/images/posts/unity-platformer/11/charger-sequence.webp)

- Giẫm Charger lúc `Stunned`: chết và nhân vật nảy vận tốc `20`; thả xuống đầu lúc `Telegraph` hoặc `Walk`: nhân vật chết sau `0.22s`.
- Đứng bất tử trên đỉnh cột trái 31s trước `Enemy_Cannon`: bắn 18 phát cách nhau đúng `1.80s`, `CannonballPool` giữ nguyên 8 object con suốt phiên chạy.
- Đứng trên bệ 1 dưới `Enemy_Flyer`: bổ nhào giết nhân vật sau `0.34s`; chạy tiếp ngay lúc nó bắt đầu lao xuống sẽ né được.

Chốt bài 11 ở đây nhé anh em. Có đủ bộ công cụ (`EnemyData`, `stompableOnlyWhenVulnerable`, `Probe`) trong tay rồi, sang bài 12 mình sẽ ghép hết lại để dựng boss Brute, kèm luôn một pha bug dở khóc dở cười: nhân vật chết oan ngay sau cú giẫm trúng đầu tiên.
