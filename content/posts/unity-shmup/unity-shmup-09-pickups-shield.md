---
title: "Shmup #9: Hệ thống Pickup, khiên và thời hạn buff"
date: "2026-09-22"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-09-pickups-shield
series: "shmup"
order: 9
excerpt: "Xây dựng PickupData, PlayerPowerups, luật làm mới buff khi nhặt trùng và tách hai bước xác suất rơi đồ bằng PickupTable."
coverImage: "/images/posts/unity-shmup/09/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Chốt luật cho ba loại pickup

Lưu scene bài 8 thành `SEU_09_Pickups`. Trước khi viết xác suất rơi đồ, cần chốt rõ hành vi của từng món, đặc biệt là trường hợp nhặt trùng lúc buff cũ chưa hết hạn:

| Loại | Tác dụng | Nhặt trùng | Kết thúc |
|---|---|---|---|
| `ExtraLife` | Hồi 1 HP (không vượt Max) | Hồi thêm nếu còn thiếu | Ngay lập tức |
| `Shield` | Bỏ qua sát thương trong 6 giây | Làm mới lại 6 giây | Tắt miễn thương và sprite khiên |
| `RapidFire` | Chuyển sang `Weapon_Rapid` trong 6 giây | Làm mới thời hạn | Trả về `Weapon_Laser` |

Lưu ý: `ExtraLife` là hồi máu (nhặt lúc đầy máu vẫn tiêu thụ món đồ); sau Game Over không nhận thêm pickup; mọi buff đang chạy đều bị dọn sạch khi tàu chết.

## Tạo PickupData và PlayerPowerups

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

Trong `ScriptableObjects/Pickups`, tạo ba asset: `Pickup_ExtraLife` (`Fall Speed = 2`), `Pickup_Shield` (`Duration = 6`) và `Pickup_RapidFire` (`Duration = 6`):

![PickupData asset trong Inspector](/images/posts/unity-shmup/09/pickup_01_pickupdata.webp)

Tạo thêm `Weapon_Rapid` (`Shots Per Second = 15`, `Projectile Speed = 14`, `Damage = 1`) rồi kéo vào ô `Weapon Override` của `Pickup_RapidFire`.

Cập nhật `PlayerShooting.cs` bằng bản bài 9 (thêm `OverrideWeapon` và `ClearOverride`). Dùng cơ chế tráo `WeaponData` tạm thay vì sửa trực tiếp trường của `Weapon_Laser`, tránh làm bẩn ScriptableObject asset trong Play Mode.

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

`ClearEffects` chạy ở cả ba mốc (`OnEnable`, `OnDisable`, `Died`) để đảm bảo không có coroutine hay trạng thái bất tử nào sót lại sau khi chết hoặc restart.

Gắn `PlayerPowerups` lên `Player`. Tạo object con tên **Shield** (sprite khiên, Sorting Layer `Player`, Order `1`, **tắt sẵn**), rồi kéo vào ô `Shield Visual`:

![PlayerPowerups trên tàu](/images/posts/unity-shmup/09/pickup_07_player-powerups.webp)

![Shield là object con đang tắt](/images/posts/unity-shmup/09/pickup_08_shield-child.webp)

## Prefab Pickup và kiểm tra thủ công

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

Tương tự `DamageOnContact`, `consumed = true` đặt trước khi gọi `Collect` để chặn nhặt trùng trong cùng một bước physics.

Tạo prefab **Pickup_Generic**: Layer `Pickup`, Sprite Renderer (Sorting Layer `Projectiles`), Rigidbody2D Kinematic, CircleCollider2D trigger (`Radius = 0.4`), `PooledObject`, và `Pickup` (`Data = Pickup_ExtraLife`). Cặp `Player × Pickup` đã bật sẵn trong Layer Collision Matrix từ bài 5.

![Prefab Pickup_Generic](/images/posts/unity-shmup/09/pickup_04_pickup-prefab.webp)

