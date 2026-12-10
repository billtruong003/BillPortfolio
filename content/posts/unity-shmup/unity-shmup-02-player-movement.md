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

Chào anh em, tiếp nối bài trước nhé! Màn hình đã có tàu và nền sao trôi đẹp rồi, hôm nay tụi mình gắn Input System và Rigidbody2D để lái tàu mượt và chặn mép màn hình.

## Luồng dữ liệu từ input tới vị trí

Input System tách thiết bị khỏi gameplay theo chuỗi: `Thiết bị` → `Binding` → `Move Action` → `Vector2` → `Rigidbody2D.MovePosition`. Code chỉ đọc `Vector2` từ `Move` nên bàn phím hay gamepad chạy chung một đoạn xử lý.

Lưu scene bài 1 thành `SEU_02_PlayerMove` nha. Cuối bài, WASD, mũi tên và left stick đều lái được tàu và dừng gọn ngay mép khung.

## Tạo Input Action Move

Trong `_ShootEmUp/Input`, chọn Create → Input Actions, đặt tên **ShmupControls**. Tạo Action Map **Gameplay**, thêm Action **Move** (Action Type **Value**, Control Type **Vector2**).

Thêm ba binding rồi **nhớ bấm Save Asset** (cực dễ quên nút này nhé):

- Up/Down/Left/Right Composite cho WASD (chế độ **Digital Normalized**).
- Composite tương tự cho bốn phím mũi tên.
- `<Gamepad>/leftStick`.

![Ba cột map, action và binding trong Input Actions editor](/images/posts/unity-shmup/02/move_01_input-actions-editor.webp)

Chế độ **Digital Normalized** sẽ chuẩn hóa vector về độ dài 1, nhờ vậy khi bấm chéo (W + D) tàu không bị chạy nhanh hơn đi thẳng `√2 ≈ 1.41` lần. Còn Action `Fire` thì để bài 3 mình thêm sau; Control Schemes cũng chưa cần đụng tới.

## Thêm reference Input System vào asmdef

Chọn `ShootEmUp.asmdef`, kéo xuống mục **Assembly Definition References**, bấm `+`, chọn **Unity.InputSystem** rồi bấm Apply.

![Unity.InputSystem trong danh sách reference của ShootEmUp.asmdef](/images/posts/unity-shmup/02/move_02_asmdef-inspector.webp)

Nếu quên bước này, Console sẽ báo ngay `namespace UnityEngine.InputSystem could not be found` dù anh em đã cài package xong xuôi rồi. Mới dùng `asmdef` lần đầu hay bị dính chỗ này lắm.

## Đọc input ở Update, di chuyển ở FixedUpdate

Tạo file `Scripts/Player/PlayerMovement.cs`:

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

`Update` chạy theo từng frame, `FixedUpdate` chạy theo nhịp physics cố định. Tụi mình đọc input trong `Update` lưu vào `moveInput`, rồi mới gọi `body.MovePosition` ở `FixedUpdate`:

- Đọc input trong `FixedUpdate` dễ sót cú bấm nhanh lọt giữa hai bước physics.
- Gọi `MovePosition` trong `Update` làm lệch đồng bộ physics, kéo lỗi va chạm ở bài 5.

## Tính biên di chuyển cho tâm tàu

Camera có nửa rộng `4.5`, nửa cao `8`. Kẹp tâm tàu sát biên camera sẽ làm nửa thân tàu lòi ra ngoài, nên biên hợp lệ phải trừ đi `edgePadding` (nửa kích thước tàu).

Tàu rộng `2.4`, cao `2` units nên `edgePadding = (1.2, 1)` kẹp tâm trong X ∈ `[−3.3, 3.3]`, Y ∈ `[−7, 7]`. Sprite khác thì đo lại nửa kích thước thật rồi điền vào nha.

Gọi `CacheCameraBounds` mỗi bước physics để tỉ lệ khung đổi giữa chừng vẫn chuẩn (camera không xoay; hiệu ứng rung bài 10 sẽ gắn trên object con nên không lệch biên).

## Gắn component và nối reference

Chọn `Player`, Add Component `PlayerMovement`. `[RequireComponent]` tự gắn **Rigidbody 2D**; đặt **Body Type = Kinematic** (code tự lái, không chịu trọng lực) và **Interpolate = Interpolate** (mượt hơn ở fps cao).

![PlayerMovement với ô Controls chưa nối](/images/posts/unity-shmup/02/move_03_player-inspector-before-wire.webp)

Kéo asset `ShmupControls` từ **Project window** vào ô `Controls`, đặt `Speed = 8` và `Edge Padding` theo kích thước tàu.

![PlayerMovement sau khi nối Controls](/images/posts/unity-shmup/02/move_04_player-inspector-after-wire.webp)

## Kiểm tra theo từng đầu vào

Bấm Play, nhớ click chuột một cái vào Game view để lấy focus rồi test qua bảng này nha:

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

Nếu bấm phím mà tàu vẫn đứng im, anh em rà nhanh theo đúng 4 nguyên nhân quen thuộc này:

1. **Game view chưa có focus**: bấm Play xong nhớ click chuột vào cửa sổ Game view.
2. **Quên Save Asset**: cửa sổ Input Actions không tự lưu binding mới tạo đâu.
3. **Ô `Controls` đang để None**: chưa kéo asset `ShmupControls` vào Inspector.
4. **Gõ sai tên Action**: `FindAction("Gameplay/Move")` phân biệt chữ hoa chữ thường cả tên Map lẫn Action nhé.

Nếu Console báo lỗi input backend, vào check lại **Project Settings → Player → Active Input Handling**:

![Active Input Handling trong Player Settings](/images/posts/unity-shmup/02/move_06_input-system-settings.webp)

Nếu tàu chạy được mà bị cắt ở mép, tăng `Edge Padding` lên. À, nhớ bẫy kinh điển của Unity: mọi thông số `Speed` chỉnh lúc đang Play Mode sẽ bị hoàn tác sạch khi bấm Stop nha.

## Mã nguồn chặng này

[Tải script bài 2](/downloads/shmup/lesson-02.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Tàu đã bay mượt trong khung rồi, sang bài 3 gắn súng bắn đạn nhé: [Shmup #3](/lab/unity-shmup-03-shooting).
