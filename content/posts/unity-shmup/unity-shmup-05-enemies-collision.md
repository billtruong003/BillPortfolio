---
title: "Shmup #5: Va chạm 2D, sát thương và vòng đời kẻ địch"
date: "2026-09-18"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-05-enemies-collision
series: "shmup"
order: 5
excerpt: "Thiết lập Layer Collision Matrix, viết Health, DamageOnContact và EnemyMover để hoàn thiện tương tác đạn, địch và tàu."
coverImage: "/images/posts/unity-shmup/05/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

Chào các bạn, sang bài này game mới thực sự có cảm giác bắn nhau: tụi mình đưa kẻ địch vào và dựng hệ thống va chạm, sát thương nhé.

## Chốt luật va chạm trước khi cấu hình

Chốt nhanh ba luật cố định trước khi đụng vào Unity:

- **Đạn ta → địch**: trừ 1 HP, đạn biến mất.
- **Địch → tàu**: trừ 1 HP lúc vừa chạm, địch vẫn bay tiếp.
- **Đạn ta → tàu / địch → địch**: bỏ qua hoàn toàn.

Lưu scene bài 4 thành `SEU_05_Enemies` nha. Mục tiêu là ba con địch 2 HP bay từ trên xuống và tàu 3 HP (chưa có HUD nên tạm kiểm tra bằng Hierarchy hoặc Inspector chế độ Debug).

Bốn thành phần phối hợp trong bài: **Collider2D** (vùng chạm), **Trigger** (báo chồng lấp không đẩy vật lý), **Rigidbody2D** (đưa object vào physics) và **Layer Collision Matrix** (lọc cặp được va chạm).

## Cấu hình Layer và Collision Matrix

Vào **Project Settings → Tags and Layers**, tạo năm user layer: `Player`, `PlayerProjectile`, `Enemy`, `EnemyProjectile`, `Pickup` (số slot không cần trùng ảnh).

![Danh sách user layer sau khi thêm](/images/posts/unity-shmup/05/enemy_01_layers.webp)

Sang **Project Settings → Physics 2D → Layer Collision Matrix**, với năm layer này chỉ tick đúng bốn cặp:

| Cặp | Bật | Lý do |
|---|---|---|
| PlayerProjectile × Enemy | Có | Đạn ta trúng địch |
| Player × Enemy | Có | Địch đâm tàu |
| Player × EnemyProjectile | Có | Dự phòng cho đạn địch |
| Player × Pickup | Có | Dùng ở bài 9 |
| Các cặp còn lại của năm layer này | Không | Không tương tác |

![Layer Collision Matrix với bốn ô được tick](/images/posts/unity-shmup/05/enemy_02_collision-matrix.webp)

Soi kỹ với ảnh nha, cái lưới tam giác rất dễ hoa mắt tick nhầm dòng, làm đạn bay xuyên địch mà Console không hề báo lỗi. Nhắc lại: **Sorting Layer** lo thứ tự vẽ, còn **Layer** lo va chạm physics.

Theo [tài liệu RigidbodyType2D.Kinematic của Unity](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/RigidbodyType2D.Kinematic.html), trigger là ngoại lệ của giới hạn Kinematic–Kinematic: hai object Kinematic vẫn kích hoạt `OnTriggerEnter2D` với nhau mà không cần bật Full Kinematic Contacts, miễn cả hai dùng physics 2D và ít nhất một bên có Rigidbody2D.

## Health và DamageOnContact

Luồng xử lý đi thẳng: nhận trigger → tìm `Health` → trừ máu → phát event → HP về 0 thì dọn theo từng loại (địch trả pool/`Destroy`; tàu giữ lại cho màn hình Game Over ở bài 8).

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

- `OnEnable` tự nạp đầy lại `Current` và tắt `Invulnerable`, để khi địch tái sử dụng từ pool ra luôn có trạng thái mới tinh.
- Ba event tách rõ ràng sẵn cho các bài sau: `Changed` bắn bất cứ khi nào máu thay đổi (cho HUD), `Damaged` chỉ bắn khi trúng đòn thật (cho hit flash và tiếng va chạm ở bài 10, tránh bị nháy khi nhặt bình hồi máu), còn `Died` bắn đúng một lần khi HP chạm 0.
- `[DefaultExecutionOrder(-100)]` giúp `Health.OnEnable` chạy trước các listener thường, đỡ bị cảnh HUD đọc nhầm `Current = 0` ngay frame đầu.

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

Cẩn thận cờ `consumed` nha, phải đặt **trước** khi gọi `TakeDamage`: nếu một viên đạn chạm hai con địch chồng nhau trong cùng bước physics, `OnTriggerEnter2D` chạy hai lần trước khi đạn kịp tắt; bật cờ sớm giúp chặn phát chạm thứ hai để một viên không xuyên giết đôi. `GetComponentInParent<Health>()` hỗ trợ khi collider đặt trên object con.

