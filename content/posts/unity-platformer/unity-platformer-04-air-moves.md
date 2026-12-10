---
title: "Platformer #4: Double jump và wall jump, một phím ba kết quả"
date: "2026-09-28"
lang: vi
translationKey: unity-platformer-04-air-moves
series: "platformer"
order: 4
excerpt: "Cùng một phím Space: nhảy từ đất, bật tường, hay nhảy thêm giữa không trung. Thứ tự kiểm tra quyết định cảm giác, và 0.15 giây khoá hướng là thứ giúp nhân vật thật sự bật ra khỏi tường."
coverImage: "/images/posts/unity-platformer/04/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Wall Jump", "Double Jump", "Tutorial"]
published: true
featured: false
---

Nhảy từ mặt sàn đã ổn áp rồi, giờ mình nâng cấp phím Space thêm hai chiêu nữa: double jump giữa không trung và trượt/bật tường để leo thử cái khe rộng 4 ô anh em mình dựng sẵn ở cuối phòng từ bài 1 nha.

![Nhân vật đang trượt dọc vách phải của khe hẹp](/images/posts/unity-platformer/04/shaft-slide.webp)

## Thứ tự ưu tiên cho cùng một phím Space

Mỗi bước `FixedUpdate` khi `bufferCounter > 0`, motor quyết định kiểu nhảy bằng đúng một chuỗi kiểm tra lần lượt:

![Sơ đồ: có lệnh nhảy thì kiểm coyoteCounter, không được thì kiểm wallCoyoteCounter, không được thì kiểm JumpsThisAirtime nhỏ hơn maxJumps, không được thì giữ lệnh trong buffer](/images/posts/unity-platformer/04/jump-priority.webp)

Nhảy từ đất (`coyoteCounter > 0`) luôn đứng đầu vì đây là cú nhảy mạnh nhất. Bật tường (`wallCoyoteCounter > 0`) bắt buộc phải nằm trước double jump (`JumpsThisAirtime < maxJumps`): nếu anh em đảo ngược thứ tự này, người chơi đang trượt sát vách bấm Space sẽ bị đốt mất lượt nhảy trên không rồi bay thẳng dọc tường thay vì bật ra. Còn nếu cả ba nhánh đều trượt, lệnh vẫn nằm lại trong buffer tối đa `0.1 s` để kịp bắt lúc chạm đất hoặc chạm vách.

## PlayerMotor sau khi mở rộng

Bổ sung nhóm `Air jumps`, nhóm `Wall`, hàm `CheckWall` và ba nhánh trong `ApplyJump`:

