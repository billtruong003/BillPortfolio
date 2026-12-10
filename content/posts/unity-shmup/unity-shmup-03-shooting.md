---
title: "Shmup #3: Hệ thống bắn đạn với Prefab và Cooldown"
date: "2026-09-16"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-03-shooting
series: "shmup"
order: 3
excerpt: "Tạo prefab đạn, điểm bắn Muzzle, Action Fire và cooldown theo thời gian; quan sát vấn đề Instantiate/Destroy làm nền cho bài 4."
coverImage: "/images/posts/unity-shmup/03/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Tách người bắn khỏi viên đạn

Bài này thêm khả năng bắn đạn cho tàu. Kết quả cuối bài là một chuỗi laser bay liên tục, đồng thời Hierarchy sẽ đầy `Bullet_Player(Clone)` sinh ra rồi bị hủy liên tục, tạo tiền đề trực tiếp cho Object Pool ở bài 4.

![Tàu bắn một tràng laser lên phía trên](/images/posts/unity-shmup/03/shoot_06_firing.webp)

Lưu scene bài 2 thành `SEU_03_Shoot`. Logic được tách thành hai script vì vòng đời khác nhau:

- **`PlayerShooting`**: quyết định *khi nào* và *ở đâu* sinh ra viên đạn.
- **`Projectile`**: quyết định viên đạn *bay thế nào* và *tồn tại bao lâu* độc lập với tàu.

## Dựng Prefab viên đạn

Mọi thực thể sinh ra lúc runtime (đạn, địch, hiệu ứng) đều cần lưu thành Prefab. Sửa trong Prefab Mode sẽ áp dụng cho mọi bản sao; sửa trên instance trong scene chỉ ghi đè riêng bản đó (hiển thị chữ đậm).

1. Tạo Empty tên **Bullet_Player**, gắn Sprite Renderer với sprite laser, Sorting Layer **Projectiles**, chỉnh scale nhỏ hơn tàu.
2. Tạo và gắn script `Projectile` (mục dưới), đặt `Speed = 14`, `Lifetime = 2`.
3. Chỉnh Rigidbody 2D sang **Kinematic**, bật **Interpolate** (sẵn sàng cho va chạm ở bài 5).
4. Kéo `Bullet_Player` từ Hierarchy thả vào folder `Prefabs` để tạo file `.prefab`, sau đó xóa object gốc khỏi Hierarchy.

![Bullet_Player.prefab nằm trong folder Prefabs](/images/posts/unity-shmup/03/shoot_02_prefab-in-project.webp)

Double click vào prefab để mở **Prefab Mode** và kiểm tra cấu hình khuôn:

![Inspector của Bullet_Player trong Prefab Mode](/images/posts/unity-shmup/03/shoot_01_bullet-prefab-inspector.webp)

## Script chuyển động cho viên đạn

Tạo `Scripts/Combat/Projectile.cs`:

**Assets/_ShootEmUp/Scripts/Combat/Projectile.cs**

```csharp
using UnityEngine;

namespace ShootEmUp.Combat
{
    [RequireComponent(typeof(Rigidbody2D))]
    public sealed class Projectile : MonoBehaviour
    {
        [Tooltip("World units per second.")]
        [SerializeField] private float speed = 14f;

        [Tooltip("Seconds before the projectile removes itself, even if it hit nothing. Keeps the scene from filling up.")]
        [SerializeField] private float lifetime = 2f;

        private Rigidbody2D body;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
        }

        private void OnEnable()
        {
            Destroy(gameObject, lifetime);
        }

        private void FixedUpdate()
        {
            body.MovePosition(body.position + (Vector2)transform.up * (speed * Time.fixedDeltaTime));
        }
    }
}
```

- Dùng `transform.up` thay vì `Vector2.up` để đạn bay theo góc xoay của chính nó (bài 5 cần đạn địch bay xuống chỉ việc xoay prefab 180°).
- Hẹn giờ hủy đặt trong `OnEnable` thay vì `Start` để chuẩn bị cho việc bật/tắt object ở bài 4 (`Start` chỉ chạy một lần duy nhất). Lưu ý bài 4 sẽ phải thay `Destroy(gameObject, lifetime)` bằng cơ chế trả về pool, nếu không đạn tái sử dụng sẽ bị xóa giữa chừng.

Kiểm tra nhanh: kéo prefab vào giữa scene, bấm Play xem đạn bay lên và biến mất sau 2 giây, rồi Stop và xóa instance thử.

## Đặt điểm bắn Muzzle

Tạo Empty con của `Player` tên **Muzzle**, Local Position `(0, 1.05, 0)`, Local Rotation `(0, 0, 0)`. Không cần renderer hay collider. Dùng Transform con thay vì hard-code offset trong C# giúp bạn kéo chỉnh vị trí nòng súng trực tiếp trong Scene view hoặc mở rộng sang hai nòng sau này.

