---
title: "Platformer #3: Nhảy cao đúng 5 ô, tính chứ không mò"
date: "2026-09-28"
lang: vi
translationKey: unity-platformer-03-jump
series: "platformer"
order: 3
excerpt: "Muốn nhảy cao 5 ô thì đặt lực bao nhiêu? Bài này suy trọng lực và vận tốc nhảy từ hai con số thiết kế, rồi thêm nhảy thấp khi nhả sớm, coyote time và jump buffer. Mọi con số đều đo lại được."
coverImage: "/images/posts/unity-platformer/03/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Jump", "Game Feel", "Tutorial"]
published: true
featured: false
---

Cuối bài 2 nhân vật đã chạy rất mượt nhưng bị chặn đứng ngay trước bậc thang. Giờ đến phần quan trọng nhất của game platformer: nhảy.

Chắc anh em nào làm Unity cũng từng ngồi thử đại lực nhảy `10`, `15`, `12`, rồi cứ đụng vào trọng lực là phải mò lại từ đầu. Bài 3 mình làm ngược lại: chốt trước hai con số thiết kế (độ cao nhảy và thời gian lên đỉnh) rồi để công thức tự tính trọng lực và vận tốc bật. Sau đó mình đắp thêm đủ ba cơ chế làm nên cảm giác nhảy sướng tay: nhả phím sớm để nhảy thấp (jump cut), rời mép vẫn nhảy được (coyote time) và bấm sớm trước khi chạm đất không mất lệnh (jump buffer) nhé.

## Hai con số thiết kế

Bệ 1 ở bài 1 cao hơn sàn đúng 5 ô. Cộng thêm khoảng dư nửa ô để người chơi không phải canh từng pixel, mình chọn:

- `jumpHeight = 5.5` (unit): độ cao chân nhấc lên khi giữ phím suốt cú nhảy.
- `timeToApex = 0.4` (giây): thời gian từ lúc bật lên tới đỉnh.

Khi bật lên với vận tốc `v` dưới trọng lực đều `g`, vận tốc về 0 tại đỉnh sau thời gian `t = v / g` với độ cao `h = v² / 2g`. Giải ngược theo `g` và `v`:

```
g = 2h / t²   = 2 × 5.5 / 0.4²  = 68.75 unit/s²
v = g × t     = 68.75 × 0.4     = 27.5 unit/s
```

Muốn cú nhảy lên đỉnh nhanh hơn thì chỉ cần giảm `timeToApex`: công thức tự kéo cả trọng lực lẫn vận tốc bật lên để độ cao luôn giữ đúng `5.5`.

## Motor tự tính trọng lực

Trọng lực `68.75` tương đương `Gravity Scale ≈ 7` trên Rigidbody 2D (với mặc định `9.81` của Physics 2D). Mình không dùng `Gravity Scale` mà đặt `body.gravityScale = 0` trong `Awake` rồi tự trừ trọng lực trong motor vì hai lý do: nhìn số `7` trên Inspector không nói lên được ý định thiết kế, và mình còn cần nhân hệ số rơi nhanh hơn lúc bay lên (`fallGravityMultiplier = 1.6`) kèm giới hạn tốc độ rơi (`maxFallSpeed = 32`) nằm gọn trong cùng một hàm. Rigidbody vẫn để `Dynamic` cho physics lo va chạm sàn và tường như bài 2 nha.

## PlayerMotor với nhảy