Kiểm tra tay trước khi nối random: kéo một instance `Pickup_Generic` vào ngay phía trên tàu, để tàu trúng 1 đòn rồi nhặt thử từng loại (`ExtraLife`, `Shield`, `RapidFire`). Xong thì xóa instance thử.

## Luật làm mới thời hạn khi nhặt trùng

`Restart(ref slot, routine)` dừng coroutine cũ trước khi chạy coroutine mới, đảm bảo timeline khi nhặt trùng hoạt động đúng:

- **t = 0**: Nhặt Shield, hạn hết ở `t = 6`.
- **t = 4**: Nhặt thêm Shield, hủy bộ đếm cũ, hạn mới dời sang `t = 10`.
- **t = 6**: Khiên vẫn bật (không bị bộ đếm cũ tắt ngang).
- **t = 10**: Khiên tắt.

Hai buff dùng hai slot coroutine độc lập (`shieldRoutine` và `weaponRoutine`) nên nhặt Shield không ảnh hưởng RapidFire đang chạy.

![Khiên đang bật quanh tàu](/images/posts/unity-shmup/09/pickup_09_shield-active.webp)

![Bắn nhanh với Weapon_Rapid](/images/posts/unity-shmup/09/pickup_10_rapidfire.webp)

Để kiểm chứng RapidFire, đếm số phát bắn trong một khoảng thời gian thay vì nhìn điểm số.

## Tách xác suất rơi đồ thành hai bước

Ta tách hai câu hỏi độc lập:

1. **Có rơi không?** Do `dropChance` trên `EnemyData` quyết định.
2. **Nếu rơi thì rơi loại nào?** Do `PickupTable` chia theo trọng số `weight`.

Cập nhật `EnemyData.cs` từ gói bài 9 để thêm `dropChance`. Lúc test có thể đặt `1`; cấu hình chuẩn: `InsectBasic = 0.3`, `InsectFast = 0.4`, `Asteroid_Small = 0.1`, `Asteroid_Medium = 0.25`, `Asteroid_Large = 1`.

![Drop Chance trên EnemyData](/images/posts/unity-shmup/09/pickup_03_enemydata-dropchance.webp)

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

Tạo asset `Pickups_Default` với trọng số `ExtraLife = 1`, `Shield = 2`, `RapidFire = 3` (tổng = 6, `Roll` tự chuẩn hóa theo tổng nên không cần cộng bằng 1; tổng = 0 sẽ trả về `null`). Khi ghép hai bước, xác suất `InsectBasic` rơi `Shield` là `0.3 × 2/6 = 10%`.

![PickupTable với ba entry](/images/posts/unity-shmup/09/pickup_02_pickuptable.webp)

## Nối PickupDropper vào `Enemy.Killed`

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

`PickupDropper` đăng ký thẳng vào static event `Enemy.Killed` (phát trước khi địch trả về pool nên `enemy.transform.position` giữ đúng vị trí chết).

Tạo Empty **PickupPool** (`Prefab = Pickup_Generic`, `Prewarm = 5`, `Max Size = 30`) và Empty **PickupDropper**, sau đó nối `Pickup Pool` và `Table`:

![PickupDropper trước khi nối](/images/posts/unity-shmup/09/pickup_05_dropper-before.webp)

![PickupDropper sau khi nối](/images/posts/unity-shmup/09/pickup_06_dropper-after.webp)

## Danh sách kiểm tra

- Hồi máu không vượt `Max`.
- Khiên chặn đòn và tắt đúng sau 6 giây.
- RapidFire trả về `Weapon_Laser` khi hết hạn.
- Nhặt trùng làm mới thời hạn theo đúng timeline.
- Sau Game Over không nhận thêm đồ; Restart không sót buff cũ.
- Kiểm tra random qua nhiều ván (với `dropChance = 0.3`, chuỗi 7 con không rơi vẫn bình thường về mặt xác suất).

## Mã nguồn chặng này

[Tải script bài 9](/downloads/shmup/lesson-09.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #10](/lab/unity-shmup-10-audio-juice).
