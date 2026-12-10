---
title: "Platformer #10: Địch đi tuần mà không rơi khỏi bệ"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-10-enemies-patrol
series: "platformer"
order: 10
excerpt: "Hai cảm biến dò phía trước (tia dò sàn và hộp dò tường) cho địch Kinematic đi bằng MovePosition, quay đầu đúng mép bệ sai số 0.04 unit, chết khi bị giẫm bằng StompCheck và giết nhân vật khi chạm ngang."
coverImage: "/images/posts/unity-platformer/10/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Enemy AI", "Physics 2D", "Tutorial"]
published: true
featured: false
---

Phòng đã có ngọc, thùng gỗ với cửa thoát rồi, giờ thêm chút "sức sống" nhé anh em. Ở bài 10 này, mình sẽ dựng con địch đi tuần đầu tiên: đi qua lại trên bệ mà không tự rớt khỏi mép, đụng tường hay thùng gỗ thì biết đường quay đầu, bị giẫm từ trên thì chết, còn chạm từ hướng khác là cho nhân vật về điểm hồi sinh ngay.

## Dò phía trước thay vì dưới chân

Nếu anh em đợi tới lúc dưới tâm chân hết sàn mới cho quay đầu, thì nửa thân con địch đã lơ lửng ngoài mép bệ mất rồi (body Kinematic không có trọng lực nên nhìn như đứng trên không khí vậy). Cách gọn gàng là đặt hai cảm biến ở ngay phía trước theo hướng nó đang đi:

| Cảm biến | Hình dạng | Vị trí & kích thước | Điều kiện quay đầu |
|---|---|---|---|
| Tia dò sàn (`GroundAhead`) | Raycast thẳng xuống | Cách mép trước collider `0.2`, sâu `0.6` | Không chạm `Ground` (phía trước là vực) |
| Hộp dò tường (`WallAhead`) | OverlapBox mỏng | Dày `0.12`, sát mép trước (khe `0.02`) | Chạm `Ground` (phía trước là tường/thùng) |

![Bên trái: tia dò màu xanh cắm vào mặt cỏ, địch đi tiếp. Bên phải: địch tới gần mép bệ, tia dò nằm ngoài mép và không chạm gì, địch quay đầu. Hộp đỏ bên trái thân địch là hộp dò tường](/images/posts/unity-platformer/10/probes-mid-vs-edge.webp)

Khung xanh lá là collider, đường xanh dương là tia dò sàn, khung đỏ là hộp dò tường. Ở ảnh phải, mép trước collider còn cách mép bệ 0.16 unit nhưng tia dò đã trượt ra ngoài nên địch quay đầu gọn trên mặt bệ.

## Hộp dò tường lấy chiều cao từ collider

Một cái bẫy nhỏ mà mình từng dính ngay với boss ở bài 12: nếu gõ cứng chiều cao hộp dò (ví dụ `1.2`) rồi sau này thu nhỏ collider, hộp dò sẽ thò xuống dưới chân và chạm chính mặt sàn nó đang đứng, khiến con địch tưởng trước mặt là tường mãi rồi kẹt cứng tại chỗ. Nên chiều cao hộp dò phải suy ra từ `body.bounds.size.y - margin * 2f` để lúc nào cũng thụt gọn vào trong thân nhé.

Anh em tạo lớp dùng chung `Assets/_Platformer/Scripts/Common/Probe.cs`:

```csharp
using UnityEngine;

namespace Platformer.Common
{
    public static class Probe
    {
        public static bool WallAhead(Collider2D body, int direction, LayerMask mask,
                                     float thickness = 0.12f, float margin = 0.25f, float gap = 0.02f)
        {
            var b = body.bounds;
            var height = Mathf.Max(0.1f, b.size.y - margin * 2f);
            var edgeX = direction > 0 ? b.max.x : b.min.x;
            var centre = new Vector2(edgeX + direction * (thickness * 0.5f + gap), b.center.y);
            return Physics2D.OverlapBox(centre, new Vector2(thickness, height), 0f, mask) != null;
        }

        public static void WallProbeShape(Collider2D body, int direction, out Vector2 centre, out Vector2 size,
                                          float thickness = 0.12f, float margin = 0.25f, float gap = 0.02f)
        {
            var b = body.bounds;
            size = new Vector2(thickness, Mathf.Max(0.1f, b.size.y - margin * 2f));
            var edgeX = direction > 0 ? b.max.x : b.min.x;
            centre = new Vector2(edgeX + direction * (thickness * 0.5f + gap), b.center.y);
        }
    }
}
```

