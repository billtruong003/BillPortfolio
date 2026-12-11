---
title: "Platformer #2: Chạy, và vì sao Rigidbody để Dynamic"
date: "2026-09-28"
lang: vi
translationKey: unity-platformer-02-run
series: "platformer"
order: 2
excerpt: "Đưa nhân vật vào phòng, để vật lý lo trọng lực và va chạm, còn code chỉ lo vận tốc ngang. Tăng tốc 0.12 s, dừng 0.08 s, nhả phím trượt thêm 0.27 unit, tất cả đo được."
coverImage: "/images/posts/unity-platformer/02/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Rigidbody2D", "Input System", "Tutorial"]
published: true
featured: false
---

Phòng 64 × 36 có rồi, collider cũng liền mạch rồi. Sang bài 2, anh em mình thả nhân vật vào phòng và cho chạy trái phải bằng cả bàn phím lẫn tay cầm, nhưng không chỉnh cảm tính mà chốt số đo rõ ràng: tăng tốc tới `9 unit/s` trong `0.12 s`, nhả phím dừng hẳn trong `0.08 s` và chỉ trượt thêm `0.27 unit`.

![Nhân vật đứng trên sàn của căn phòng](/images/posts/unity-platformer/02/player-in-room.webp)

## Input Actions: Move và Jump

Khai báo luôn cả hai action cần cho cả series trong `Assets/_Platformer/Input`. Tạo **Input Actions** tên `PlatformerControls`, thêm Action Map `Gameplay` gồm:

- `Move` (`Value`, `Vector 2`): thêm hai **Up/Down/Left/Right Composite** (một cho WASD, một cho 4 phím mũi tên), thêm `Left Stick [Gamepad]` và `D-Pad [Gamepad]`.
- `Jump` (`Button`): `Space [Keyboard]` và `Button South [Gamepad]`, khai báo sẵn cho bài 3.

![Input Actions Editor: map Gameplay, action Move với WASD, Arrows, Left Stick, D-Pad và action Jump với Space, Button South](/images/posts/unity-platformer/02/input-actions.webp)

Bấm **Save Asset** trước khi đóng. Để `Move` là `Vector 2` dù nhân vật chỉ chạy ngang vì stick và D-pad vốn trả về vector 2 chiều; một action duy nhất đọc gọn cả bàn phím lẫn tay cầm, còn code chỉ lấy trục `x`.

## Layer vật lý và Sorting Layer

Mở **Edit > Project Settings > Tags and Layers**: thêm User Layer `Player` (cạnh `Ground` từ bài 1) và thêm Sorting Layer `Player` nằm dưới `Default`.

![Tags and Layers: Sorting Layers có Player, Layers có Player và Ground](/images/posts/unity-platformer/02/tags-layers.webp)

Hai hệ này hoàn toàn độc lập dù trùng tên: Layer vật lý phục vụ physics và camera, còn Sorting Layer quyết định thứ tự vẽ (nằm dưới trong danh sách vẽ sau nên đè lên trên). Đặt `Player` dưới `Default` (sorting layer của tilemap) đảm bảo nhân vật luôn nổi trên gạch.

## Dựng Physics cho Player trước khi viết code

Kéo `Idle_0` vào scene, đổi tên thành `Player`, đặt Position `(5, 6, 0)` (lơ lửng trên sàn 4 unit), gán Layer `Player` và Sorting Layer `Player`.

### Rigidbody 2D

| Dòng | Giá trị | Lý do |
|---|---|---|
| Body Type | Dynamic | Physics lo trọng lực và va chạm |
| Material | `PM_NoFriction` | Ma sát = 0, tránh dính tường khi nhảy (bài 4) |
| Gravity Scale | 4 | Số tạm, bài 3 thay bằng trọng lực tính từ độ cao nhảy |
| Collision Detection | Continuous | Tránh rơi nhanh xuyên sàn mỏng |
| Interpolate | Interpolate | Nội suy vị trí giữa các bước physics cho camera bài 5 |
| Constraints > Freeze Rotation | Z | Không cho nhân vật bị lật khi vấp góc |

Tạo `PM_NoFriction` bằng **Create > 2D > Physics Material 2D**, đặt `Friction = 0` và `Bounciness = 0`, rồi kéo vào ô Material. Vì vận tốc ngang do code mình kiểm soát hoàn toàn nên ma sát trên sàn không giúp ích gì; ngược lại, cứ để ma sát lớn hơn 0 là tới bài 4 lúc ép phím nhảy sát vách, nhân vật sẽ dính cứng lên tường rất khó chịu.

### Box Collider 2D theo thân nhân vật

Thêm **Box Collider 2D**, Unity mặc định tự khớp theo cả ô sprite `2 × 2` (32 × 32 px), trong khi phần thân vẽ thật chỉ rộng 23 px và cao 28 px. Để nguyên `2 × 2` là nhân vật bị chặn bởi một bức tường vô hình dù hình vẽ còn cách tường gần 0.3 unit.