```csharp
using UnityEngine;
using UnityEngine.InputSystem;

namespace Platformer.Player
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D))]
    public sealed class PlayerMotor : MonoBehaviour
    {
        public enum JumpKind { None, Ground, Air, Wall }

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

        [Header("Air jumps")]
        [SerializeField, Range(1, 3)] private int maxJumps = 2;
        [SerializeField, Range(0.2f, 1.5f)] private float airJumpHeightScale = 0.85f;

        [Header("Wall")]
        [SerializeField] private bool canWallJump = true;
        [SerializeField] private Vector2 wallBoxSize = new Vector2(0.1f, 1.2f);
        [SerializeField, Min(0f)] private float wallBoxOffset = 0.05f;
        [SerializeField, Min(0f)] private float wallSlideSpeed = 4f;
        [SerializeField, Range(0.2f, 1.5f)] private float wallJumpHeightScale = 0.9f;
        [SerializeField, Min(0f)] private float wallJumpPush = 10f;
        [SerializeField, Min(0f)] private float wallJumpLock = 0.15f;
        [SerializeField, Min(0f)] private float wallCoyoteTime = 0.1f;

        [Header("Forgiveness")]
        [SerializeField, Min(0f)] private float coyoteTime = 0.1f;
        [SerializeField, Min(0f)] private float jumpBufferTime = 0.1f;

        [Header("Ground check")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private Vector2 groundBoxSize = new Vector2(1.0f, 0.1f);
        [SerializeField, Min(0f)] private float groundBoxOffset = 0.05f;

        public float Gravity => 2f * jumpHeight / (timeToApex * timeToApex);
        public float JumpVelocity => Gravity * timeToApex;
        public float AirJumpVelocity => Mathf.Sqrt(2f * Gravity * jumpHeight * airJumpHeightScale);
        public float WallJumpVelocity => Mathf.Sqrt(2f * Gravity * jumpHeight * wallJumpHeightScale);

        public bool IsGrounded { get; private set; }
        public int WallSign { get; private set; }
        public bool IsWallSliding { get; private set; }
        public float MoveInput { get; private set; }
        public bool JumpHeld { get; private set; }
        public int FacingSign { get; private set; } = 1;
        public int JumpsThisAirtime { get; private set; }
        public JumpKind LastJump { get; private set; }
        public Vector2 Velocity => body.linearVelocity;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private InputAction moveAction, jumpAction;
        private float coyoteCounter, wallCoyoteCounter, bufferCounter, wallLockCounter;
        private int lastWallSign;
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
            UpdateFacing();
        }

        private void FixedUpdate()
        {
            var wasGrounded = IsGrounded;
            IsGrounded = CheckGround();
            WallSign = IsGrounded ? 0 : CheckWall();

            if (IsGrounded) { coyoteCounter = coyoteTime; if (!wasGrounded) JumpsThisAirtime = 0; }
            else coyoteCounter -= Time.fixedDeltaTime;

            if (WallSign != 0) { wallCoyoteCounter = wallCoyoteTime; lastWallSign = WallSign; }
            else wallCoyoteCounter -= Time.fixedDeltaTime;

            bufferCounter -= Time.fixedDeltaTime;
            wallLockCounter -= Time.fixedDeltaTime;

            var v = body.linearVelocity;
            v = ApplyRun(v);
            v = ApplyJump(v);
            v = ApplyGravity(v);
            body.linearVelocity = v;
        }

        private void UpdateFacing()
        {
            if (wallLockCounter > 0f) return;
            if (Mathf.Abs(MoveInput) > 0.01f) FacingSign = MoveInput > 0f ? 1 : -1;
        }

        private bool CheckGround()
        {
            var b = box.bounds;
            var centre = new Vector2(b.center.x, b.min.y - groundBoxOffset);
            return Physics2D.OverlapBox(centre, groundBoxSize, 0f, groundMask) != null;
        }

        private int CheckWall()
        {
            if (!canWallJump) return 0;
            var b = box.bounds;
            var right = new Vector2(b.max.x + wallBoxOffset, b.center.y);
            var left  = new Vector2(b.min.x - wallBoxOffset, b.center.y);
            if (Physics2D.OverlapBox(right, wallBoxSize, 0f, groundMask) != null) return 1;
            if (Physics2D.OverlapBox(left,  wallBoxSize, 0f, groundMask) != null) return -1;
            return 0;
        }

        private Vector2 ApplyRun(Vector2 v)
        {
            if (wallLockCounter > 0f) return v;
            var target = MoveInput * moveSpeed;
            var hasInput = Mathf.Abs(MoveInput) > 0.01f;
            var rate = hasInput ? moveSpeed / accelTime : moveSpeed / decelTime;
            if (!IsGrounded) rate *= airControl;
            v.x = Mathf.MoveTowards(v.x, target, rate * Time.fixedDeltaTime);
            return v;
        }

        private Vector2 ApplyJump(Vector2 v)
        {
            if (bufferCounter > 0f)
            {
                if (coyoteCounter > 0f)
                {
                    v.y = JumpVelocity;
                    Consume(JumpKind.Ground);
                    JumpsThisAirtime = 1;
                    coyoteCounter = 0f;
                }
                else if (canWallJump && wallCoyoteCounter > 0f)
                {
                    v.y = WallJumpVelocity;
                    v.x = -lastWallSign * wallJumpPush;
                    FacingSign = -lastWallSign;
                    wallLockCounter = wallJumpLock;
                    wallCoyoteCounter = 0f;
                    Consume(JumpKind.Wall);
                    JumpsThisAirtime = 1;
                }
                else if (JumpsThisAirtime < maxJumps)
                {
                    v.y = AirJumpVelocity;
                    Consume(JumpKind.Air);
                    JumpsThisAirtime++;
                }
            }

            if (!JumpHeld && v.y > 0f && JumpsThisAirtime > 0 && !jumpCutDone)
            {
                v.y *= jumpCutMultiplier;
                jumpCutDone = true;
            }
            return v;
        }

        private void Consume(JumpKind kind)
        {
            bufferCounter = 0f;
            jumpCutDone = false;
            LastJump = kind;
        }

        private Vector2 ApplyGravity(Vector2 v)
        {
            if (IsGrounded && v.y <= 0f) { v.y = 0f; IsWallSliding = false; return v; }

            var pushingIntoWall = WallSign != 0 && Mathf.Sign(MoveInput) == WallSign && Mathf.Abs(MoveInput) > 0.01f;
            IsWallSliding = canWallJump && pushingIntoWall && v.y <= 0f;

            var g = Gravity * (v.y < 0f ? fallGravityMultiplier : 1f);
            v.y -= g * Time.fixedDeltaTime;
            var floor = IsWallSliding ? -wallSlideSpeed : -maxFallSpeed;
            if (v.y < floor) v.y = floor;
            return v;
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Application.isPlaying && IsGrounded ? Color.green : Color.yellow;
            Gizmos.DrawWireCube(new Vector3(b.center.x, b.min.y - groundBoxOffset, 0f), groundBoxSize);
            Gizmos.color = Application.isPlaying && WallSign != 0 ? Color.magenta : Color.gray;
            Gizmos.DrawWireCube(new Vector3(b.max.x + wallBoxOffset, b.center.y, 0f), wallBoxSize);
            Gizmos.DrawWireCube(new Vector3(b.min.x - wallBoxOffset, b.center.y, 0f), wallBoxSize);
            Gizmos.color = Color.cyan;
            Gizmos.DrawLine(new Vector3(b.min.x, b.min.y + jumpHeight, 0f), new Vector3(b.max.x, b.min.y + jumpHeight, 0f));
        }
    }
}
```