`WallAhead` và `WallProbeShape` dùng chung một công thức nên gizmo vẽ trong Scene view luôn trùng khớp với hộp dò thật. Với collider cao `1.7` và `margin = 0.25`, hộp dò cao `1.2`, tâm ngang tâm collider, cách mép collider `0.02`.

## PatrolEnemy

Khác với nhân vật dùng Dynamic để chịu trọng lực, địch đi tuần mình cho dùng Rigidbody2D **Kinematic** và di chuyển bằng `MovePosition`: vừa không cần trọng lực, nhân vật chạy vào không đẩy lùi hay hất địch rớt khỏi bệ được, mà va chạm Dynamic-Kinematic vẫn gọi `OnCollisionEnter2D` bình thường.

Anh em tạo `Assets/_Platformer/Scripts/Enemies/PatrolEnemy.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D), typeof(SpriteRenderer))]
    public sealed class PatrolEnemy : MonoBehaviour
    {
        [Header("Patrol")]
        [SerializeField, Min(0f)] private float speed = 3f;
        [Tooltip("Start facing: -1 left, +1 right.")]
        [SerializeField] private int startDirection = -1;

        [Header("Sensing")]
        [SerializeField] private LayerMask groundMask;
        [SerializeField, Min(0f)] private float probeAhead = 0.2f;
        [SerializeField, Min(0f)] private float probeDepth = 0.6f;
        [SerializeField, Min(0.02f)] private float wallThickness = 0.12f;
        [SerializeField, Min(0f)] private float wallMargin = 0.25f;
        [SerializeField, Min(0f)] private float turnDelay = 0.1f;

        [Header("Stomp")]
        [SerializeField, Min(0f)] private float bounceVelocity = 20f;
        [SerializeField, Min(0f)] private float deathLinger = 0.35f;

        [Header("Looks")]
        [SerializeField] private Sprite[] walkFrames;
        [SerializeField] private Sprite[] hitFrames;
        [SerializeField, Min(1f)] private float fps = 20f;

        public bool IsDead { get; private set; }
        public int Direction { get; private set; }
        public System.Action<PatrolEnemy> Killed;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private float turnCooldown;

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            body.bodyType = RigidbodyType2D.Kinematic;
            body.freezeRotation = true;
            Direction = startDirection >= 0 ? 1 : -1;
        }

        private void OnEnable()
        {
            IsDead = false;
            if (seq != null && walkFrames != null && walkFrames.Length > 0) seq.Play(walkFrames, fps, true);
        }

        private void FixedUpdate()
        {
            if (IsDead) return;
            turnCooldown -= Time.fixedDeltaTime;
            // Without the cooldown, an enemy standing where NEITHER side has floor
            // (placed too high, or on a 1-tile pillar) flips every physics step and
            // vibrates in place instead of walking.
            if (turnCooldown <= 0f && (!GroundAhead() || WallAhead()))
            {
                Direction = -Direction;
                turnCooldown = turnDelay;
            }
            body.MovePosition(body.position + new Vector2(Direction * speed * Time.fixedDeltaTime, 0f));
            sr.flipX = Direction > 0;
        }

        private bool GroundAhead()
        {
            var b = box.bounds;
            var edgeX = Direction > 0 ? b.max.x : b.min.x;
            var origin = new Vector2(edgeX + Direction * probeAhead, b.min.y + 0.05f);
            return Physics2D.Raycast(origin, Vector2.down, probeDepth, groundMask).collider != null;
        }

        private bool WallAhead() => Probe.WallAhead(box, Direction, groundMask, wallThickness, wallMargin);

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (IsDead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            if (StompCheck.IsStomp(other, box, motor.Velocity))
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, bounceVelocity);
                Die();
            }
            else
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(name);
            }
        }

        public void Die()
        {
            if (IsDead) return;
            IsDead = true;
            box.enabled = false;
            Killed?.Invoke(this);
            if (seq != null && hitFrames != null && hitFrames.Length > 0) seq.Play(hitFrames, fps, false);
            Invoke(nameof(HideNow), deathLinger);
        }

        private void HideNow() => gameObject.SetActive(false);

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            var dir = Application.isPlaying ? Direction : (startDirection >= 0 ? 1 : -1);
            var edgeX = dir > 0 ? b.max.x : b.min.x;
            var origin = new Vector3(edgeX + dir * probeAhead, b.min.y + 0.05f, 0f);
            Gizmos.color = Color.cyan;
            Gizmos.DrawLine(origin, origin + Vector3.down * probeDepth);
            Gizmos.color = Color.red;
            Probe.WallProbeShape(bc, dir, out var wc, out var ws, wallThickness, wallMargin);
            Gizmos.DrawWireCube(wc, ws);
        }
    }
}
```

