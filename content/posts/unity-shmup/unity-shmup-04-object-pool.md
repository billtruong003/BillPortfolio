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

Hello anh em! Cuối bài 3 ai nhìn Hierarchy lúc giữ phím bắn chắc đã thấy một rừng `Bullet_Player(Clone)` mọc rồi xóa liên tục. Hôm nay tụi mình xử lý dứt điểm bằng Object Pool, làm gọn để dùng lại luôn cho địch, pickup và vụ nổ nhé.

## 360 lần Instantiate mỗi phút

Ở nhịp 6 phát/giây, giữ nút bắn một phút tạo ra 360 lần `Instantiate` và 360 lần `Destroy`. Mỗi lần `Instantiate` cấp phát GameObject, từng component rồi copy prefab; còn `Destroy` xả rác cho Garbage Collector, dễ làm game khựng frame khi GC chạy.

Bài này giữ nguyên cảm giác bắn, chỉ đổi vòng đời viên đạn. Lưu scene bài 3 thành `SEU_04_Pool` nha.

| Phiên bản | Vòng đời viên đạn | Kết quả |
|---|---|---|
| Bài 3 | `Instantiate` → bay → `Destroy` | Mỗi phát tạo một instance mới |
| Bài 4 | `Get` → đặt vị trí → bật → bay → `Release` | Tái sử dụng instance cũ |

## Cơ chế và đánh đổi của Object Pool

Thay vì tạo mới rồi đập bỏ, object trong pool cứ luân chuyển qua lại giữa hai trạng thái có sẵn trong bộ nhớ:

```text
Inactive (nằm trong pool)
      │ Get()
      ▼
   Active (đang bay)
      │ Release()
      ▼
Inactive (nằm trong pool)
```

Pool tạo sẵn một số bản tắt và sinh thêm nếu thiếu (như connection pool hay thread pool). Nói thật cho khỏi thần thánh hóa: pool không tự làm nhanh mọi thứ, lợi nhất là kiểm soát thời điểm cấp phát và hạn chế GC spike lúc tải cao.

Đánh đổi gồm hai điểm:

1. **Tốn RAM thường trực**: 20 viên đạn nằm sẵn trong bộ nhớ kể cả khi không bắn.
2. **Trạng thái không tự sạch**: instance tái sử dụng mang nguyên dữ liệu lượt trước (vị trí, máu, vận tốc, coroutine dở). Lỗi kinh điển nhất khi dùng pool là quên reset trong `OnEnable`, anh em nhớ cẩn thận nha.

**Khi nào nên pool:** object tạo/hủy liên tục theo đợt và giống cấu trúc (đạn, địch, thiên thạch, vụ nổ, damage text, `AudioSource`, item UI). Không cần pool thứ duy nhất hay ít gặp (Player, Camera, GameManager, cửa, rương, boss đơn lẻ).

## Bốn callback của `UnityEngine.Pool.ObjectPool<T>`

Unity có sẵn `ObjectPool<T>` cho mọi kiểu C#, không cần tự viết hàng đợi. Quản lý GameObject chỉ cần truyền bốn callback:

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

`Projectile` chỉ gọi `PooledObject.Release()`, không dính trực tiếp `PrefabPool`. Nhờ vậy một prefab vừa chạy pool được, vừa kéo tay ra scene test ngon lành.

## Đặt Object Pool trong assembly dùng chung

Pool là đồ dùng chung nhiều game nên đặt trong `_Common`. Tạo `_Common/Scripts/BillLab.Common.asmdef` tên **BillLab.Common**, rồi thêm reference **BillLab.Common** vào `ShootEmUp.asmdef`. Phụ thuộc một chiều (`ShootEmUp` → `BillLab.Common`) giúp tránh circular reference và dễ bê `_Common` sang dự án khác.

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

Cờ `released` reset trong `OnEnable` giúp chặn lỗi trả một object hai lần trong cùng lượt sống (lưu ý logic sát thương vẫn phải tự chặn trừ máu trùng riêng nhé). Còn nhánh `else Destroy` rất tiện khi bạn kéo tay prefab vào scene test mà không có pool đứng sau.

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