![Bên trái collider tự khớp 2 x 2 rộng hơn thân nhân vật nhiều, bên phải collider 1.2 x 1.7 ôm sát thân; hộp vàng mỏng dưới chân là hộp dò đất](/images/posts/unity-platformer/02/collider-autofit-vs-body.webp)

Chỉnh **Size** thành `1.2 × 1.7` và **Offset** thành `(0, 0.85)`. Nhờ pivot đặt ở chân (bài 0), Offset Y bằng đúng nửa chiều cao nên đáy collider nằm đúng tại chân (`y = 0`). Bề rộng `1.2` hẹp hơn thân `1.44` một chút để hai cánh tay chìa ra hai bên không vướng mép bệ lúc nhảy lên.

![Inspector của Player: Rigidbody 2D Dynamic với PM_NoFriction, Gravity Scale 4, Continuous, Interpolate, Freeze Rotation Z; Box Collider 2D offset 0 0.85, size 1.2 1.7](/images/posts/unity-platformer/02/player-physics-inspector.webp)

Bấm Play thử xem: chưa cần viết dòng code nào, nhân vật đã tự rơi xuống và đứng yên tại `y ≈ 2.015` (mặt sàn `2.0` cộng khoảng đệm tiếp xúc `0.015` như mình đo ở bài 1).

## Dynamic hay Kinematic

| Body Type | Cơ chế | Khi nào chọn |
|---|---|---|
| `Static` | Bất động | Sàn, tường tilemap (bài 1) |
| `Kinematic` | Không trọng lực, không bị sàn/tường chặn, code tự tính vị trí và va chạm | Tàu shmup tự giữ trong khung màn hình bằng `MovePosition` |
| `Dynamic` | Physics giải quyết trọng lực, đứng sàn, đụng tường, trượt tường; code chỉ gán vận tốc | Platformer: tận dụng collision solver có sẵn thay vì tự viết lại |

Nguyên tắc khi dùng `Dynamic`: không gán thẳng `transform.position`, code chỉ chỉnh `linearVelocity` và để physics tính vị trí.

## PlayerMotor