Vài điểm đáng lưu ý trong script này nhé các bạn:

- Mỗi bước vật lý địch đi `3 × 0.02 = 0.06` unit bằng `MovePosition`; sprite gốc vẽ hướng trái nên `sr.flipX = Direction > 0`.
- `GroundAhead` đặt gốc tia cao hơn đáy collider `0.05` để không bắn từ bên trong mặt sàn; độ sâu `0.6` với tới `0.55` dưới chân, ngắn hơn 1 ô nên không nhận nhầm bậc thấp bên dưới là sàn.
- `Touch` nối cả `OnCollisionEnter2D` lẫn `OnTriggerEnter2D` để đồng bộ với mấy kiểu địch trigger sau này. Giẫm gọi đúng `StompCheck.IsStomp` và bật cố định `bounceVelocity = 20` (không phụ thuộc độ cao rơi để người chơi dễ đoán quỹ đạo nảy); chạm ngang thì gọi `PlayerLife.Kill(name)`.
- `Die` tắt collider ngay để tránh va chạm xác, chạy 5 frame Hit (0.25s) rồi ẩn sau `0.35s`.

## Dựng địch trong scene

Anh em cắt `Run.png` (576 × 48 -> 12 frame) và `Hit.png` (240 × 48 -> 5 frame) của `Enemies/Jumper1` và `Enemies/Jumper2` thành ô `48 × 48`, pivot `Bottom Center`.

Tiếp theo thêm User Layer `Enemy` và Sorting Layer `Enemies` (kéo nằm giữa `Default` và `Player`). Nhớ ghé lại Layer Collision Matrix nhé: tick `Enemy × Player` và `Enemy × Ground`; bỏ tick `Enemy × Enemy`, `Enemy × Pickup` và `Enemy × Interactable` để đám địch khỏi chặn nhau, khỏi nhặt ngọc hay kéo cờ giúp người chơi.

Tạo GameObject cha `Enemies`, bên trong tạo `Enemy_A` (layer `Enemy`):

| Component | Thiết lập chính |
|---|---|
| `Sprite Renderer` | `Run_0` (Jumper1), Sorting Layer `Enemies` |
| `Sprite Sequence` | Bỏ tick `Play On Enable`, để trống `Frames` |
| `Rigidbody 2D` | `Kinematic`, tick `Freeze Rotation Z` |
| `Box Collider 2D` | Size `(1.6, 1.7)`, Offset `(0, 0.85)`, bỏ tick `Is Trigger` |
| `Patrol Enemy` | Ground Mask `Ground`, 12 Walk Frames, 5 Hit Frames, các số còn lại giữ mặc định |

![Inspector của Enemy_A: layer Enemy, Rigidbody 2D Kinematic với Freeze Rotation Z, Box Collider 2D offset 0 0.85 size 1.6 1.7](/images/posts/unity-platformer/10/enemy-body-inspector.webp)

![Inspector của Patrol Enemy: Speed 3, Start Direction -1, Ground Mask Ground, Probe Ahead 0.2, Probe Depth 0.6, Wall Thickness 0.12, Wall Margin 0.25, Turn Delay 0.1, Bounce Velocity 20, Death Linger 0.35, 12 Walk Frames, 5 Hit Frames, Fps 20](/images/posts/unity-platformer/10/patrol-inspector.webp)

Vì thùng gỗ bài 9 cũng ở layer `Ground`, địch trên sàn tự coi thùng là tường và quay đầu trước thùng.

### Đặt đúng cao độ và vai trò của turnDelay

Pivot ở chân nên `y` bằng đúng mặt sàn đang đứng:

| Mặt sàn | Cao độ `y` | Địch đặt tại |
|---|---|---|
| Sàn phòng | `2` | (thử nghiệm) |
| Bệ 1 | `7` | `Enemy_A` tại `(14, 7, 0)`, `Start Direction = -1` |
| Bệ 3 | `17` | `Enemy_B` tại `(40, 17, 0)`, đổi sprite sang `Jumper2` |

Kinematic không rơi theo trọng lực: kéo tay thả cao hơn mặt bệ quá `0.55` unit thì tia dò sàn trượt không khí ở cả hai phía.

![Bên trái: địch đặt đúng, chân chạm mặt bệ, tia dò cắm vào cỏ. Bên phải: địch đặt cao hơn mặt bệ 1.5 unit, tia dò lơ lửng giữa không trung](/images/posts/unity-platformer/10/placement-right-vs-high.webp)

Mình thử cố tình nâng địch cao hơn mặt bệ `1.5` unit xem sao: nếu `turnDelay = 0`, địch đổi hướng 301 lần trong 6 giây (mọi bước vật lý 50 Hz), trông như đứng im re mà không báo lỗi gì. Với `turnDelay = 0.1`, nó lạch bạch qua lại 0.36 unit mỗi 0.12s nên nhìn phát biết ngay mình đặt sai `y`. Anh em nhớ cứ chọn địch trong Scene view rồi liếc xem đầu tia xanh dương đã cắm vào mặt sàn chưa nha.

## Kiểm tra

Ghi tọa độ hai địch mỗi bước vật lý trong 12 giây:

| Địch | Bệ | Điểm quay đo được | Kỳ vọng (mép ± 1.0) |
|---|---|---|---|
| `Enemy_A` | Bệ 1 (`x = 8..17`) | `8.96` và `16.04` | `9.0` và `16.0` |
| `Enemy_B` | Bệ 3 (`x = 34..43`) | `34.96` và `42.04` | `35.0` và `42.0` |

Kỳ vọng là `mép ± (nửa collider 0.8 + probeAhead 0.2) = mép ± 1.0`. Sai số `0.04` nhỏ hơn một bước đi `0.06`, tức địch quay ngay bước đầu tiên tia trượt khỏi mép; mỗi chiều đi `7.08 / 3 = 2.36` giây. Thử cảm biến tường bằng địch tạm giữa `Box_1` và `Box_2`: quay tại `21.60` và `26.40` (kỳ vọng `21.63` và `26.37`, bằng `mặt thùng ± (0.8 + 0.12 + 0.02)`).

Thả nhân vật từ `y = 11` xuống `Enemy_A`: chạm sau 0.20s (chân trên đỉnh collider 0.01), nảy cao `2.73` unit, 0 lần chết.

![Ba khung: người chơi rơi xuống đầu địch, vừa giẫm xong người nảy lên, địch biến mất](/images/posts/unity-platformer/10/stomp-enemy.webp)

Chạy ngang vào `Enemy_B` trên bệ 3: chết sau 0.20s tại `x = 37.93` (lý do `Enemy_B`), địch không bị đẩy lùi và đi tiếp bình thường.

![Hai khung: người chơi chạy ngang vào địch, rồi biến mất trong vòng tròn hiệu ứng trong khi địch vẫn đi](/images/posts/unity-platformer/10/side-touch.webp)

### Kiểm chứng respawnGrace

Đặt thử một con địch đi tuần qua `Checkpoint_2` (`x = 22`), chạm cờ rồi đứng yên 8 giây: với `respawnGrace = 0`, chết 6 lần (hai lần chết sau khi hồi sinh đúng 0.02s, tức một bước vật lý); với `respawnGrace = 1.2`, chỉ chết 3 lần và sớm nhất là sau 2.18s. `respawnGrace` chặn vòng lặp chết ở mọi nơi, nhưng cách giải quyết triệt để nhất vẫn là đừng đặt địch đi tuần ngang qua cờ (đo xong anh em nhớ xoá con địch thử nghiệm đi nhé).

Xong con địch đi tuần nền tảng rồi nha anh em. Bài 11 mình sẽ nâng cấp thêm ba kiểu địch mới (Charger, Cannon dùng object pool và Flyer) cùng đọc chung một `ScriptableObject` cho gọn.
