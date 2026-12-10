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

## Chốt luật va chạm trước khi cấu hình

Bài này bổ sung kẻ địch và sát thương dựa trên ba luật cố định:

- **Đạn ta → địch**: trừ 1 HP, đạn biến mất.
- **Địch → tàu**: trừ 1 HP lúc bắt đầu chạm, địch tiếp tục bay.
- **Đạn ta → tàu / địch → địch**: bỏ qua hoàn toàn.

Lưu scene bài 4 thành `SEU_05_Enemies`. Mục tiêu là ba con địch 2 HP bay từ trên xuống và tàu có 3 HP (chưa có HUD, kiểm tra bằng Hierarchy hoặc Inspector ở chế độ Debug).

Bốn thành phần phối hợp trong bài: **Collider2D** (vùng chạm), **Trigger** (báo chồng lấp không đẩy vật lý), **Rigidbody2D** (đưa object vào physics), và **Layer Collision Matrix** (lọc cặp nào được kiểm tra).

## Cấu hình Layer và Collision Matrix

Vào **Project Settings → Tags and Layers**, tạo năm user layer: `Player`, `PlayerProjectile`, `Enemy`, `EnemyProjectile`, `Pickup` (chỉ số slot không cần trùng ảnh).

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

Đối chiếu kỹ với ảnh vì lưới tam giác rất dễ tick nhầm dòng. Tick sai sẽ khiến đạn bay xuyên địch mà Console không hề báo lỗi. Nhắc lại: **Sorting Layer** chỉnh thứ tự vẽ, còn **Layer** chỉnh va chạm physics.

Theo [tài liệu RigidbodyType2D.Kinematic của Unity](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/RigidbodyType2D.Kinematic.html), trigger là ngoại lệ của giới hạn Kinematic–Kinematic: hai object Kinematic vẫn kích hoạt `OnTriggerEnter2D` với nhau mà không cần bật Full Kinematic Contacts, miễn là cả hai dùng physics 2D và ít nhất một bên có Rigidbody2D.

## Health và DamageOnContact

Luồng xử lý: nhận trigger → tìm `Health` → trừ máu → phát event → nếu HP về 0 thì dọn theo chính sách từng loại (địch trả pool/`Destroy`; tàu giữ lại để bài 8 hiển thị Game Over).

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

- `OnEnable` nạp đầy `Current` và tắt `Invulnerable` để địch tái sử dụng từ pool luôn có trạng thái sạch.
- Ba event tách biệt cho các bài sau: `Changed` bắn mọi khi số máu đổi (dùng cho HUD), `Damaged` chỉ bắn khi trúng đòn (dùng cho flash/âm thanh va chạm ở bài 10 mà không kích hoạt khi hồi máu), `Died` bắn đúng một lần khi HP về 0.
- `[DefaultExecutionOrder(-100)]` đảm bảo `Health.OnEnable` chạy trước các listener thường để chúng không đọc nhầm `Current = 0`.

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

Cờ `consumed` phải đặt **trước** khi gọi `TakeDamage`: nếu một viên đạn chạm hai con địch chồng nhau trong cùng bước physics, Unity sẽ gọi `OnTriggerEnter2D` hai lần liên tiếp trước khi đạn kịp tắt; đặt `consumed = true` sớm giúp chặn lần chạm thứ hai để một viên không xuyên giết hai mục tiêu. `GetComponentInParent<Health>()` hỗ trợ trường hợp collider đặt trên object con.

## Di chuyển và tự dọn địch khỏi màn hình

Tạo hai file sau rồi mới gắn `EnemyMover`:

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

Địch trôi khỏi đáy màn hình (`despawnY`, trừ thêm `despawnMargin` để khuất hẳn) sẽ gọi trực tiếp `pooled.Release()` thay vì `TakeDamage`. Cách tách này giúp bài 8 không cộng điểm cho địch thoát xuống đáy.

## Cấu hình ba loại object

**1. Prefab `Bullet_Player`**: Layer `PlayerProjectile`, thêm CapsuleCollider2D (`Is Trigger` bật, Size khoảng `(0.35, 1.1)`), giữ Rigidbody 2D Kinematic, thêm `DamageOnContact` (`Damage = 1`, bật `Release Self On Hit`).

![Collider trigger trên prefab đạn](/images/posts/unity-shmup/05/enemy_03_bullet-prefab-collider.webp)

**2. Prefab `Enemy_Insect`**: tạo từ sprite địch, Layer `Enemy`, CircleCollider2D (`Is Trigger` bật, Radius khoảng `0.45`), Rigidbody 2D Kinematic, `PooledObject`, `Health` (`Max = 2`, bật `Remove On Death`), `EnemyMover` (`Speed = 3`), và `DamageOnContact` (`Damage = 1`, **tắt** `Release Self On Hit` để địch bay tiếp sau khi đâm tàu).

![Các component trên prefab Enemy_Insect](/images/posts/unity-shmup/05/enemy_04_enemy-prefab.webp)

**3. Object `Player`**: Layer `Player`, PolygonCollider2D (`Is Trigger` bật, khớp thân tàu), giữ Rigidbody 2D Kinematic, thêm `Health` (`Max = 3`, **tắt** `Remove On Death`).

![Collider và Health trên tàu](/images/posts/unity-shmup/05/enemy_05_player-collider-health.webp)

Bật gizmo trong Scene view để kiểm tra vùng hit thật vì kích thước collider chịu ảnh hưởng từ local scale. Ở bài này địch đặt tay chưa có pool sở hữu nên `PooledObject.Release()` sẽ tự rơi vào nhánh `Destroy`.

## Đặt ba con địch thử nghiệm

Kéo `Enemy_Insect` vào scene ba lần tại `(−2.2, 9.5)`, `(0, 11)` và `(2.2, 12.5)`. Cả ba đều nằm trên mép trên camera (`Y = 8`) nên sẽ bay dần vào khung.

![Ba con địch trong Hierarchy](/images/posts/unity-shmup/05/enemy_06_hierarchy.webp)

![Game view lúc bắt đầu, địch chưa vào khung](/images/posts/unity-shmup/05/enemy_07_game-view-start.webp)

## Kiểm tra từng trường hợp

- **Bắn địch 2 HP**: phát đầu chưa chết, phát hai diệt địch; đạn biến mất ngay khi trúng.
- **Địch chạm tàu**: HP tàu giảm đúng 1 lúc bắt đầu chạm, giữ nguyên chồng lấp không trừ thêm mỗi frame; tách ra chạm lại mới trừ tiếp.
- **Hai địch chồng nhau**: bắn 1 viên vào vùng giao chỉ trừ máu đúng 1 con, Console không báo `already released`.
- **Không bắn**: cả ba con trôi quá đáy và biến mất sạch khỏi Hierarchy.
- **Tàu hết 3 HP**: `Player` vẫn ở lại trong scene vì `Remove On Death = false`.

![Bắn hạ địch trong Game view](/images/posts/unity-shmup/05/enemy_08_shooting-enemies.webp)

Nếu va chạm không hoạt động, kiểm tra lần lượt từ ngoài vào trong: Layer Collision Matrix → `Is Trigger` → `Rigidbody2D` → hình dạng/vị trí collider. Nếu nhận hit nhưng trừ sai máu, kiểm tra `Damage` và `Max Health`.

## Mã nguồn chặng này

[Tải script bài 5](/downloads/shmup/lesson-05.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #6](/lab/unity-shmup-06-scriptable-objects).