Cập nhật `PlayerMotor.cs` bổ sung `airControl`, input `Jump`, các thông số thiết kế, `ApplyJump`, `ApplyGravity`, cùng hai bộ đếm coyote và buffer:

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
        [SerializeField, Range(0f, 1f)] private float airControl = 0.7f;

        [Header("Jump (design numbers)")]
        [SerializeField, Min(0.1f)] private float jumpHeight = 5.5f;
        [SerializeField, Min(0.05f)] private float timeToApex = 0.4f;
        [SerializeField, Min(1f)] private float fallGravityMultiplier = 1.6f;
        [SerializeField, Range(0f, 1f)] private float jumpCutMultiplier = 0.4f;
        [SerializeField, Min(0f)] private float maxFallSpeed = 32f;

        [Header("Forgiveness")]
        [SerializeField, Min(0f)] private float coyoteTime = 0.1f;
        [SerializeField, Min(0f)] private float jumpBufferTime = 0.1f;

        [Header("Ground check")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private Vector2 groundBoxSize = new Vector2(1.0f, 0.1f);
        [SerializeField, Min(0f)] private float groundBoxOffset = 0.05f;

        public float Gravity => 2f * jumpHeight / (timeToApex * timeToApex);
        public float JumpVelocity => Gravity * timeToApex;

        public bool IsGrounded { get; private set; }
        public float MoveInput { get; private set; }
        public bool JumpHeld { get; private set; }
        public int FacingSign { get; private set; } = 1;
        public int JumpsThisAirtime { get; private set; }
        public Vector2 Velocity => body.linearVelocity;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private InputAction moveAction, jumpAction;
        private float coyoteCounter, bufferCounter;
        private bool jumpCutDone;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            moveAction = controls.FindAction("Gameplay/Move", throwIfNotFound: true);
            jumpAction = controls.FindAction("Gameplay/Jump", throwIfNotFound: true);
            body.gravityScale = 0f;
        }

        private void OnEnable() { moveAction.Enable(); jumpAction.Enable(); }
        private void OnDisable() { moveAction.Disable(); jumpAction.Disable(); }

        private void Update()
        {
            MoveInput = moveAction.ReadValue<Vector2>().x;
            JumpHeld = jumpAction.IsPressed();
            if (jumpAction.WasPressedThisFrame()) bufferCounter = jumpBufferTime;
            if (Mathf.Abs(MoveInput) > 0.01f) FacingSign = MoveInput > 0f ? 1 : -1;
        }

        private void FixedUpdate()
        {
            var wasGrounded = IsGrounded;
            IsGrounded = CheckGround();

            if (IsGrounded) { coyoteCounter = coyoteTime; if (!wasGrounded) JumpsThisAirtime = 0; }
            else coyoteCounter -= Time.fixedDeltaTime;
            bufferCounter -= Time.fixedDeltaTime;

            var v = body.linearVelocity;
            v = ApplyRun(v);
            v = ApplyJump(v);
            v = ApplyGravity(v);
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
            if (!IsGrounded) rate *= airControl;
            v.x = Mathf.MoveTowards(v.x, target, rate * Time.fixedDeltaTime);
            return v;
        }

        private Vector2 ApplyJump(Vector2 v)
        {
            if (bufferCounter > 0f && coyoteCounter > 0f)
            {
                v.y = JumpVelocity;
                bufferCounter = 0f;
                coyoteCounter = 0f;
                JumpsThisAirtime = 1;
                jumpCutDone = false;
            }

            if (!JumpHeld && v.y > 0f && JumpsThisAirtime > 0 && !jumpCutDone)
            {
                v.y *= jumpCutMultiplier;
                jumpCutDone = true;
            }
            return v;
        }

        private Vector2 ApplyGravity(Vector2 v)
        {
            if (IsGrounded && v.y <= 0f) { v.y = 0f; return v; }

            var g = Gravity * (v.y < 0f ? fallGravityMultiplier : 1f);
            v.y -= g * Time.fixedDeltaTime;
            if (v.y < -maxFallSpeed) v.y = -maxFallSpeed;
            return v;
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Application.isPlaying && IsGrounded ? Color.green : Color.yellow;
            Gizmos.DrawWireCube(new Vector3(b.center.x, b.min.y - groundBoxOffset, 0f), groundBoxSize);
            Gizmos.color = Color.cyan;
            Gizmos.DrawLine(new Vector3(b.min.x, b.min.y + jumpHeight, 0f), new Vector3(b.max.x, b.min.y + jumpHeight, 0f));
        }
    }
}
```

Trong `FixedUpdate`, thứ tự `ApplyRun -> ApplyJump -> ApplyGravity` đảm bảo ngay bước nhân vật vừa bật lên cũng chịu trọng lực của bước đó. Khi đang đứng yên trên đất (`IsGrounded && v.y <= 0f`), `ApplyGravity` ghim `v.y = 0` thay vì trừ tiếp trọng lực, tránh vận tốc âm tích luỹ khiến nhân vật bị giật rơi mạnh lúc bước ra khỏi mép bệ. `airControl = 0.7` giảm gia tốc ngang trên không còn 70% để việc đổi hướng giữa không trung bớt gắt hơn trên đất.

Lưu file rồi kiểm tra các nhóm mới hiện ra trên `PlayerMotor` nhé (Controls và Ground Mask từ bài 2 vẫn giữ nguyên):

![Inspector Player Motor: nhóm Run có Air Control 0.7, nhóm Jump có Jump Height 5.5, Time To Apex 0.4, Fall Gravity Multiplier 1.6, Jump Cut Multiplier 0.4, Max Fall Speed 32, nhóm Forgiveness có Coyote Time và Jump Buffer Time 0.1](/images/posts/unity-platformer/03/player-motor-inspector.webp)

## Độ cao nhảy thực tế

Trong Scene view, vạch gizmo cyan hiển thị mức `jumpHeight = 5.5` tính từ chân, nằm cao hơn mặt bệ 1 nửa ô:

![Scene view: nhân vật đứng cạnh bệ 1, vạch cyan nằm cao hơn mặt bệ nửa ô](/images/posts/unity-platformer/03/jump-height-gizmo.webp)

Bấm Play, đứng sát bệ 1 và giữ Space: ở đỉnh cú nhảy, chân nhân vật cao hơn mặt bệ khoảng một phần tư ô:

![Game view ở đỉnh cú nhảy: chân nhân vật cao hơn mặt bệ 1 khoảng một phần tư ô](/images/posts/unity-platformer/03/apex-next-to-platform.webp)

Đo từng bước vật lý, độ cao thực đạt **5.225 unit** (vượt mặt bệ `0.225`), hụt đúng `0.275` so với `5.5`. Nguyên nhân đến từ cách Physics 2D tích phân rời rạc theo bước `0.02 s`: mỗi bước nó trừ trọng lực vào vận tốc trước rồi mới dùng vận tốc đó để dời vị trí. Ngay bước đầu tiên, nhân vật đã chỉ còn `26.125 unit/s` thay vì `27.5`, hụt chính xác nửa quãng bước đầu: `27.5 × 0.02 / 2 = 0.275` (khớp tới chữ số thập phân thứ ba).

Muốn bù đủ `5.5` chỉ cần cộng thêm `0.5 × g × dt` vào vận tốc bật; ở đây mình giữ công thức gốc sạch đẹp và thiết kế bệ dựa theo con số thực `5.225`.

Về thời gian, nhân vật lên đỉnh sau `0.38 s` và tiếp đất lúc `0.72 s`: pha rơi chỉ mất `0.34 s` nhờ `fallGravityMultiplier = 1.6`, tạo cảm giác nặng và dứt khoát hơn parabol đối xứng, đồng thời chạm mức trần `32 unit/s` trước khi chạm sàn.

## Jump cut: nhả sớm thì nhảy thấp

Trong `ApplyJump`, khi phím nhảy đã nhả mà nhân vật vẫn đang bay lên, vận tốc `v.y` bị nhân với `jumpCutMultiplier = 0.4`:

![Đồ thị độ cao theo thời gian: giữ phím lên 5.225, chạm nhẹ 0.08 giây lên 2.40](/images/posts/unity-platformer/03/y-full-vs-tap.webp)

Chạm Space trong `0.08 s` đạt `2.40 unit` (~46% cú nhảy đầy), giữ càng lâu càng cao dần tới `5.225`.

### Cắt đúng một lần với cờ `jumpCutDone`

Chỗ này có một lỗi rất dễ dính mà thoạt nhìn test nhanh vẫn tưởng chạy đúng: quên cờ `jumpCutDone`:

```csharp
if (!JumpHeld && v.y > 0f && JumpsThisAirtime > 0)
    v.y *= jumpCutMultiplier;
