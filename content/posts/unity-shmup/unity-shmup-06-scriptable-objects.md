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

Chào anh em, quay lại với dự án Shmup nhé! Bài 5 đã bắn được một loại bọ rồi, hôm nay mình dùng ScriptableObject tách dữ liệu khỏi prefab để thêm loại địch và vũ khí cực gọn.

## Một prefab, nhiều cấu hình dữ liệu

Nhân bản prefab cho từng loại địch sẽ rất mệt mỗi khi cần sửa collider hay component chung. So nhanh hai loại địch trong game:

| Loại địch | Max HP | Speed | Score |
|---|---|---|---|
| InsectBasic | 2 | 3 | 10 |
| InsectFast | 1 | 5.5 | 20 |

Cả hai dùng chung cấu trúc component (`SpriteRenderer`, `Rigidbody2D`, `Collider2D`, `Health`, `EnemyMover`, `DamageOnContact`), chỉ khác sprite và vài thông số. Ta giữ **một prefab** và tách phần khác biệt ra **hai ScriptableObject asset**. Lưu scene bài 5 thành `SEU_06_Data` nha.

## Phân ranh giới ba tầng dữ liệu

| Nơi lưu | Vai trò | Ví dụ |
|---|---|---|
| Prefab | Cấu trúc component và reference chung | Rigidbody, collider, `Enemy` |
| ScriptableObject asset | Cấu hình dùng chung của một loại | Max HP 2, Speed 3 |
| Component trên instance | Trạng thái runtime của từng cá thể | Con A còn 1 HP, con B còn 2 HP |

Nhớ nguyên tắc quan trọng với ScriptableObject: nó là asset trong Project chứ không phải component trên GameObject. Tuyệt đối không ghi trạng thái runtime (như máu hiện tại) vào asset, vì mọi instance đọc chung một file; máu hiện tại phải nằm ở `Health.Current` của từng con nha.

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

`[CreateAssetMenu]` sẽ thêm dòng tạo nhanh vào menu Create trong Project window. Mình khai báo sẵn `scoreValue` luôn để sang bài 8 đọc ra tính điểm ngay, đỡ phải quay lại sửa từng asset.

Vào `ScriptableObjects/Enemies`, chọn **Create → ShootEmUp → Enemy Data** để tạo hai asset sau:

| Asset | Sprite | Max Health | Speed | Contact Damage | Score |
|---|---|---|---|---|---|
| Enemy_InsectBasic | Địch thường | 2 | 3 | 1 | 10 |
| Enemy_InsectFast | Địch thứ hai | 1 | 5.5 | 1 | 20 |

![EnemyData asset trong Inspector](/images/posts/unity-shmup/06/data_02_enemydata-inspector.webp)

## Đẩy dữ liệu vào component bằng `Enemy.Apply`

Luồng nạp dữ liệu chạy thẳng một chiều: `EnemyData` → `Enemy.Apply` → `SpriteRenderer / Health / EnemyMover / DamageOnContact`.

Trước khi tạo `Enemy.cs`, anh em chép đè `Health.cs`, `DamageOnContact.cs` và `EnemyMover.cs` từ gói bài 6 (có thêm `SetMax`, property `Speed` và `Damage`). Nhớ giữ nguyên đường dẫn file để không bị rụng reference trên prefab nha.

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

- `Apply` chạy trong `OnEnable` để mỗi lần địch được lấy từ pool ra đều nhận đúng chỉ số mới và nạp đầy máu qua `SetMax`.
- Mình để `Apply` là `public` để bài 7 `WaveSpawner` rút object từ pool ra là gán ngay loại địch mong muốn lúc spawn.

Mở prefab `Enemy_Insect`, gắn `Enemy` rồi kéo `Enemy_InsectBasic` vào ô `Data`. Lúc vào Play Mode, các thông số trên component sẽ tự bị ghi đè theo `EnemyData` thay vì giữ giá trị mặc định cũ của prefab:

![Component trên địch trước khi Apply chạy](/images/posts/unity-shmup/06/data_04_enemy-component-before.webp)

![Component trên địch sau khi Apply chạy](/images/posts/unity-shmup/06/data_05_enemy-component-after.webp)

Nếu thấy chỉ số không đổi, kiểm tra lại ô `Data` và xem Console có báo dòng `no EnemyData assigned` không nhé.

## Tạo biến thể bằng instance override

Giờ chọn con địch ở giữa trong scene và đổi ô `Data` sang `Enemy_InsectFast`:

![Dòng Data bị override in đậm trên instance](/images/posts/unity-shmup/06/data_06_instance-override.webp)

Unity sẽ in đậm chữ và vẽ một vạch xanh bên trái để báo đây là override riêng của con này. Cẩn thận đừng bấm Apply All nha, không là nó ghi đè ngược lên prefab gốc làm cả đám hóa thành `InsectFast` hết đó.

Bấm Play và kiểm tra nhanh: hai con ngoài rìa bay chậm (2 phát chết), còn con giữa đổi hình, lao nhanh hơn và 1 phát là rụng:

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

ScriptableObject không tự báo cho component đang chạy; thay đổi có ăn ngay không tùy lúc code đọc asset:

- Chỉnh `Shots Per Second` của `Weapon_Laser` lúc đang Play: nhịp bắn đổi ngay vì `PlayerShooting` đọc `WeaponData` ở **mỗi phát bắn**.
- Chỉnh `Speed` của `Enemy_InsectBasic` lúc đang Play: địch đang bay giữ tốc độ cũ, chỉ con bật sau mới nhận tốc độ mới vì `Enemy` đọc `EnemyData` trong `OnEnable` (**lúc spawn**).

Chú ý bẫy ngược với component trong scene: chỉnh ScriptableObject lúc đang Play Mode sẽ được Unity **lưu luôn cả sau khi Stop** nha! Test xong nhớ trả `Weapon_Laser` về `6 / 14 / 1` kẻo game cân bằng sai đó.

## Mã nguồn chặng này

[Tải script bài 6](/downloads/shmup/lesson-06.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Dữ liệu tách gọn rồi, sang bài 7 viết `WaveSpawner` bằng Coroutine để thả từng đợt địch và thiên thạch nha: [Shmup #7](/lab/unity-shmup-07-waves-asteroids).
