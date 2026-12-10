---
title: "Shmup #4: Object Pool cho hệ thống bắn"
date: "2026-09-17"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-04-object-pool
series: "shmup"
order: 4
excerpt: "Tách PrefabPool vào assembly dùng chung, đặt hợp đồng reset trạng thái trong OnEnable và chuyển hệ bắn sang tái sử dụng object."
coverImage: "/images/posts/unity-shmup/04/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## 360 lần Instantiate mỗi phút

Ở nhịp 6 phát/giây, giữ nút bắn một phút sẽ tạo 360 lần `Instantiate` và 360 lần `Destroy`. Mỗi lần `Instantiate` cấp phát GameObject, từng component rồi copy dữ liệu từ prefab; mỗi lần `Destroy` dồn rác cho Garbage Collector và có thể gây khựng frame khi GC chạy.

Bài này giữ nguyên hành vi bắn nhưng đổi vòng đời viên đạn. Lưu scene bài 3 thành `SEU_04_Pool`.

| Phiên bản | Vòng đời viên đạn | Kết quả |
|---|---|---|
| Bài 3 | `Instantiate` → bay → `Destroy` | Mỗi phát tạo một instance mới |
| Bài 4 | `Get` → đặt vị trí → bật → bay → `Release` | Tái sử dụng instance cũ |

## Cơ chế và đánh đổi của Object Pool

Object trong pool không bị hủy mà chỉ luân chuyển giữa hai trạng thái đang tồn tại sẵn trong bộ nhớ:

```text
Inactive (nằm trong pool)
      │ Get()
      ▼
   Active (đang bay)
      │ Release()
      ▼
Inactive (nằm trong pool)
```

Pool chuẩn bị sẵn một số bản không hoạt động và tự tạo thêm nếu thiếu (tương tự connection pool hay thread pool). Pool không mặc nhiên nhanh hơn trong mọi trường hợp; lợi ích chính là kiểm soát thời điểm cấp phát và hạn chế GC spike khi tải cao.

Cái giá phải trả gồm hai điểm:

1. **Tốn bộ nhớ thường trực**: 20 viên đạn nằm sẵn trong RAM kể cả lúc không bắn.
2. **Trạng thái không tự sạch**: instance tái sử dụng mang theo toàn bộ dữ liệu của lượt sống trước (vị trí, máu, vận tốc, coroutine đang dở). Mọi thứ cần sạch ở đầu mỗi lượt sống bắt buộc phải reset lại trong `OnEnable`.

**Khi nào nên pool:** object tạo/hủy liên tục theo đợt và cùng cấu trúc (đạn, địch, thiên thạch, hiệu ứng nổ, damage text, `AudioSource` chồng âm, item danh sách UI). Không cần pool các đối tượng duy nhất hoặc xuất hiện rất ít (Player, Camera, GameManager, cửa, rương, boss đơn lẻ).

## Bốn callback của `UnityEngine.Pool.ObjectPool<T>`

Unity cung cấp sẵn `ObjectPool<T>` cho mọi kiểu C#. Để quản lý GameObject, ta truyền bốn callback:

| Callback | Thời điểm chạy | Hành động |
|---|---|---|
| `createFunc` | Pool hết bản rảnh | `Instantiate` prefab |
| `actionOnGet` | Gọi `Get()` | Đặt vị trí rồi bật object |
| `actionOnRelease` | Gọi `Release()` | Tắt object |
| `actionOnDestroy` | Số bản rảnh vượt `maxSize` | `Destroy` |

## Phân tách ba trách nhiệm

| Thành phần | Chịu trách nhiệm | Không chịu trách nhiệm |
|---|---|---|
| `PrefabPool` | Tạo, giữ object rảnh, đặt vị trí trước khi bật | Biết luật sát thương |
| `PooledObject` | Giữ tham chiếu pool; chặn trả trùng | Quyết định lúc hết hạn |
| `Projectile` | Di chuyển và kiểm tra hết `lifetime` | Quản lý danh sách object rảnh |

`Projectile` chỉ gọi `PooledObject.Release()`, không phụ thuộc trực tiếp vào `PrefabPool`. Nhờ đó cùng một prefab vừa dùng được trong pool, vừa kéo tay vào scene để test được.

## Đặt Object Pool trong assembly dùng chung

Pool không thuộc riêng game bắn tàu nên đặt trong `_Common`. Tạo `_Common/Scripts/BillLab.Common.asmdef` tên **BillLab.Common**, rồi thêm reference **BillLab.Common** vào `ShootEmUp.asmdef`. Phụ thuộc chỉ đi một chiều (`ShootEmUp` → `BillLab.Common`) để tránh circular reference và giữ `_Common` tái sử dụng được.

Tạo hai file dưới `_Common/Scripts/Pooling`:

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

Cờ `released` reset trong `OnEnable` giúp chặn lỗi trả một object hai lần trong cùng lượt sống (lưu ý logic sát thương vẫn phải tự chặn trừ máu hai lần riêng). Nhánh `else Destroy` cho phép prefab đặt tay trong scene tự dọn bình thường khi không có pool sở hữu.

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

Ba chi tiết kỹ thuật cần lưu ý trong `PrefabPool`:

- **`Inactive factory`**: nếu `Instantiate` rồi mới gọi `SetActive(false)`, object đã kịp kích hoạt `Awake`/`OnEnable` ngay lúc prewarm (làm chạy nhầm timer hoặc particle). Sinh object dưới một parent đang tắt sẵn đảm bảo bản prewarm hoàn toàn inactive ngay từ đầu.
- **Vòng lặp prewarm tách hai bước**: `defaultCapacity` chỉ cấp phát dung lượng mảng bên trong `ObjectPool<T>`, không tự sinh object. Phải `Get` đủ N bản vào mảng tạm rồi mới `Release` cả N; nếu `Get` và `Release` trong cùng một vòng lặp, pool sẽ trả đi trả lại đúng 1 bản duy nhất.
- **`maxSize`**: giới hạn số bản *rảnh* được giữ lại (phần vượt quá bị `Destroy`), không giới hạn số bản đang active (xem [tài liệu ObjectPool của Unity](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Pool.ObjectPool_1.html)).

Lưu ý nhỏ: `scale ?? prefab.transform.localScale` dùng an toàn cho kiểu nullable struct `Vector3?`, còn với `UnityEngine.Object` vẫn phải kiểm tra `if (pooled == null)` vì object đã bị `Destroy` không phải `null` theo nghĩa C# thuần.

## Cập nhật Projectile và PlayerShooting

Thay toàn bộ `Projectile.cs` bằng bản dưới đây (xóa hẳn `Destroy(gameObject, lifetime)` của bài 3):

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

`despawnTime` tính lại trong `OnEnable` để mỗi lượt tái sử dụng có đủ thời gian sống mới. Kiểm tra hết hạn trong `Update` an toàn vì object inactive sẽ không chạy `Update`.

Trong `PlayerShooting.cs`, đổi field `GameObject projectilePrefab` thành `PrefabPool projectilePool`, và thay `Instantiate(...)` bằng `projectilePool.Get(muzzle.position, muzzle.rotation)`. File đầy đủ nằm trong [gói source bài 4](/downloads/shmup/lesson-04.zip).

## Ráp scene theo 5 bước

1. Mở prefab `Bullet_Player`, kiểm tra đã có đủ Rigidbody 2D, `Projectile` và **`PooledObject`** (nếu `[RequireComponent]` chưa tự thêm lên prefab cũ thì Add Component thủ công):

![Prefab Bullet_Player với component PooledObject](/images/posts/unity-shmup/04/pool_02_prefab-with-pooledobject.webp)

2. Trong Hierarchy, tạo Empty đặt tên `BulletPool`.
3. Gắn `PrefabPool` lên `BulletPool`, điền `Prefab = Bullet_Player`, `Prewarm = 20`, `Max Size = 100`:

![PrefabPool trên BulletPool đã điền đủ ba field](/images/posts/unity-shmup/04/pool_01_bulletpool-inspector.webp)

4. Chọn `Player`, xem `PlayerShooting`: do đổi kiểu field nên ô **Projectile Pool** hiện đang `None`:

![PlayerShooting với ô Projectile Pool chưa nối](/images/posts/unity-shmup/04/pool_03_player-inspector-before-wire.webp)

5. Kéo `BulletPool` từ **Hierarchy** vào ô `Projectile Pool`, xác nhận `Controls` và `Muzzle` vẫn còn nguyên:

![PlayerShooting sau khi nối Projectile Pool](/images/posts/unity-shmup/04/pool_04_player-inspector-after-wire.webp)

## Kiểm tra vòng tái sử dụng

Bấm Play và mở rộng `BulletPool` trong Hierarchy trước khi bắn:

![20 viên đạn inactive nằm dưới BulletPool](/images/posts/unity-shmup/04/pool_05_hierarchy-in-play.webp)

Bên dưới `BulletPool` có 20 `Bullet_Player` màu xám (inactive) cùng một object `Inactive factory`. Khi giữ Space, các dòng lần lượt sáng lên rồi xám lại, tổng số dòng không đổi:

![Bắn liên tục mà số dòng trong Hierarchy không đổi](/images/posts/unity-shmup/04/pool_06_firing.webp)

Kiểm tra thêm ba tình huống:

- Ở 6 phát/giây, pool giữ nguyên 20 bản (cao điểm 11 active / 9 inactive), không tạo thêm bản nào sau `Awake`.
- Bắn, thả phím, chờ quá `lifetime` rồi bắn lại: đạn tái sử dụng phải xuất hiện tại `Muzzle` và bay đủ 2 giây.
- Hạ `Prewarm = 1` rồi chạy thử để xác nhận pool tự mở rộng khi thiếu, sau đó trả lại `20`.

Nếu Console báo exception `already released`, tìm chỗ gọi `Release` thứ hai thay vì tắt `collectionCheck`.

## Cách đo hiệu năng đúng

Mở **Window → Analysis → Profiler** → CPU Usage, theo dõi cột **GC Alloc** khi giữ Space. So sánh scene bài 3 và bài 4 trên cùng thời lượng, tốc độ bắn, cấu hình máy và chỉ bắt đầu ghi sau khi prewarm xong. Đừng lấy số lượng object trong Hierarchy làm thước đo fps; nó chỉ xác nhận pool đang chạy đúng vòng tái sử dụng.

## Mã nguồn chặng này

[Tải script bài 4](/downloads/shmup/lesson-04.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #5](/lab/unity-shmup-05-enemies-collision).
