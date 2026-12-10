---
title: "Shmup #6: Dùng ScriptableObject tách dữ liệu địch và vũ khí"
date: "2026-09-19"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-06-scriptable-objects
series: "shmup"
order: 6
excerpt: "Dùng một prefab duy nhất cho nhiều loại địch qua EnemyData và Apply; áp dụng mô hình tương tự cho WeaponData."
coverImage: "/images/posts/unity-shmup/06/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Một prefab, nhiều cấu hình dữ liệu

Nhân bản prefab để tạo biến thể địch mới sẽ gây khó khăn mỗi khi cần sửa collider hay component chung. So sánh hai loại địch trong game:

| Loại địch | Max HP | Speed | Score |
|---|---|---|---|
| InsectBasic | 2 | 3 | 10 |
| InsectFast | 1 | 5.5 | 20 |

Cả hai dùng chung cấu trúc component (`SpriteRenderer`, `Rigidbody2D`, `Collider2D`, `Health`, `EnemyMover`, `DamageOnContact`) và chỉ khác sprite cùng thông số. Ta giữ **một prefab** và tách phần khác biệt ra **hai ScriptableObject asset**. Lưu scene bài 5 thành `SEU_06_Data`.

## Phân ranh giới ba tầng dữ liệu

| Nơi lưu | Vai trò | Ví dụ |
|---|---|---|
| Prefab | Cấu trúc component và reference chung | Rigidbody, collider, `Enemy` |
| ScriptableObject asset | Cấu hình dùng chung của một loại | Max HP 2, Speed 3 |
| Component trên instance | Trạng thái runtime của từng cá thể | Con A còn 1 HP, con B còn 2 HP |

ScriptableObject là asset trong Project, không phải component trên GameObject. Tuyệt đối không ghi trạng thái runtime (như máu hiện tại) vào asset, vì mọi instance đọc cùng một file; máu hiện tại phải nằm ở `Health.Current` của từng instance.

## Tạo EnemyData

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

`[CreateAssetMenu]` bổ sung mục tạo asset vào menu Create của Project window. Trường `scoreValue` được khai báo sẵn để bài 8 đọc ngay mà không phải mở lại từng asset.

Trong `ScriptableObjects/Enemies`, chọn **Create → ShootEmUp → Enemy Data** để tạo hai asset:

| Asset | Sprite | Max Health | Speed | Contact Damage | Score |
|---|---|---|---|---|---|
| Enemy_InsectBasic | Địch thường | 2 | 3 | 1 | 10 |
| Enemy_InsectFast | Địch thứ hai | 1 | 5.5 | 1 | 20 |

![EnemyData asset trong Inspector](/images/posts/unity-shmup/06/data_02_enemydata-inspector.webp)

## Đẩy dữ liệu vào component bằng `Enemy.Apply`

Luồng nạp dữ liệu đi một chiều: `EnemyData` → `Enemy.Apply` → `SpriteRenderer / Health / EnemyMover / DamageOnContact`.

Trước khi tạo `Enemy.cs`, chép đè `Health.cs`, `DamageOnContact.cs` và `EnemyMover.cs` từ gói bài 6 (bổ sung `SetMax`, property `Speed` và `Damage`). Giữ nguyên đường dẫn để không mất reference trên prefab.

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

- `Apply` chạy trong `OnEnable` để mỗi lần địch lấy ra từ pool đều nhận đúng chỉ số mới và máu đầy qua `SetMax`.
- `Apply` để `public` để `WaveSpawner` ở bài 7 lấy object từ pool rồi gán loại địch ngay lúc spawn.

Mở prefab `Enemy_Insect`, gắn `Enemy` và kéo `Enemy_InsectBasic` vào ô `Data`. Khi vào Play Mode, các thông số trên component sẽ bị ghi đè theo `EnemyData` thay vì giữ giá trị mặc định của prefab:

![Component trên địch trước khi Apply chạy](/images/posts/unity-shmup/06/data_04_enemy-component-before.webp)

![Component trên địch sau khi Apply chạy](/images/posts/unity-shmup/06/data_05_enemy-component-after.webp)

Nếu thông số không đổi, kiểm tra ô `Data` và dòng lỗi `no EnemyData assigned` trong Console.

## Tạo biến thể bằng instance override

Chọn con địch ở giữa trong scene và đổi `Data` sang `Enemy_InsectFast`:

![Dòng Data bị override in đậm trên instance](/images/posts/unity-shmup/06/data_06_instance-override.webp)

Unity in đậm và gắn vạch xanh bên trái để báo đây là override riêng của instance. Không bấm Apply All để tránh ghi đè ngược lên prefab gốc.

Bấm Play và xác nhận đủ ba yếu tố: hai con hai bên bay chậm (2 phát chết), con giữa đổi sprite, bay nhanh và 1 phát chết:

![Hai loại địch khác nhau sinh ra từ cùng một prefab](/images/posts/unity-shmup/06/data_08_two-enemy-types.webp)

## Tách thông số súng sang WeaponData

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

Tạo asset `Weapon_Laser` (`Shots Per Second = 6`, `Projectile Speed = 14`, `Damage = 1`):

![WeaponData asset trong Inspector](/images/posts/unity-shmup/06/data_03_weapondata-inspector.webp)

Cập nhật `Projectile.cs` và `PlayerShooting.cs` theo gói bài 6. `PlayerShooting` đọc `WeaponData` và gọi `Configure` lên mỗi viên đạn vừa lấy từ pool.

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

Chọn `Player`, kéo `Weapon_Laser` vào ô `Weapon` trên `PlayerShooting`, kiểm tra `Controls`, `Projectile Pool` và `Muzzle` còn nguyên:

![PlayerShooting với ô Weapon đã nối](/images/posts/unity-shmup/06/data_07_playershooting-weapon.webp)

## Thời điểm thay đổi trên asset có hiệu lực

ScriptableObject không tự push thay đổi sang component đang chạy; hiệu lực phụ thuộc vào lúc code đọc asset:

- Chỉnh `Shots Per Second` của `Weapon_Laser` lúc đang Play: nhịp bắn đổi ngay vì `PlayerShooting` đọc `WeaponData` ở **mỗi phát bắn**.
- Chỉnh `Speed` của `Enemy_InsectBasic` lúc đang Play: địch đang bay giữ tốc độ cũ, chỉ địch bật lên sau đó mới nhận tốc độ mới vì `Enemy` đọc `EnemyData` trong `OnEnable` (**lúc spawn**).

Lưu ý: chỉnh sửa ScriptableObject trong Play Mode sẽ được Unity **lưu giữ luôn sau khi Stop**, khác với chỉnh component trong scene. Nhớ trả `Weapon_Laser` về `6 / 14 / 1` sau khi thử.

## Mã nguồn chặng này

[Tải script bài 6](/downloads/shmup/lesson-06.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #7](/lab/unity-shmup-07-waves-asteroids).
