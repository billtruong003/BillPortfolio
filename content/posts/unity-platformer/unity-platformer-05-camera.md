---
title: "Platformer #5: Camera đi theo nhân vật mà không lộ ra ngoài phòng"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-05-camera
series: "platformer"
order: 5
excerpt: "Camera bám nhân vật trong căn phòng 64×36, nhảy tại chỗ thì đứng yên, chạy tới tường thì dừng đúng mép phòng. Dựng từng lớp một, và một lỗi thứ tự clamp mà hầu hết code camera đều mắc."
coverImage: "/images/posts/unity-platformer/05/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Camera", "Tutorial"]
published: true
featured: false
---

Suốt từ bài 0 tới giờ nhân vật chạy nhảy tưng bừng nhưng camera vẫn đứng im ở góc dưới trái `(16, 9)` nhìn theo bất lực. Sang bài 5, mình sẽ làm `CameraFollow` bám nhân vật cho ra hồn với ba tiêu chí rõ ràng: nhích nhẹ không làm khung hình trôi lắc, nhảy tại chỗ không nhấp nhô trục dọc gây chóng mặt, và chạy sát tường phòng thì dừng đúng mép, tuyệt đối không lộ khoảng trống tối thui bên ngoài tilemap.

![Game view: camera dừng ở biên phải, tường phải của phòng nằm sát mép màn hình](/images/posts/unity-platformer/05/clamp-right.webp)

## Hai tầng camera, mỗi tầng một quyền ghi

Có ba hệ thống cùng muốn dịch chuyển camera: script bám nhân vật, giới hạn biên phòng và hiệu ứng rung màn hình ở bài 13. Nếu cả ba cùng ghi vào một Transform, script chạy sau sẽ đè script chạy trước: rung chạy sau có thể đẩy khung hình lọt ra ngoài phòng, còn follow chạy sau sẽ xoá mất rung. Cấu trúc hai tầng dựng sẵn từ bài 0 giải quyết triệt để vấn đề này:

![Sơ đồ: CameraFollow ghi position của CameraRoot, CameraShake ở bài 13 ghi localPosition của Main Camera con](/images/posts/unity-platformer/05/two-layers.webp)

`CameraFollow` điều khiển `CameraRoot` kèm clamp biên phòng. `Main Camera` là con đặt tại local `(0, 0, -10)` và chỉ dành riêng cho hiệu ứng rung ở bài 13. Hai script ghi vào hai Transform riêng nên bài 13 thêm rung mà không cần sửa dòng code nào của bài này.

## Bước 1: RoomBounds

Thay vì để camera đọc trực tiếp Tilemap (vì một phòng sau này có thể có nhiều tilemap hoặc khoảng trống chủ đích), anh em mình tạo component khai báo hình chữ nhật của phòng tại `Assets/_Platformer/Scripts/Level/RoomBounds.cs`:

```csharp
using UnityEngine;

namespace Platformer.Level
{
    public sealed class RoomBounds : MonoBehaviour
    {
        [Tooltip("Room size in world units (= tiles at PPU 16). The reference room is 64 × 36.")]
        [SerializeField] private Vector2 size = new Vector2(64f, 36f);

        public Rect Rect => new Rect(transform.position.x, transform.position.y, size.x, size.y);
        public Vector2 Size => size;

        public Vector2 ClampCameraCentre(Vector2 centre, float halfWidth, float halfHeight)
        {
            var r = Rect;
            var x = r.width  <= halfWidth  * 2f ? r.center.x : Mathf.Clamp(centre.x, r.xMin + halfWidth,  r.xMax - halfWidth);
            var y = r.height <= halfHeight * 2f ? r.center.y : Mathf.Clamp(centre.y, r.yMin + halfHeight, r.yMax - halfHeight);
            return new Vector2(x, y);
        }

        public bool Contains(Vector2 worldPoint) => Rect.Contains(worldPoint);

        private void OnDrawGizmos()
        {
            var r = Rect;
            Gizmos.color = new Color(0.2f, 0.9f, 1f, 0.9f);
            Gizmos.DrawWireCube(r.center, r.size);
        }
    }
}
```