## Action Fire và Cooldown theo thời gian

Mở `ShmupControls`, thêm Action **Fire** (Action Type **Button**) vào map **Gameplay** với ba binding: `Space`, chuột trái, và `<Gamepad>/buttonSouth`. Bấm **Save Asset**.

Tạo `Scripts/Player/PlayerShooting.cs`:

**Assets/_ShootEmUp/Scripts/Player/PlayerShooting.cs**

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace ShootEmUp.Player
{
    public sealed class PlayerShooting : MonoBehaviour
    {
        [Tooltip("Input Actions asset that contains the Gameplay/Fire action.")]
        [SerializeField] private InputActionAsset controls;

        [Tooltip("Prefab spawned for every shot. Its 'up' must point in the travel direction.")]
        [SerializeField] private GameObject projectilePrefab;

        [Tooltip("Where the projectile appears. A child Transform at the ship's nose.")]
        [SerializeField] private Transform muzzle;

        [Tooltip("Fire rate while the button is held.")]
        [SerializeField] private float shotsPerSecond = 6f;

        private InputAction fireAction;
        private float nextShotTime;

        private void Awake()
        {
            fireAction = controls.FindAction("Gameplay/Fire", throwIfNotFound: true);
        }

        private void OnEnable()
        {
            fireAction.Enable();
        }

        private void OnDisable()
        {
            fireAction.Disable();
        }

        private void Update()
        {
            if (!fireAction.IsPressed() || Time.time < nextShotTime)
            {
                return;
            }

            Instantiate(projectilePrefab, muzzle.position, muzzle.rotation);
            nextShotTime = Time.time + 1f / shotsPerSecond;
        }
    }
}
```

- `IsPressed()` trả về true suốt lúc giữ nút (nếu muốn bắn từng phát theo từng cú nhấn, đổi sang `WasPressedThisFrame()`).
- Cooldown dùng `Time.time` thay vì đếm frame để tốc độ bắn không phụ thuộc fps (144 fps và 30 fps đều giữ nhịp ~6 phát/giây, dù ở fps rất thấp nhịp bắn vẫn bị làm tròn theo frame). Với `shotsPerSecond = 6`, chu kỳ mục tiêu là `1/6 ≈ 0.167` giây:
  - **t = 0**: bắn ngay nếu đang giữ nút.
  - **0 < t < 0.167**: bỏ qua dù vẫn giữ nút.
  - **t ≥ 0.167**: frame kế tiếp thỏa điều kiện sẽ bắn phát mới.
- Đọc input bắn nằm trong `Update` để nhạy theo từng khung hình, còn di chuyển đạn nằm trong `FixedUpdate` theo nhịp Rigidbody.

## Nối reference cho PlayerShooting

Add Component `PlayerShooting` lên `Player`:

![PlayerShooting với ba ô chưa nối](/images/posts/unity-shmup/03/shoot_03_player-inspector-before-wire.webp)

| Field | Nguồn kéo | Giá trị |
|---|---|---|
| Controls | Project window | ShmupControls |
| Projectile Prefab | Project window | Bullet_Player.prefab |
| Muzzle | Hierarchy | Player/Muzzle |
| Shots Per Second | Nhập tay | 6 |

`Controls` và `Projectile Prefab` là asset nên kéo từ Project; `Muzzle` kiểu `Transform` nên bắt buộc kéo từ Hierarchy.

![PlayerShooting sau khi nối đủ ba reference](/images/posts/unity-shmup/03/shoot_04_player-inspector-after-wire.webp)

## Kiểm tra và quan sát Hierarchy

Bấm Play, vừa di chuyển vừa giữ Fire. Đạn phải sinh tại mũi tàu, bay độc lập không dính theo tàu, ngừng sinh khi thả phím và tự xóa sau 2 giây.

Mở rộng Hierarchy lúc đang giữ Space:

![Hàng loạt Bullet_Player(Clone) trong Hierarchy lúc Play](/images/posts/unity-shmup/03/shoot_05_hierarchy-clones-in-play.webp)

Số đạn sống đồng thời xấp xỉ `shotsPerSecond × lifetime ≈ 12` viên. Mỗi lần tạo là một lần `Instantiate` cấp phát bộ nhớ, mỗi lần biến mất là một lần `Destroy` sinh rác cho Garbage Collector. Với 12 viên bạn chưa thấy giật, nhưng tới bài 7 khi màn hình có hàng chục địch và đạn cùng lúc, chi phí này sẽ bộc lộ rõ. Bài 4 sẽ thay toàn bộ vòng đời này bằng Object Pool.

## Mã nguồn chặng này

[Tải script bài 3](/downloads/shmup/lesson-03.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #4](/lab/unity-shmup-04-object-pool).