Tạo `Assets/_Platformer/Scripts/Player/PlayerMotor.cs`:

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace Platformer.Player
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D))]
    public sealed class PlayerMotor : MonoBehaviour
    {
        [Header("Input")]
        [SerializeField] private InputActionAsset controls;

        [Header("Run")]
        [SerializeField, Min(0f)] private float moveSpeed = 9f;
        [SerializeField, Min(0.01f)] private float accelTime = 0.12f;
        [SerializeField, Min(0.01f)] private float decelTime = 0.08f;

        [Header("Ground check")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private Vector2 groundBoxSize = new Vector2(1.0f, 0.1f);
        [SerializeField, Min(0f)] private float groundBoxOffset = 0.05f;

        public bool IsGrounded { get; private set; }
        public float MoveInput { get; private set; }
        public int FacingSign { get; private set; } = 1;
        public Vector2 Velocity => body.linearVelocity;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private InputAction moveAction;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            moveAction = controls.FindAction("Gameplay/Move", throwIfNotFound: true);
        }

        private void OnEnable() => moveAction.Enable();
        private void OnDisable() => moveAction.Disable();

        private void Update()
        {
            MoveInput = moveAction.ReadValue<Vector2>().x;
            if (Mathf.Abs(MoveInput) > 0.01f) FacingSign = MoveInput > 0f ? 1 : -1;
        }

        private void FixedUpdate()
        {
            IsGrounded = CheckGround();

            var v = body.linearVelocity;
            v = ApplyRun(v);
            body.linearVelocity = v;
        }

        private bool CheckGround()
        {
            var b = box.bounds;
            var centre = new Vector2(b.center.x, b.min.y - groundBoxOffset);
            return Physics2D.OverlapBox(centre, groundBoxSize, 0f, groundMask) != null;
        }

        private Vector2 ApplyRun(Vector2 v)
        {
            var target = MoveInput * moveSpeed;
            var hasInput = Mathf.Abs(MoveInput) > 0.01f;
            var rate = hasInput ? moveSpeed / accelTime : moveSpeed / decelTime;
            v.x = Mathf.MoveTowards(v.x, target, rate * Time.fixedDeltaTime);
            return v;
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Application.isPlaying && IsGrounded ? Color.green : Color.yellow;
            Gizmos.DrawWireCube(new Vector3(b.center.x, b.min.y - groundBoxOffset, 0f), groundBoxSize);
        }
    }
}
```

### Đọc phím trong `Update`, sửa vận tốc trong `FixedUpdate`

`Update` chạy theo framerate màn hình, còn `FixedUpdate` chạy cố định 50 lần/giây (`Time.fixedDeltaTime = 0.02`). Ở 144 fps có nhiều frame không chạy bước vật lý nào, còn ở 30 fps một frame lại có 2 bước vật lý.

Với phím giữ như `Move` sự lệch nhịp này ít lộ, nhưng sang bài 3 với `Jump` (`WasPressedThisFrame`), đọc trong `FixedUpdate` là lúc rớt phím lúc đọc đúp ngay. Vì vậy anh em mình chốt một quy ước xuyên suốt luôn: `Update` chỉ đọc input, còn `FixedUpdate` lấy `v`, đưa qua chuỗi hàm `Apply*`, rồi ghi lại vào `body.linearVelocity` (bài 3 mình sẽ chèn `ApplyJump` và `ApplyGravity` vào đúng chỗ này).

### `MoveTowards` thay vì `Lerp`

`Mathf.MoveTowards(v.x, target, step)` dịch tuyến tính đúng một bước `step`. Với `moveSpeed = 9` và `accelTime = 0.12`, vận tốc tăng `9 / 0.12 = 75 unit/s²`, tức `+1.5` mỗi bước vật lý: sau đúng 6 bước (`0.12 s`) nó chạm chính xác `9`.

`Mathf.Lerp(v.x, target, k)` chỉ đi một tỉ lệ của khoảng còn lại nên về lý thuyết không bao giờ chạm đích đúng thời gian các bạn gõ vào Inspector. Tách riêng `decelTime = 0.08` ngắn hơn `accelTime` giúp nhân vật dừng gắt và chắc tay ngay khi nhả phím.

### Dò đất bằng `OverlapBox`

`CheckGround` quét hộp mỏng `1.0 × 0.1` đặt dưới đáy collider `0.05` (hộp vàng trong ảnh collider ở trên) và lọc thẳng qua `groundMask`. So với cách gắn trigger child dưới chân rồi đếm `OnTriggerEnter/Exit`, `OverlapBox` gói gọn trong một dòng, không phải giữ kích thước object con đồng bộ với collider cha, vẽ được gizmo và sẽ tái sử dụng y hệt để dò tường ở bài 4.

### Gắn vào Player

Gắn `PlayerMotor` lên `Player`, kéo `PlatformerControls` vào **Controls**, và đặt **Ground Mask** chỉ chọn `Ground`:

![Inspector của Player Motor: Controls là PlatformerControls, Move Speed 9, Accel Time 0.12, Decel Time 0.08, Ground Mask Ground](/images/posts/unity-platformer/02/player-motor-inspector.webp)

Lỗi gặp nhiều nhất ở bước này là quên để Ground Mask mặc định `Everything`: hộp dò lập tức đụng ngay collider của chính nhân vật nên `IsGrounded` lúc nào cũng `true` kể cả khi đang rơi giữa trời. Anh em nhớ kiểm tra kỹ ô này nha.

## Chạy và đo vận tốc thực tế

Đồ thị `vx` ghi từng bước `FixedUpdate` khi giữ phím D một giây rồi thả:

![Đồ thị vx theo thời gian: tăng từ 0 lên 9 trong 6 bước, giữ 9, rồi giảm về 0 trong 4 bước](/images/posts/unity-platformer/02/vx-graph.webp)

Mỗi chấm là một bước vật lý. Tăng tốc mất đúng 6 bước (`0.12 s`), mỗi bước `+1.5`; ở tốc độ tối đa `9 unit/s`, băng ngang căn phòng 64 unit mất khoảng 7 giây. Khi nhả phím, vận tốc giảm `2.25` mỗi bước và về 0 sau 4 bước (`0.08 s`), trượt thêm đúng `0.27 unit` (~4 pixel, chưa tới một phần ba ô gạch).

Anh em thử tăng `Decel Time` lên `0.3` ngay trong Play mode xem cảm giác khác thế nào: vận tốc chỉ giảm `0.6` mỗi bước, mất 15 bước để dừng và trượt thêm `1.26 unit`, trơn tuột như chạy trên băng luôn. (Chỉnh trong Play mode nên thoát ra nó tự trả về `0.08`, không lo hỏng số.)

## Bậc thang chặn nhân vật

Chạy thẳng sang phải tới bậc thang ở `x = 30`:

![Nhân vật dừng sát bậc thang cao một ô](/images/posts/unity-platformer/02/blocked-by-step.webp)

Nhân vật dừng tại `x = 29.385` (mép phải collider ở `29.985`, sát mặt bậc). Đây là hành vi đúng: Rigidbody Dynamic không tự bước lên bậc cao 1 unit, và bậc này dùng để nhảy qua.

## Kiểm tra

- Nhân vật rơi từ `y = 6` xuống đứng yên tại `y ≈ 2.015`, hộp dò đất chuyển xanh lá.
- Chạy trái/phải đổi hướng tức thì bằng cả bàn phím lẫn gamepad, nhả phím trượt chưa tới nửa ô.
- Chạy vào bậc thang ở `x = 30` thì dừng sát mép.

Chạy ngang đã mượt và chắc tay rồi. Sang bài 3, mình sẽ thêm nút nhảy, tính ngược trọng lực và vận tốc bật từ hai con số thiết kế kèm jump cut, coyote time và jump buffer để nhảy qua bậc thang kia nhé.