Ba chi tiết kỹ thuật đáng chú ý trong `PrefabPool`:

- **`Inactive factory`**: `Instantiate` xong mới `SetActive(false)` thì object đã kịp chạy `Awake`/`OnEnable` ngay lúc prewarm. Sinh dưới parent đang tắt sẵn giúp bản prewarm im lìm ngay từ đầu.
- **Prewarm hai bước**: `defaultCapacity` chỉ cấp phát mảng trong `ObjectPool<T>`, không tự tạo object. Phải `Get` đủ N bản vào mảng tạm rồi mới `Release` cả N; `Get` rồi `Release` ngay trong một vòng là pool cứ xoay đi xoay lại đúng 1 bản nha.
- **`maxSize`**: chỉ giới hạn số bản *rảnh* giữ lại (vượt quá thì `Destroy`), không giới hạn bản active (xem [tài liệu ObjectPool của Unity](https://docs.unity3d.com/6000.0/Documentation/ScriptReference/Pool.ObjectPool_1.html)).

Lưu ý nhỏ: `scale ?? prefab.transform.localScale` an toàn vì `Vector3?` là struct nullable, còn với `UnityEngine.Object` vẫn phải dùng `if (pooled == null)` vì object đã `Destroy` không phải `null` theo nghĩa C# thuần.

## Cập nhật Projectile và PlayerShooting

Thay toàn bộ `Projectile.cs` bằng bản dưới đây (nhớ xóa `Destroy(gameObject, lifetime)` của bài 3 nhé):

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

`despawnTime` được tính mới lại trong `OnEnable` để lần tái sử dụng nào cũng có trọn thời gian bay. Kiểm tra hết hạn trong `Update` rất an toàn vì object khi tắt đi sẽ không chạy `Update` nữa.

Sang `PlayerShooting.cs`, anh em đổi field `GameObject projectilePrefab` thành `PrefabPool projectilePool`, rồi thay `Instantiate(...)` bằng `projectilePool.Get(muzzle.position, muzzle.rotation)`. File hoàn chỉnh đã có sẵn trong [gói source bài 4](/downloads/shmup/lesson-04.zip).

## Ráp scene theo 5 bước

1. Mở prefab `Bullet_Player`, kiểm tra đã có đủ Rigidbody 2D, `Projectile` và **`PooledObject`** chưa (lỡ `[RequireComponent]` chưa tự gắn lên prefab cũ thì bạn Add Component bằng tay nha):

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

Bên dưới `BulletPool` giờ có sẵn 20 `Bullet_Player` màu xám (inactive) kèm một object `Inactive factory`. Thử giữ Space mà xem: mấy dòng đó lần lượt sáng lên rồi xám lại, tổng số dòng đứng im không hề phình ra nữa:

![Bắn liên tục mà số dòng trong Hierarchy không đổi](/images/posts/unity-shmup/04/pool_06_firing.webp)

Test thêm ba tình huống này cho chắc nhé:

- Ở 6 phát/giây, pool giữ nguyên 20 bản (cao điểm 11 active / 9 inactive), không tạo thêm sau `Awake`.
- Bắn, thả phím, chờ quá `lifetime` rồi bắn lại: đạn tái sử dụng xuất hiện đúng tại `Muzzle` và bay đủ 2 giây.
- Hạ `Prewarm = 1` chạy thử để thấy pool tự mở rộng khi thiếu, xong trả lại `20`.

Gặp exception `already released`, đừng tắt `collectionCheck` nha, cứ tìm đúng chỗ gọi `Release` lần hai để sửa.

## Cách đo hiệu năng đúng

Mở **Window → Analysis → Profiler** → CPU Usage, soi cột **GC Alloc** khi giữ Space. So sánh bài 3 và bài 4 trên cùng thời lượng, tốc độ bắn và đo sau khi prewarm xong. Hierarchy chỉ xác nhận pool xoay vòng đúng, không phải thước đo fps.

## Mã nguồn chặng này

[Tải script bài 4](/downloads/shmup/lesson-04.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Hệ bắn đã gọn sạch rồi, sang bài 5 thả địch vào bắn nhau thật sự nha: [Shmup #5](/lab/unity-shmup-05-enemies-collision).