`ClampCameraCentre` nhận tâm camera mong muốn và nửa kích thước khung nhìn, trả về tâm gần nhất vẫn giữ trọn khung hình trong phòng (nếu phòng hẹp hơn khung nhìn thì tự ghim camera về giữa phòng).

Tạo GameObject rỗng `Room` ở `(0, 0, 0)`, thêm `RoomBounds` với Size `64 × 36`. Trong Scene view, khung cyan sẽ ôm sát mép ngoài căn phòng:

![Inspector của Room: RoomBounds với Size 64 x 36](/images/posts/unity-platformer/05/roombounds-inspector.webp)

## Bước 2: Bản bám 1:1 để đối chiếu

Tạo `Assets/_Platformer/Scripts/Camera/CameraFollow.cs` phiên bản tối giản trước để đo lỗi của kiểu bám thẳng:

```csharp
using UnityEngine;

namespace Platformer.CameraRig
{
    [DefaultExecutionOrder(100)]
    public sealed class CameraFollow : MonoBehaviour
    {
        [SerializeField] private Transform target;
        [SerializeField] private Vector2 targetOffset = new Vector2(0f, 0.85f);

        private void LateUpdate()
        {
            if (target == null) return;
            var t = (Vector2)target.position + targetOffset;
            transform.position = new Vector3(t.x, t.y, transform.position.z);
        }
    }
}
```

Ba quyết định nhỏ ở đây sẽ giữ xuyên suốt tới bản cuối:
- Cập nhật trong `LateUpdate` kết hợp `[DefaultExecutionOrder(100)]` để camera luôn chạy sau cùng trong frame, sau cả các script khác dùng `LateUpdate`.
- `targetOffset = (0, 0.85)` nâng điểm ngắm từ chân (pivot đáy bài 0) lên giữa thân nhân vật.
- Dựa vào `Rigidbody2D.Interpolate` từ bài 2: physics chạy 50 Hz nhưng Unity nội suy vị trí mỗi frame nên `target.position` trong `LateUpdate` chuyển động mượt, không bị nhảy nấc.

Gắn vào `CameraRoot`, nối `Player` vào Target rồi bấm Play chạy thử nhé. Khi nhảy tại chỗ trên bệ 3, đồ thị vị trí Y cho thấy ngay vấn đề của kiểu bám 1:1:

![Đồ thị: camera bám 1:1 lên xuống 5.24 unit theo cú nhảy, camera có luật trục dọc đứng yên](/images/posts/unity-platformer/05/jump-naive-vs-rule.webp)

Đường đỏ nhấp nhô trọn `5.24 unit` theo từng cú nhảy và khi chạy sát tường trái sẽ lộ vùng tối ngoài phòng. Đường xanh nằm phẳng bên dưới là kết quả sau khi hoàn thiện bốn lớp xử lý.

## Bước 3: CameraFollow đầy đủ

Thay nội dung `CameraFollow.cs` bằng bản hoàn chỉnh:

```csharp
using UnityEngine;

namespace Platformer.CameraRig
{
    [DefaultExecutionOrder(100)]
    public sealed class CameraFollow : MonoBehaviour
    {
        [Header("Target")]
        [SerializeField] private Transform target;
        [SerializeField] private Player.PlayerMotor motor;
        [SerializeField] private Level.RoomBounds room;
        [SerializeField] private Camera cam;
        [SerializeField] private Vector2 targetOffset = new Vector2(0f, 0.85f);

        [Header("Dead zone (half extents, world units)")]
        [SerializeField] private Vector2 deadZone = new Vector2(1.5f, 1.0f);

        [Header("Smoothing")]
        [SerializeField, Min(0f)] private float smoothTimeX = 0.12f;
        [SerializeField, Min(0f)] private float smoothTimeY = 0.18f;

        [Header("Look-ahead")]
        [SerializeField, Min(0f)] private float lookAhead = 3f;
        [SerializeField, Min(0f)] private float lookAheadSmoothTime = 0.25f;

        [Header("Vertical rule")]
        [SerializeField] private bool snapToPlatforms = true;
        [SerializeField, Range(0.1f, 1f)] private float airborneFollowFraction = 0.6f;

        [Header("Room clamp")]
        [SerializeField, Min(0f)] private float shakeMargin = 0.35f;

        public Vector2 DesiredCentre { get; private set; }
        public bool ClampedX { get; private set; }
        public bool ClampedY { get; private set; }

        private Vector2 velocity;
        private float lookVel;
        private float currentLookAhead;
        private float lastGroundedY;

        public float HalfHeight => cam.orthographicSize;
        public float HalfWidth  => cam.orthographicSize * cam.aspect;

        private void Awake()
        {
            if (cam == null) cam = GetComponentInChildren<Camera>();
            if (target != null) lastGroundedY = AimPoint().y;
        }

        private void OnEnable()
        {
            if (target != null) SnapTo(AimPoint());
        }

        private Vector2 AimPoint() => (Vector2)target.position + targetOffset;

        public void SnapTo(Vector2 worldPoint)
        {
            velocity = Vector2.zero; lookVel = 0f;
            currentLookAhead = motor != null ? motor.FacingSign * lookAhead : 0f;
            var centre = Clamp(new Vector2(worldPoint.x + currentLookAhead, worldPoint.y));
            transform.position = new Vector3(centre.x, centre.y, transform.position.z);
            lastGroundedY = worldPoint.y;
        }

        private void LateUpdate()
        {
            if (target == null) return;
            var pos = (Vector2)transform.position;
            var t = AimPoint();

            // 1. look-ahead swings toward the facing direction
            var wantLook = motor != null ? motor.FacingSign * lookAhead : 0f;
            currentLookAhead = Mathf.SmoothDamp(currentLookAhead, wantLook, ref lookVel, lookAheadSmoothTime);

            // 2. dead zone on X: only chase once the target leaves the box
            var aimX = pos.x;
            var dx = (t.x + currentLookAhead) - pos.x;
            if (Mathf.Abs(dx) > deadZone.x) aimX = pos.x + dx - Mathf.Sign(dx) * deadZone.x;

            // 3. vertical rule: track the last grounded height, unless the player is about to leave the view
            var grounded = motor == null || motor.IsGrounded || motor.IsWallSliding;
            if (grounded) lastGroundedY = t.y;
            var aimY = pos.y;
            var refY = snapToPlatforms ? lastGroundedY : t.y;
            var dy = refY - pos.y;
            if (Mathf.Abs(dy) > deadZone.y) aimY = pos.y + dy - Mathf.Sign(dy) * deadZone.y;
            if (snapToPlatforms && !grounded)
            {
                var limit = HalfHeight * airborneFollowFraction;
                var dAir = t.y - pos.y;
                if (Mathf.Abs(dAir) > limit) aimY = pos.y + dAir - Mathf.Sign(dAir) * limit;
            }

            // 4. clamp the aim, smooth toward it, clamp again
            DesiredCentre = Clamp(new Vector2(aimX, aimY));
            var next = new Vector2(
                Mathf.SmoothDamp(pos.x, DesiredCentre.x, ref velocity.x, smoothTimeX),
                Mathf.SmoothDamp(pos.y, DesiredCentre.y, ref velocity.y, smoothTimeY));
            var clamped = Clamp(next);
            ClampedX = !Mathf.Approximately(clamped.x, next.x);
            ClampedY = !Mathf.Approximately(clamped.y, next.y);
            if (ClampedX) velocity.x = 0f;
            if (ClampedY) velocity.y = 0f;
            transform.position = new Vector3(clamped.x, clamped.y, transform.position.z);
        }

        private Vector2 Clamp(Vector2 centre)
        {
            if (room == null) return centre;
            return room.ClampCameraCentre(centre, HalfWidth + shakeMargin, HalfHeight + shakeMargin);
        }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.yellow;
            Gizmos.DrawWireCube(transform.position, new Vector3(deadZone.x * 2f, deadZone.y * 2f, 0f));
            if (cam != null)
            {
                Gizmos.color = new Color(1f, 1f, 1f, 0.4f);
                Gizmos.DrawWireCube(transform.position, new Vector3(HalfWidth * 2f, HalfHeight * 2f, 0f));
            }
        }
    }
}
```

