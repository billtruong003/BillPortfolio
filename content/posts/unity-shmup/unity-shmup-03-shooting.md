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

Chào mọi người, tàu bay mượt rồi, sang bài này tụi mình gắn súng để bắn đạn nha.

## Tách người bắn khỏi viên đạn

Cuối bài, tàu sẽ bắn chuỗi laser liên tục và Hierarchy sẽ đầy `Bullet_Player(Clone)` sinh ra rồi bị xóa liên hồi, làm nền trực tiếp cho Object Pool ở bài 4 nhé.

![Tàu bắn một tràng laser lên phía trên](/images/posts/unity-shmup/03/shoot_06_firing.webp)

Lưu scene bài 2 thành `SEU_03_Shoot`. Phần bắn tách làm hai script vì vòng đời khác nhau:

- **`PlayerShooting`**: quyết định *khi nào* và *ở đâu* bắn ra viên đạn.
- **`Projectile`**: lo viên đạn *bay thế nào* và *sống bao lâu* độc lập với tàu.

## Dựng Prefab viên đạn

Mọi thứ sinh ra lúc runtime (đạn, địch, hiệu ứng) đều lưu thành Prefab. Sửa trong Prefab Mode áp dụng cho mọi bản sao; sửa trên instance ngoài scene chỉ ghi đè riêng bản đó (chữ in đậm).

1. Tạo Empty **Bullet_Player**, gắn Sprite Renderer với sprite laser, Sorting Layer **Projectiles**, chỉnh scale nhỏ hơn tàu.
2. Tạo và gắn `Projectile` (mục dưới), đặt `Speed = 14`, `Lifetime = 2`.
3. Đặt Rigidbody 2D sang **Kinematic**, bật **Interpolate** (chờ sẵn cho va chạm bài 5).
4. Kéo `Bullet_Player` thả vào folder `Prefabs` thành `.prefab`, rồi xóa object gốc khỏi Hierarchy nha.

![Bullet_Player.prefab nằm trong folder Prefabs](/images/posts/unity-shmup/03/shoot_02_prefab-in-project.webp)

Double click vào prefab để mở **Prefab Mode** và kiểm tra lại cấu hình khuôn cho chắc:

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

- Dùng `transform.up` thay vì `Vector2.up` để đạn bay theo góc xoay của nó (đạn địch bay xuống chỉ việc xoay prefab 180°).
- Đặt hẹn giờ hủy trong `OnEnable` thay vì `Start` để đón đầu bài 4 (`Start` chỉ chạy một lần). Sang bài 4 nhớ bỏ hẳn `Destroy(gameObject, lifetime)` thay bằng trả về pool, không là đạn tái sử dụng tự biến mất giữa chừng.

Test nhanh: kéo prefab ra giữa scene, bấm Play xem đạn bay lên rồi biến mất sau 2 giây, xong Stop và xóa instance thử nhé.

## Đặt điểm bắn Muzzle

Tạo Empty con của `Player` tên **Muzzle**, Local Position `(0, 1.05, 0)`, Local Rotation `(0, 0, 0)`, không cần renderer hay collider. Dùng Transform con thay vì hard-code offset giúp kéo chỉnh đầu nòng trong Scene view rất tiện, sau mở rộng hai nòng cũng dễ.

## Action Fire và Cooldown theo thời gian

Mở `ShmupControls`, thêm Action **Fire** (Action Type **Button**) vào map **Gameplay** với `Space`, chuột trái và `<Gamepad>/buttonSouth`. Lại nhắc nhẹ: nhớ **Save Asset** nha!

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

- `IsPressed()` trả về true liên tục suốt lúc giữ phím (nếu anh em muốn bấm từng cái bắn từng phát thì đổi qua `WasPressedThisFrame()`).
- Cooldown tính bằng `Time.time` chứ không đếm frame, để tốc độ bắn không bị phụ thuộc fps (máy 144 fps hay 30 fps đều giữ nhịp khoảng 6 phát/giây, dù fps quá thấp thì vẫn có chút làm tròn theo frame). Với `shotsPerSecond = 6`, chu kỳ mỗi phát là `1/6 ≈ 0.167` giây:
  - **t = 0**: bắn ngay lập tức nếu đang giữ nút.
  - **0 < t < 0.167**: bỏ qua kể cả khi vẫn đang giữ nút.
  - **t ≥ 0.167**: frame tiếp theo thỏa điều kiện sẽ bắn phát kế tiếp.
- Đọc input bắn đặt trong `Update` cho nhạy theo từng khung hình, còn di chuyển viên đạn nằm trong `FixedUpdate` để khớp nhịp Rigidbody.

## Nối reference cho PlayerShooting

Add Component `PlayerShooting` lên `Player`:

![PlayerShooting với ba ô chưa nối](/images/posts/unity-shmup/03/shoot_03_player-inspector-before-wire.webp)

| Field | Nguồn kéo | Giá trị |
|---|---|---|
| Controls | Project window | ShmupControls |
| Projectile Prefab | Project window | Bullet_Player.prefab |
| Muzzle | Hierarchy | Player/Muzzle |
| Shots Per Second | Nhập tay | 6 |

`Controls` và `Projectile Prefab` là asset nên kéo từ Project; riêng `Muzzle` có kiểu `Transform` trong scene nên bắt buộc kéo từ Hierarchy nhé.

![PlayerShooting sau khi nối đủ ba reference](/images/posts/unity-shmup/03/shoot_04_player-inspector-after-wire.webp)

## Kiểm tra và quan sát Hierarchy

Bấm Play, vừa lái tàu vừa giữ phím bắn. Đạn phải xuất phát ngay mũi tàu, bay thẳng độc lập chứ không dính lây theo hướng tàu rẽ, thả phím là ngừng bắn và tự biến mất sau 2 giây.

Bây giờ anh em mở rộng cột Hierarchy ra trong lúc đang giữ Space xem thử nhé:

![Hàng loạt Bullet_Player(Clone) trong Hierarchy lúc Play](/images/posts/unity-shmup/03/shoot_05_hierarchy-clones-in-play.webp)

Số đạn tồn tại cùng lúc khoảng `shotsPerSecond × lifetime ≈ 12` viên. Mỗi phát là một lần `Instantiate` cấp phát bộ nhớ, mỗi lần hết hạn là một lần `Destroy` xả rác cho Garbage Collector. Mới 12 viên thì máy chạy êm ru, nhưng tới bài 7 khi địch và đạn phủ kín màn hình, chi phí này sẽ lộ rõ thành khựng frame. Bài 4 sẽ thay toàn bộ bằng Object Pool.

## Mã nguồn chặng này

[Tải script bài 3](/downloads/shmup/lesson-03.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Hẹn gặp anh em ở bài 4 để dọn sạch đống `Clone` này bằng Object Pool nha: [Shmup #4](/lab/unity-shmup-04-object-pool).
