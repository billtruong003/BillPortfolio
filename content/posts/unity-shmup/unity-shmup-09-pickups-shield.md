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

Chào anh em, game đã chơi trọn vòng từ đầu tới Game Over rồi! Hôm nay mình thêm chút gia vị cho gameplay: hệ thống Pickup gồm hồi máu, khiên và bắn liên thanh nha.

## Chốt luật cho ba loại pickup

Lưu scene bài 8 thành `SEU_09_Pickups` nhé. Trước khi làm xác suất rơi đồ, chốt rõ luật từng món, đặc biệt là lúc nhặt trùng khi buff cũ chưa hết hạn:

| Loại | Tác dụng | Nhặt trùng | Kết thúc |
|---|---|---|---|
| `ExtraLife` | Hồi 1 HP (không vượt Max) | Hồi thêm nếu còn thiếu | Ngay lập tức |
| `Shield` | Bỏ qua sát thương trong 6 giây | Làm mới lại 6 giây | Tắt miễn thương và sprite khiên |
| `RapidFire` | Chuyển sang `Weapon_Rapid` trong 6 giây | Làm mới thời hạn | Trả về `Weapon_Laser` |

Lưu ý nhỏ: `ExtraLife` ở đây là hồi máu (đang đầy máu mà nhặt thì vẫn tiêu thụ món đồ luôn); sau Game Over sẽ không nhặt thêm được nữa; và hễ tàu chết thì toàn bộ buff đang chạy cũng phải dọn sạch sẽ.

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

Cập nhật `PlayerShooting.cs` theo bản bài 9 (có thêm `OverrideWeapon` và `ClearOverride`). Mình chọn cách tráo tạm sang asset `Weapon_Rapid` chứ tuyệt đối không sửa trực tiếp thông số trong `Weapon_Laser`, tránh cái bẫy sửa ScriptableObject trong Play Mode bị lưu dính luôn như bài 6 đã nhắc nha.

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

Mình gọi `ClearEffects` ở cả ba mốc (`OnEnable`, `OnDisable`, `Died`) cho chắc ăn, đảm bảo không có coroutine hay trạng thái bất tử nào sống dai sót lại sau khi chết hay Restart.

Gắn `PlayerPowerups` lên `Player`. Tạo thêm object con tên **Shield** (sprite khiên, Sorting Layer `Player`, Order `1`, nhớ **tắt sẵn** nhé), rồi kéo nó vào ô `Shield Visual`:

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

Giống bên `DamageOnContact`, dòng `consumed = true` phải đặt trước khi gọi `Collect` để tránh ăn nhặt một món hai lần trong cùng bước physics.

Tạo prefab **Pickup_Generic**: Layer `Pickup`, Sprite Renderer (Sorting Layer `Projectiles`), Rigidbody2D Kinematic, CircleCollider2D trigger (`Radius = 0.4`), `PooledObject`, và `Pickup` (`Data = Pickup_ExtraLife`). Cặp `Player × Pickup` tụi mình đã tick sẵn trong Layer Collision Matrix từ hồi bài 5 rồi nên không phải mở lại nữa.

![Prefab Pickup_Generic](/images/posts/unity-shmup/09/pickup_04_pickup-prefab.webp)

Mẹo nhỏ là cứ test tay trước khi nối random cho đỡ bắn mòn tay chờ đồ rớt: kéo một instance `Pickup_Generic` đặt ngay trên tàu, để tàu ăn 1 đòn rồi nhặt thử lần lượt từng loại (`ExtraLife`, `Shield`, `RapidFire`). Xong thì xóa instance thử nhé.

## Luật làm mới thời hạn khi nhặt trùng

`Restart(ref slot, routine)` dừng coroutine cũ trước khi chạy coroutine mới, đảm bảo timeline nhặt trùng gọn gàng:

- **t = 0**: Nhặt Shield, hạn hết ở `t = 6`.
- **t = 4**: Nhặt thêm Shield, hủy bộ đếm cũ, hạn mới dời sang `t = 10`.
- **t = 6**: Khiên vẫn bật (không bị bộ đếm cũ tắt ngang).
- **t = 10**: Khiên tắt.

Hai buff nằm trên hai slot coroutine riêng biệt (`shieldRoutine` và `weaponRoutine`) nên nhặt Khiên không làm tắt ngang RapidFire đang chạy.

![Khiên đang bật quanh tàu](/images/posts/unity-shmup/09/pickup_09_shield-active.webp)

![Bắn nhanh với Weapon_Rapid](/images/posts/unity-shmup/09/pickup_10_rapidfire.webp)

Muốn kiểm chứng RapidFire đúng không, anh em cứ đếm số phát bắn ra trong vài giây thay vì nhìn bảng điểm nha.

## Tách xác suất rơi đồ thành hai bước

Làm rớt đồ sạch nhất là tách thành hai câu hỏi riêng biệt:

1. **Con này chết có rớt đồ không?** Do `dropChance` trên `EnemyData` quyết định.
2. **Nếu có rớt thì rớt món gì?** Do `PickupTable` chia tỉ lệ theo trọng số `weight`.

Chép cập nhật `EnemyData.cs` từ gói bài 9 để có thêm `dropChance`. Lúc test anh em cứ đặt tạm `1` cho rớt liên tục dễ nhìn; xong xuôi trả về cấu hình chuẩn: `InsectBasic = 0.3`, `InsectFast = 0.4`, `Asteroid_Small = 0.1`, `Asteroid_Medium = 0.25`, `Asteroid_Large = 1`.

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

Tạo asset `Pickups_Default` với trọng số `ExtraLife = 1`, `Shield = 2`, `RapidFire = 3` (tổng = 6; hàm `Roll` tự chia theo tổng nên anh em không cần căn cộng cho ra 1 hay 100 đâu, còn nếu tổng = 0 thì nó trả `null`). Ghép cả hai bước lại, xác suất `InsectBasic` rớt `Shield` là `0.3 × 2/6 = 10%`.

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

`PickupDropper` bắt thẳng static event `Enemy.Killed` (phát ra trước lúc địch về pool nên `enemy.transform.position` vẫn giữ đúng chỗ nó vừa nổ).

Tạo Empty **PickupPool** (`Prefab = Pickup_Generic`, `Prewarm = 5`, `Max Size = 30`) và Empty **PickupDropper**, xong nối `Pickup Pool` cùng `Table` vào nhé:

![PickupDropper trước khi nối](/images/posts/unity-shmup/09/pickup_05_dropper-before.webp)

![PickupDropper sau khi nối](/images/posts/unity-shmup/09/pickup_06_dropper-after.webp)

## Danh sách kiểm tra

- Hồi máu không vượt `Max`.
- Khiên chặn đòn và tắt đúng sau 6 giây.
- Hết giờ RapidFire tự trả về `Weapon_Laser`.
- Nhặt trùng làm mới thời hạn đúng timeline.
- Sau Game Over không nhận thêm đồ; Restart không sót buff cũ.
- Test xác suất qua nhiều ván (với `dropChance = 0.3`, chuỗi 7 con không rơi vẫn bình thường về mặt xác suất nha).

## Mã nguồn chặng này

[Tải script bài 9](/downloads/shmup/lesson-09.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Gameplay cốt lõi đủ rồi, sang bài 10 là phần Bill thích nhất: âm thanh, hit flash, vụ nổ và rung camera cho bắn cực đã tay nha: [Shmup #10](/lab/unity-shmup-10-audio-juice).