Property `LastJump` lưu lại kiểu nhảy vừa xảy ra để bài 6 phân biệt animation nhảy thường và cú lộn vòng của double jump.

![Inspector Player Motor: nhóm Air jumps có Max Jumps 2 và Air Jump Height Scale 0.85; nhóm Wall có Can Wall Jump, Wall Box Size 0.1 x 1.2, Wall Slide Speed 4, Wall Jump Push 10, Wall Jump Lock 0.15, Wall Coyote Time 0.1](/images/posts/unity-platformer/04/motor-inspector-air-wall.webp)

## Double jump

Với `maxJumps = 2`, mỗi lần rời đất nhân vật có tối đa một cú từ sàn và một cú trên không (`JumpsThisAirtime` reset về `0` khi tiếp đất). Độ cao cú hai nhân `airJumpHeightScale = 0.85` (`4.675 unit`), suy ra vận tốc bật `√(2gh) = √(2 × 68.75 × 5.5 × 0.85) ≈ 25.35`. Motor gán thẳng `v.y` thay vì cộng thêm để cú nhảy hai luôn cao bằng nhau dù người chơi bấm lúc đang lên hay đang rơi. Vì `Consume` đặt lại `jumpCutDone = false`, nhả phím sớm cũng cắt ngắn cú double jump và wall jump tương tự cú nhảy đầu.

![Đồ thị độ cao: cú đầu lên 5.225, bấm lần hai ở đỉnh, tổng lên 9.63, vẫn thấp hơn bệ 2 cao 10](/images/posts/unity-platformer/04/double-jump-y.webp)

Bấm lần hai đúng đỉnh cú đầu: tổng lên `9.63 unit` (`5.225 + 4.41`, cũng hụt nửa bước như bài 3). Bệ 2 cao 10 ô so với sàn nên double jump không thể nhảy tắt từ sàn lên bệ 2, đúng vai trò dùng để cứu cú nhảy hụt hoặc với xa.

## Dò tường bằng hai hộp mỏng

`CheckWall` dùng lại đúng kỹ thuật `OverlapBox` của bài 2 nhưng xoay sang hai bên: hai hộp `0.1 × 1.2` đặt cách mép collider `0.05`, chỉ chạy khi `!IsGrounded` và trả về `1` (tường phải), `-1` (tường trái) hoặc `0`.

![Scene view lúc đang bám tường: hai hộp dò tường màu magenta ngắn hơn collider ở cả hai đầu, hộp dò đất màu vàng dưới chân](/images/posts/unity-platformer/04/wall-probe-gizmo.webp)