## Di chuyển và tự dọn địch khỏi màn hình

Tạo hai file sau trước khi gắn `EnemyMover` nhé:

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

Địch bay lọt khỏi đáy màn hình (`despawnY`, trừ dư thêm `despawnMargin` cho khuất hẳn) sẽ gọi thẳng `pooled.Release()` chứ không gọi `TakeDamage`. Tách như vậy để bài 8 không cộng oan điểm cho mấy con địch chạy thoát xuống đáy.

## Cấu hình ba loại object

**1. Prefab `Bullet_Player`**: đổi Layer sang `PlayerProjectile`, gắn CapsuleCollider2D (tick **Is Trigger**, Size khoảng `(0.35, 1.1)`), giữ Rigidbody 2D Kinematic, thêm `DamageOnContact` (`Damage = 1`, tick **Release Self On Hit**).

![Collider trigger trên prefab đạn](/images/posts/unity-shmup/05/enemy_03_bullet-prefab-collider.webp)

**2. Prefab `Enemy_Insect`**: tạo từ sprite địch, Layer `Enemy`, CircleCollider2D (`Is Trigger` bật, Radius khoảng `0.45`), Rigidbody 2D Kinematic, `PooledObject`, `Health` (`Max = 2`, bật `Remove On Death`), `EnemyMover` (`Speed = 3`), và `DamageOnContact` (`Damage = 1`, **tắt** `Release Self On Hit` để địch bay tiếp sau khi đâm tàu).

![Các component trên prefab Enemy_Insect](/images/posts/unity-shmup/05/enemy_04_enemy-prefab.webp)

**3. Object `Player`**: Layer `Player`, PolygonCollider2D (`Is Trigger` bật, khớp thân tàu), giữ Rigidbody 2D Kinematic, thêm `Health` (`Max = 3`, **tắt** `Remove On Death`).

![Collider và Health trên tàu](/images/posts/unity-shmup/05/enemy_05_player-collider-health.webp)

Nhớ bật gizmo trong Scene view để soi vùng hit thực tế nhé, vì kích thước collider còn bị nhân theo local scale nữa. Ở bài này mình đặt tay ba con địch chứ chưa có pool quản lý, nên `PooledObject.Release()` sẽ tự rẽ sang nhánh `Destroy` rất gọn.

## Đặt ba con địch thử nghiệm

Kéo `Enemy_Insect` vào scene ba lần tại `(−2.2, 9.5)`, `(0, 11)` và `(2.2, 12.5)`. Cả ba đều nằm trên mép trên camera (`Y = 8`) nên lúc bấm Play tụi nó sẽ từ từ lao vào màn hình.

![Ba con địch trong Hierarchy](/images/posts/unity-shmup/05/enemy_06_hierarchy.webp)

![Game view lúc bắt đầu, địch chưa vào khung](/images/posts/unity-shmup/05/enemy_07_game-view-start.webp)

## Kiểm tra từng trường hợp

Bấm Play và test kỹ năm tình huống này nha:

- **Bắn địch 2 HP**: phát đầu vẫn sống, phát hai nổ mất tiêu; viên đạn biến mất ngay khi chạm.
- **Địch đâm tàu**: máu tàu tụt đúng 1 lúc vừa chạm, đứng chồng lên nhau không bị trừ dồn mỗi frame; tách ra đụng lại mới trừ tiếp.
- **Hai địch chồng nhau**: bắn 1 viên vào chỗ giao chỉ trừ máu đúng 1 con, Console sạch bóng không báo `already released`.
- **Thả tay không bắn**: cả ba con bay quá đáy rồi tự dọn sạch khỏi Hierarchy.
- **Tàu cạn 3 HP**: `Player` vẫn nằm nguyên trong scene nhờ `Remove On Death = false`.

![Bắn hạ địch trong Game view](/images/posts/unity-shmup/05/enemy_08_shooting-enemies.webp)

Nếu bắn xuyên mà không va chạm, cứ lần từ ngoài vào trong: Layer Collision Matrix → `Is Trigger` → `Rigidbody2D` → hình dạng/vị trí collider. Trúng đòn nhưng trừ sai máu thì kiểm tra `Damage` và `Max Health`.

## Mã nguồn chặng này

[Tải script bài 5](/downloads/shmup/lesson-05.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Bắn hạ được địch rồi, sang bài 6 dùng ScriptableObject để tạo nhiều loại địch và súng cực gọn nha: [Shmup #6](/lab/unity-shmup-06-scriptable-objects).