```

Không có cờ này, phép nhân `0.4` lặp lại ở mọi bước còn đang bay lên (`0.4`, `0.16`, `0.064`...). So sánh đồ thị `vy` cùng một cú chạm `0.08 s`:

![Hai đồ thị vy theo thời gian: bên trái cắt mỗi bước, vy tụt 22 xuống 7.4 rồi 1.6 và rơi ngay; bên phải cắt một lần, vy tụt về 6.9 rồi giảm đều theo trọng lực](/images/posts/unity-platformer/03/vy-cut-wrong-vs-right.webp)

Bên trái, chỉ sau hai bước vận tốc đã gần bằng 0 khiến cú nhảy chết đứng giữa không trung (chỉ lên `2.10 unit`). Bên phải, vận tốc bị cắt đúng một lần về `6.9` rồi giảm đều theo trọng lực cho đường bay cong mượt.

Điều kiện `JumpsThisAirtime > 0` giúp jump cut chỉ tác động lên cú nhảy do chính người chơi bấm: đi bộ ra khỏi mép bệ hay bị hất lên từ lực bên ngoài (như dẫm nảy trên thùng ở bài 9) sẽ không bị cắt mất đà oan. Biến này tự về `0` khi chạm đất và bài 4 mình sẽ dùng tiếp nó để đếm double jump.

## Coyote time và Jump buffer

Hai món "gia vị" nhỏ nhưng khác biệt cực lớn về cảm giác điều khiển: thiếu nó là người chơi cứ thấy nút Space như bị lag hoặc nuốt phím dù code không hề sai.

| Cơ chế | Vấn đề xử lý | Cách hoạt động |
|---|---|---|
| Coyote time (`0.1 s`) | Người chơi thường bấm nhảy trễ vài phần trăm giây sau khi chân đã rời mép bệ | `coyoteCounter` nạp đầy khi `IsGrounded` và đếm ngược khi trên không; cho nhảy khi `> 0` rồi xoá về `0` ngay sau khi bật |
| Jump buffer (`0.1 s`) | Người chơi đang rơi bấm nhảy hơi sớm trước khi chân kịp chạm sàn | `bufferCounter` giữ lệnh bấm trong `0.1 s`; ngay bước nào đủ điều kiện nhảy là bật lên lập tức |

Jump buffer đồng thời đóng vai trò cầu nối giữa hai nhịp `Update` và `FixedUpdate`: nếu `Update` chỉ đặt một cờ rồi xoá ở frame sau, lần bấm rơi vào frame không có bước physics sẽ bị nuốt mất. Giữ `bufferCounter` sống `0.1 s` đảm bảo luôn có ít nhất một bước `FixedUpdate` bắt được lệnh.

Lưu ý nhỏ: vì `coyoteCounter` bị trừ ngay ở bước đầu tiên rời đất, `coyoteTime = 0.1` cho cửa sổ thực là 4 bước vật lý (`0.08 s`). Muốn đủ tròn `0.1 s` thì đặt `0.12`.

### Đo coyote và buffer trên mép bệ 1

Cho nhân vật chạy qua mép phải bệ 1 rồi bấm nhảy ở ba mốc sau khi rời mép:

![Ba đường bay rời mép phải của bệ 1: bấm sau 0.06 giây thì nhảy lên và đáp lên bệ 2; bấm sau 0.14 giây thì rơi thẳng xuống sàn; bấm sau 0.24 giây thì rơi xuống rồi bật lên ngay khi chạm sàn](/images/posts/unity-platformer/03/coyote-buffer-paths.webp)

Ở mốc `0.06 s` (xanh ngọc), nhân vật đã rơi tới `vy = -3.6` nhưng vẫn còn trong cửa sổ coyote nên bật lên `26 unit/s` và đáp vừa kịp mép trái bệ 2. Ở mốc `0.14 s` (đỏ), cửa sổ coyote đã hết; `0.3 s` sau mới chạm sàn thì buffer cũng hết hạn nên nhân vật chạy tiếp trên sàn. Ở mốc `0.24 s` (tím), dù hết coyote nhưng chỉ còn `0.08 s` tới sàn nên buffer giữ lệnh và bật đủ `5.225 unit` ngay bước chạm đất.

## Kiểm tra

- Đứng sát bệ 1 giữ Space: chân vượt nhẹ mặt bệ, đẩy sang phải là đáp lên bệ.
- Chạm Space thật nhanh: nhảy khoảng nửa độ cao với đường bay cong đều.
- Chạy qua mép bệ rồi bấm Space ngay vẫn nhảy được; bấm Space sát lúc tiếp đất thì bật lên liền.
- Bậc thang ở `x = 30` nhảy qua được dễ dàng.

Xong phần nhảy cơ bản mà sướng tay rồi đó anh em. Hẹn mọi người ở bài 4, mình sẽ tận dụng chính phím Space này cho cả double jump lẫn wall jump, giải quyết thứ tự ưu tiên và cú khoá hướng `0.15 s` khi bật tường nhé.
