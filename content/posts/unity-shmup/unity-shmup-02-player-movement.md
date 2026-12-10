---
title: "Shmup #2: Điều khiển tàu bằng Input System và Rigidbody2D"
date: "2026-09-15"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-02-player-movement
series: "shmup"
order: 2
excerpt: "Cấu hình Input Actions, tham chiếu asmdef, di chuyển Rigidbody2D Kinematic trong FixedUpdate và kẹp tọa độ tàu trong biên camera."
coverImage: "/images/posts/unity-shmup/02/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Luồng dữ liệu từ input tới vị trí

Input System tách thiết bị khỏi logic gameplay theo chuỗi: `Thiết bị` → `Binding` → `Move Action` → `Vector2` → `Rigidbody2D.MovePosition`. Code chỉ đọc `Vector2` từ Action `Move` nên bàn phím hay gamepad chạy chung một đoạn xử lý.

Mở scene bài 1 và lưu thành `SEU_02_PlayerMove`. Cuối bài, WASD, phím mũi tên và left stick đều lái được tàu, đồng thời tàu dừng lại ngay mép màn hình.

## Tạo Input Action Move

Trong `_ShootEmUp/Input`, chọn Create → Input Actions, đặt tên **ShmupControls**. Tạo Action Map **Gameplay**, thêm Action **Move** với Action Type **Value**, Control Type **Vector2**.

Thêm ba binding rồi bấm **Save Asset**:

- Up/Down/Left/Right Composite cho WASD (chế độ **Digital Normalized**).
- Composite tương tự cho bốn phím mũi tên.
- `<Gamepad>/leftStick`.

![Ba cột map, action và binding trong Input Actions editor](/images/posts/unity-shmup/02/move_01_input-actions-editor.webp)

Chế độ **Digital Normalized** chuẩn hóa vector về độ dài 1 để bấm chéo (W + D) không nhanh hơn đi thẳng `√2 ≈ 1.41` lần. `Fire` sẽ thêm ở bài 3; Control Schemes chưa cần dùng.

## Thêm reference Input System vào asmdef

Chọn `ShootEmUp.asmdef`, trong mục **Assembly Definition References** bấm `+`, thêm **Unity.InputSystem** và bấm Apply.

![Unity.InputSystem trong danh sách reference của ShootEmUp.asmdef](/images/posts/unity-shmup/02/move_02_asmdef-inspector.webp)

Nếu quên bước này, Console báo `namespace UnityEngine.InputSystem could not be found` dù package đã cài xong.

## Đọc input ở Update, di chuyển ở FixedUpdate

Tạo `Scripts/Player/PlayerMovement.cs`:

**Assets/_ShootEmUp/Scripts/Player/PlayerMovement.cs**

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace ShootEmUp.Player
{
    [RequireComponent(typeof(Rigidbody2D))]
    public sealed class PlayerMovement : MonoBehaviour
    {
        [Tooltip("Input Actions asset that contains the Gameplay/Move action.")]
        [SerializeField] private InputActionAsset controls;

        [Tooltip("World units per second at full stick / key press.")]
        [SerializeField] private float speed = 8f;

        [Tooltip("Keep this much distance (world units) between the ship pivot and the screen edge.")]
        [SerializeField] private Vector2 edgePadding = new Vector2(1.2f, 1f);

        private Rigidbody2D body;
        private InputAction moveAction;
        private Vector2 moveInput;
        private Vector2 minBounds;
        private Vector2 maxBounds;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            moveAction = controls.FindAction("Gameplay/Move", throwIfNotFound: true);
            CacheCameraBounds();
        }

        private void OnEnable()
        {
            moveAction.Enable();
        }

        private void OnDisable()
        {
            moveAction.Disable();
        }

        private void Update()
        {
            moveInput = moveAction.ReadValue<Vector2>();
        }

        private void FixedUpdate()
        {
            CacheCameraBounds();
            var target = body.position + moveInput * (speed * Time.fixedDeltaTime);
            target.x = Mathf.Clamp(target.x, minBounds.x, maxBounds.x);
            target.y = Mathf.Clamp(target.y, minBounds.y, maxBounds.y);
            body.MovePosition(target);
        }

        private void CacheCameraBounds()
        {
            var cam = Camera.main;
            var halfHeight = cam.orthographicSize;
            var halfWidth = halfHeight * cam.aspect;
            var center = (Vector2)cam.transform.position;

            minBounds = center - new Vector2(halfWidth, halfHeight) + edgePadding;
            maxBounds = center + new Vector2(halfWidth, halfHeight) - edgePadding;
        }
    }
}
```

`Update` chạy theo từng frame còn `FixedUpdate` chạy theo nhịp physics cố định. Ta đọc input trong `Update` và lưu vào `moveInput`, sau đó mới gọi `body.MovePosition` trong `FixedUpdate`:

- Đọc input thẳng trong `FixedUpdate` dễ bỏ lọt cú bấm nhanh nằm giữa hai bước physics.
- Gọi `MovePosition` trong `Update` làm lệch đồng bộ physics, dẫn tới sai va chạm ở bài 5.

## Tính biên di chuyển cho tâm tàu

Camera có nửa chiều rộng `4.5` và nửa chiều cao `8`. Nếu kẹp tâm tàu theo đúng biên camera, nửa thân tàu sẽ lòi ra ngoài màn hình. Do đó biên hợp lệ phải trừ đi `edgePadding` (nửa kích thước tàu).

Với tàu rộng `2.4` và cao `2` units, `edgePadding = (1.2, 1)` giới hạn tâm tàu trong X ∈ `[−3.3, 3.3]` và Y ∈ `[−7, 7]`. Nếu dùng sprite hoặc scale khác, đo lại nửa kích thước thật rồi điền vào.

`CacheCameraBounds` gọi mỗi bước physics để tỉ lệ khung hình thay đổi giữa chừng vẫn tính đúng biên (giả định camera orthographic không xoay; hiệu ứng rung ở bài 10 sẽ gắn trên object con để không làm lệch biên).

## Gắn component và nối reference

Chọn `Player` và Add Component `PlayerMovement`. `[RequireComponent]` tự thêm **Rigidbody 2D**; đặt **Body Type = Kinematic** (code tự điều khiển vị trí, không chịu trọng lực) và **Interpolate = Interpolate** (làm mượt hình giữa hai bước physics ở fps cao).

![PlayerMovement với ô Controls chưa nối](/images/posts/unity-shmup/02/move_03_player-inspector-before-wire.webp)

Kéo asset `ShmupControls` từ **Project window** vào ô `Controls`, đặt `Speed = 8` và `Edge Padding` theo kích thước tàu.

![PlayerMovement sau khi nối Controls](/images/posts/unity-shmup/02/move_04_player-inspector-after-wire.webp)

## Kiểm tra theo từng đầu vào

Bấm Play, click vào Game view để lấy focus rồi kiểm tra bảng sau:

| Thao tác | Vector2 mong đợi | Hành vi của tàu |
|---|---|---|
| Không bấm gì | (0, 0) | Đứng yên |
| D | (1, 0) | Chạy sang phải |
| W | (0, 1) | Đi lên |
| W + D | Vector chéo độ dài 1 | Đi chéo bằng tốc độ đi thẳng |
| Stick nghiêng nhẹ | Độ dài < 1 | Chạy chậm hơn nghiêng hết |
| Đẩy tới bốn mép | Bị `Clamp` chặn | Dừng sát mép, không nhô ra ngoài |

![Tàu di chuyển trong khung](/images/posts/unity-shmup/02/move_05_movement.webp)

## Khắc phục lỗi không di chuyển

Kiểm tra theo thứ tự bốn nguyên nhân phổ biến:

1. **Game view chưa có focus**: click chuột vào Game view sau khi bấm Play.
2. **Chưa Save Asset**: Input Actions editor không tự lưu binding mới tạo.
3. **Ô `Controls` đang None**: chưa kéo asset `ShmupControls` vào Inspector.
4. **Sai tên Action**: `FindAction("Gameplay/Move")` phân biệt hoa thường cả tên Map lẫn Action.

Nếu Console báo lỗi input backend, kiểm tra **Project Settings → Player → Active Input Handling**:

![Active Input Handling trong Player Settings](/images/posts/unity-shmup/02/move_06_input-system-settings.webp)

Nếu tàu chạy được nhưng bị cắt hình ở mép, tăng `Edge Padding` cho khớp nửa kích thước sprite. Lưu ý mọi chỉnh sửa `Speed` trong Play Mode sẽ bị hoàn tác khi Stop.

## Mã nguồn chặng này

[Tải script bài 2](/downloads/shmup/lesson-02.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #3](/lab/unity-shmup-03-shooting).