Hộp cao `1.2` (ngắn hơn collider `1.7` đúng `0.25` mỗi đầu) để tránh bắt nhầm tín hiệu ở mép bệ. Nếu anh em để cao đủ `1.7`, ngay bước chạy rời mép phải bệ 1, đáy hộp trái sẽ quét trúng góc bệ rồi báo có tường bên trái, rất dễ biến cú nhảy thường thành cú bật ngược vào bệ.

## Trượt tường

`IsWallSliding` chỉ bật khi đủ ba điều kiện: có tường bên cạnh, người chơi đang đẩy phím về phía tường đó, và nhân vật đang rơi (`v.y <= 0`). Lúc này vận tốc rơi bị kìm ở `-wallSlideSpeed = -4` thay vì `-32`. Điều kiện `v.y <= 0` kết hợp với vật liệu `PM_NoFriction` từ bài 2 đảm bảo nhân vật nhảy lên sát vách vẫn bay lên bình thường, chỉ bị hãm khi bắt đầu rơi.

Đo thực tế khi thả nhân vật vào khe và giữ phím phải: vận tốc rơi giữ nguyên `-4.00` suốt 127 bước vật lý (~2.5 giây) ở `x = 53.385`.

## Wall jump và khoá hướng `0.15 s`

Khi bật tường (bao gồm cả cửa sổ `wallCoyoteTime = 0.1 s` sau khi vừa rời vách), motor đặt `v.y = WallJumpVelocity ≈ 26.09` (90% độ cao cú nhảy chuẩn), `v.x = -lastWallSign × 10` (nhanh hơn tốc độ chạy `9` để tạo lực hất rõ), đảo `FacingSign` ra xa tường và bật `wallLockCounter = 0.15`.

Anh em thử đặt `Wall Jump Lock = 0`, nhảy vào khe, giữ phím ép vào tường rồi bấm Space xem chuyện gì xảy ra nha:

![Hai đồ thị: vx sau khi bật tường, bản không khoá bị kéo về ngay từ bước sau, bản khoá giữ -10 trong 8 bước; khoảng cách rời tường, bản không khoá chỉ ra 1.06 rồi quay lại dính tường, bản khoá ra 2.46](/images/posts/unity-platformer/04/walljump-lock.webp)

Khi không khoá (đường đỏ), người chơi vẫn đang giữ phím về phía tường nên air control kéo `v.x` ngược về `+9` ngay bước kế tiếp: nhân vật chỉ tách ra được `1.06 unit` rồi hút dính lại tường cũ sau `0.4 s`. Khi có khoá `0.15 s` (đường xanh), `ApplyRun` và `UpdateFacing` bỏ qua input trong 8 bước, giữ `-10` đẩy nhân vật ra tới `2.46 unit` (gần chạm vách đối diện ở `2.77`), vừa đủ nhịp để người chơi đảo phím sang vách kia.

## Bật tường giữ lại lượt double jump

Nhánh wall jump gán `JumpsThisAirtime = 1` chứ không cộng dồn, nên sau mỗi pha bật tường nhân vật luôn còn một lượt double jump dự phòng. Nhờ vậy người chơi leo khe bao nhiêu nhịp cũng được và vẫn kịp cứu pha bật hụt. Nếu game của các bạn muốn cấm double jump sau khi bật tường thì chỉ cần sửa đúng dòng này là xong.

## Kiểm tra

- Trên sàn bấm Space hai lần: lần hai bay lên thêm, lần ba không tác dụng.
- Nhảy vào khe cuối phòng, giữ phím ép vào vách: trượt xuống đều ở `-4 unit/s`.
- Đang trượt bấm Space rồi đảo hướng: bật qua lại leo tới đỉnh khe.
- Thử đặt `Wall Jump Lock = 0` và bấm bật khi vẫn giữ phím vào tường để thấy lực kéo ngược, sau đó trả lại `0.15`.

Vậy là bộ di chuyển chạy, nhảy, double jump và bật tường đã đủ bộ. Sang bài 5, anh em mình giải phóng cái camera đang đứng im một góc từ bài 0: viết `CameraFollow` có dead zone, look-ahead, khoá trục dọc khi nhảy tại chỗ và clamp sát biên phòng 64 × 36 nhé.