Trên `CameraRoot`, nối đủ bốn ô: **Target** kéo `Player` vào; **Motor** kéo `Player` vào lần nữa để Unity lấy `PlayerMotor` (camera cần đọc hướng quay mặt, trạng thái chạm đất và trượt tường); **Room** kéo `Room` vào; **Cam** kéo `Main Camera` vào (để trống thì `Awake` vẫn tự tìm camera con, nhưng nối tay sẽ rõ ràng hơn khi xem Inspector):

![Inspector của CameraRoot: Camera Follow với Target Player, Motor Player, Room, Cam Main Camera, Target Offset 0 0.85, Dead Zone 1.5 x 1, Smooth Time X 0.12, Y 0.18, Look Ahead 3, Snap To Platforms bật, Shake Margin 0.35](/images/posts/unity-platformer/05/camerafollow-inspector.webp)

![Hierarchy: CameraRoot chứa Main Camera, Grid, Player, Room](/images/posts/unity-platformer/05/hierarchy.webp)

Chọn `CameraRoot` trong Scene view để kiểm tra ba lớp gizmo: khung cyan của `RoomBounds`, khung trắng `32 × 18` của camera và hộp vàng dead zone ở giữa:

![Scene view: khung cyan của RoomBounds bao quanh phòng, khung trắng 32 x 18 của camera, hộp vàng dead zone ở giữa khung](/images/posts/unity-platformer/05/gizmos-room.webp)

## Dead zone và SmoothDamp

Khối số 2 giữ camera đứng yên khi điểm ngắm còn nằm trong hộp `deadZone` (`1.5 × 1.0` mỗi phía). Người chơi có thể nhích trái phải căn vị trí trước khi nhảy mà nền không bị kéo lắc; ra khỏi hộp thì camera chỉ đuổi phần vượt ra. (Anh em thử đặt Dead Zone `(0, 0)` trong Play mode xem, màn hình trượt theo từng bước nhỏ rất khó chịu.)

Khối số 4 dùng `Mathf.SmoothDamp` thay vì `Lerp`: nó mô phỏng lò xo giảm chấn tính theo `Time.deltaTime` nên chạy giống nhau ở 60 lẫn 144 fps và có biến `velocity` giữ quán tính. Trục X mình đặt `0.12 s`, trục Y mềm hơn ở `0.18 s` vì mắt người nhạy hơn với chuyển động dọc. Thử đặt `Smooth Time X = 0` lúc Play là thấy ngay khung hình giật khựng mỗi khi nhân vật vừa vượt khỏi dead zone.

## Look-ahead

Khối số 1 cộng thêm `lookAhead = 3 unit` về phía `motor.FacingSign` và lướt mượt qua `lookAheadSmoothTime = 0.25 s` mỗi khi quay đầu. Khi chạy đều `9 unit/s`, đo thực tế cho thấy camera chỉ dẫn trước nhân vật `0.51 unit`:

![Đồ thị x theo thời gian của nhân vật và camera khi chạy ngang phòng: camera đứng ở biên trái lúc đầu, dẫn trước nhân vật 0.51 khi chạy đều, rồi dừng ở biên phải 47.65](/images/posts/unity-platformer/05/run-camx.webp)

Phần 3 unit bị trừ đi bởi hai yếu tố: dead zone ăn mất `1.5`, còn độ trễ bám mục tiêu đang chuyển động của `SmoothDamp` xấp xỉ `v × smoothTime ≈ 9 × 0.12 = 1.1`, nên còn dư ~0.5 unit. Tác dụng lớn nhất của look-ahead là khi dừng lại và quay đầu: khung nhìn lướt mở thêm trọn 3 unit về phía mới.

## Luật trục dọc (`Snap To Platforms`)

Khối số 3 giữ đường xanh ở đầu bài phẳng lì bằng cách bám theo `lastGroundedY` (chỉ cập nhật khi `IsGrounded || IsWallSliding`). Khi nhảy tại chỗ, `lastGroundedY` không đổi nên camera đứng im; khi đáp lên bệ cao hơn, `lastGroundedY` cập nhật và camera nâng lên theo.

Ngoại lệ khi rơi sâu khỏi tầm nhìn: nếu điểm ngắm cách tâm camera quá `airborneFollowFraction × HalfHeight` (`0.6 × 9 = 5.4 unit`), camera kéo theo ngay lập tức để nhân vật không rơi khỏi màn hình. (Thử bỏ tick **Snap To Platforms** lúc Play để thấy camera nhấp nhô lại theo cú nhảy.)

## Clamp vào phòng và lỗi thứ tự clamp

Nửa khung nhìn `16 × 9` cộng `shakeMargin = 0.35` (dành cho biên độ rung tối đa bài 13) kẹp tâm camera trong `x ∈ [16.35, 47.65]` và `y ∈ [9.35, 26.65]`. Lưu ý `HalfWidth` tính từ `cam.aspect`, nên Game view phải giữ đúng tỉ lệ 16:9 như bài 0.

Lỗi cực kỳ hay gặp khi viết camera clamp là smooth về điểm ngắm trước rồi mới clamp kết quả:

```csharp
var next = SmoothDamp(pos, aim);   // aim có thể nằm ngoài phòng
transform.position = Clamp(next);
```

Khi nhân vật rơi từ bệ 3 xuống sàn (`aimY ≈ 2.9`, nằm dưới biên đáy `9.35`), `SmoothDamp` lao thẳng về `2.9` rồi bị clamp chặt phanh đột ngột ở `9.35`:

![Đồ thị y theo thời gian: bản smooth rồi mới clamp lao xuống nhanh rồi khựng lại ở 9.35, bản clamp đích rồi mới smooth chậm dần và đáp êm vào 9.35](/images/posts/unity-platformer/05/clamp-order.webp)

Đường đỏ chạm biên với vận tốc `~41 unit/s` rồi dừng khựng trong 1 frame như đụng phải tường vô hình. Cách sửa rất gọn: clamp điểm đích trước để `SmoothDamp` giảm tốc êm vào đúng biên `9.35` (tốc độ đỉnh chỉ `25.6 unit/s`), rồi vẫn clamp thêm lần cuối làm lưới an toàn nha:

```csharp
DesiredCentre = Clamp(new Vector2(aimX, aimY));   // đích đã nằm trong phòng
var next = SmoothDamp(pos, DesiredCentre);
var clamped = Clamp(next);                        // vẫn kẹp lần cuối cho chắc
```

Hai dòng `if (ClampedX) velocity.x = 0f;` (và tương tự cho Y) cũng bắt buộc phải có: khi camera đã kịch biên mà nhân vật vẫn đi sát tường, `SmoothDamp` tiếp tục tích luỹ vận tốc vào hướng tường; không xoá về `0` sẽ khiến camera bị khựng trễ một nhịp lúc nhân vật quay đầu.

Cuối cùng, `OnEnable` gọi `SnapTo` để camera đứng đúng vị trí ngay frame đầu tiên (kèm look-ahead) thay vì lia một vòng từ vị trí đặt trong Editor; bài 8 hồi sinh ở checkpoint sẽ gọi lại đúng hàm này.

## Kiểm tra

- Vào Play, `CameraRoot` đứng tại `(16.35, 9.35)`, tường trái sát mép trái màn hình.
- Bước nhẹ trong khoảng 3 ô: màn hình đứng yên. Chạy sang phải tới cột khe: camera dừng tại `x = 47.65`, không lộ vùng tối ngoài phòng.
- Nhảy tại chỗ ở bất kỳ đâu: camera không lên xuống; nhảy lên bệ 1 thì sau khi đáp camera nâng theo.
- Rơi thẳng từ bệ 3 xuống sàn: camera hạ xuống và giảm tốc dừng êm ở đáy phòng.

Camera bám mượt và giữ mép phòng gọn gàng rồi. Hẹn anh em ở bài 6, mình sẽ cắt nốt các sprite sheet nhân vật để thoát kiếp đứng đơ một frame `Idle`, và điều khiển animation hoàn toàn bằng code thay vì đan mạng nhện transition trong Animator nhé.
