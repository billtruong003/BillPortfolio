---
title: "Platformer #6: Animation chọn theo vật lý, Animator không có mũi tên nào"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-06-animation
series: "platformer"
order: 6
excerpt: "Bảy animation cho nhân vật mà Animator không có một transition nào. Trạng thái animation được suy ra từ vận tốc, chạm đất, bám tường của motor, nên thêm động tác mới chỉ cần thêm một dòng code."
coverImage: "/images/posts/unity-platformer/06/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Animation", "Animator", "Tutorial"]
published: true
featured: false
---

Camera bám mượt rồi, chuyển động cũng đầy đủ chạy, nhảy, double jump và bám tường, mỗi tội nhân vật vẫn đứng đơ đúng một frame `Idle` suốt từ bài 0 tới giờ. Với 7 animation, nếu nối Animator bằng mũi tên transition theo cách quen thuộc thì anh em sẽ nhanh chóng có một mạng nhện 42 mũi tên vừa rối mắt vừa ngại mở rộng mỗi lần thêm chiêu mới:

![Animator với 7 state nối với nhau bằng 42 mũi tên transition](/images/posts/unity-platformer/06/animator-spiderweb.webp)

Bài 6 này mình bỏ sạch transition luôn: Animator chỉ giữ 7 state đứng rời nhau cho gọn, còn một script C# sẽ đọc trạng thái vật lý từ `PlayerMotor` rồi gọi thẳng `Animator.Play` nhé.

## Cắt các sheet còn lại

Cắt nốt 4 sheet nhiều frame của nhân vật theo đúng quy trình bài 0: Sprite Mode `Multiple`, Apply, mở Sprite Editor chọn Slice `Grid By Cell Size` `32 × 32` và Pivot `Bottom Center`:

| Sheet | Số frame | Sprite Mode |
|---|---|---|
| `Run.png` | 12 | Multiple, cắt 32 × 32 |
| `Double_Jump.png` | 6 | Multiple, cắt 32 × 32 |
| `Wall_Jump.png` | 5 | Multiple, cắt 32 × 32 |
| `Hit.png` | 7 | Multiple, cắt 32 × 32 |
| `Jump.png`, `Fall.png` | 1 | Single, Pivot Bottom (đã đặt ở bài 0) |

![Sprite Editor của Run.png: 12 ô 32 x 32, ô Run_0 được chọn với Pivot Bottom Center](/images/posts/unity-platformer/06/sprite-editor-run.webp)

Mọi sheet bắt buộc đồng nhất pivot ở đáy nha; chỉ cần lỡ để một sheet (như `Hit`) bị lệch về tâm là lúc chuyển trạng thái nhân vật giật nhảy lên nửa ô liền.

## Tạo 7 clip và Controller `Player_Char1`

Tạo thư mục `Assets/_Platformer/Animation/Player/Char1`. Chọn toàn bộ 12 sprite `Run_0` tới `Run_11` rồi kéo thả thẳng lên `Player` trong Hierarchy, lưu clip thành `Run.anim`. Unity tự tạo clip, gắn component **Animator** và sinh controller `Player.controller`; đổi tên controller thành `Player_Char1` vì bài 7 sẽ thêm `Char2` và `Char3`.

Clip Unity mới tạo chạy mặc định ở 12 fps, hơi chậm so với bộ art vẽ cho 20 fps. Anh em mở **Window > Animation > Animation** khi đang chọn `Player`. Một điểm nhỏ hay làm nhiều người tìm đỏ mắt trong Unity 6 là ô Samples bị ẩn mặc định: các bạn bấm dấu ba chấm góc trên phải cửa sổ Animation, chọn **Show Sample Rate**, rồi đổi Samples thành `20` (12 frame ở 20 fps = `0.6 s` một vòng chạy) nhé:

![Cửa sổ Animation: clip Run, Samples 20, 12 keyframe Sprite trải từ 0:00 tới 0:11](/images/posts/unity-platformer/06/animation-window-run.webp)

Dùng **Create New Clip...** trong dropdown của cửa sổ Animation để tạo nốt 6 clip còn lại trong cùng thư mục `Char1`. Với mỗi clip, kéo các sprite tương ứng vào vùng timeline (Unity tự xếp liên tiếp từng keyframe), đặt Samples `20`, rồi chọn file `.anim` trong Project window để bật hoặc tắt **Loop Time**. `Idle`, `Run` và `Wall_Jump` lặp liên tục; `Double_Jump` (một cú lộn vòng) và `Hit` (một lần trúng đòn) chỉ phát một lần. Mỗi clip mới tạo đều được Unity tự thêm thành một state trong `Player_Char1`:

| Clip | Sprite | Samples | Loop Time |
|---|---|---|---|
| `Idle` | `Idle_0` tới `Idle_10` | 20 | bật |
| `Run` | `Run_0` tới `Run_11` | 20 | bật |
| `Jump` | `Jump` (1 sprite) | không quan trọng | tắt |
| `Fall` | `Fall` (1 sprite) | không quan trọng | tắt |
| `Double_Jump` | `Double_Jump_0` tới `_5` | 20 | tắt |
| `Wall_Jump` | `Wall_Jump_0` tới `_4` | 20 | bật |
| `Hit` | `Hit_0` tới `_6` | 20 | tắt |

## Animator không transition

Mở **Window > Animation > Animator** khi chọn `Player`:

![Animator: 7 state Idle, Run, Jump, Fall, Double_Jump, Wall_Jump, Hit xếp thành cột, chỉ có mũi tên mặc định từ Entry tới Idle](/images/posts/unity-platformer/06/animator-7-states.webp)

Chuột phải vào `Idle` chọn **Set as Layer Default State** (vì `Run` được tạo trước nên thường đang là default), xoá mọi transition nếu có và để trống tab **Parameters**. Animator chỉ làm đúng nhiệm vụ phát clip, còn toàn bộ logic chọn clip nằm gọn trong C# để đặt breakpoint và xem diff.

Kiểm tra component **Animator** trên `Player`: tắt **Apply Root Motion** (vị trí do motor quyết định), giữ **Update Mode** là `Normal`, đặt **Culling Mode** là `Always Animate` để nhân vật luôn cập nhật đúng tư thế kể cả khi vừa quay lại khung hình.

![Inspector: Animator với Controller Player_Char1, Apply Root Motion tắt, Update Mode Normal, Culling Mode Always Animate; Player Animator với Run Threshold 0.5 và Double Jump Clip Seconds 0.3](/images/posts/unity-platformer/06/animator-inspector.webp)

## Thêm dấu thời gian nhảy vào `PlayerMotor`

Khi double jump hai lần liên tiếp qua hai lần tiếp đất, `LastJump` vẫn giữ nguyên giá trị `Air` nên không nhận diện được cú mới. Thêm `LastJumpAt` ngay dưới `LastJump` trong `PlayerMotor.cs`:

```csharp
public JumpKind LastJump { get; private set; }
public float LastJumpAt { get; private set; } = -1f;
```

Và ghi lại thời điểm trong `Consume`:

```csharp
private void Consume(JumpKind kind)
{
    bufferCounter = 0f;
    jumpCutDone = false;
    LastJump = kind;
    LastJumpAt = Time.fixedTime;
}
```

## PlayerAnimator

Tạo `Assets/_Platformer/Scripts/Player/PlayerAnimator.cs` và gắn vào `Player` (không cần kéo thả, `Awake` tự lấy ba component bắt buộc trên cùng object):

```csharp
using UnityEngine;

namespace Platformer.Player
{
    [RequireComponent(typeof(Animator), typeof(SpriteRenderer), typeof(PlayerMotor))]
    public sealed class PlayerAnimator : MonoBehaviour
    {
        public enum State { Idle, Run, Jump, DoubleJump, Fall, WallSlide, Hit }

        [SerializeField, Min(0f)] private float runThreshold = 0.5f;
        [SerializeField, Min(0f)] private float doubleJumpClipSeconds = 0.3f;

        public State Current { get; private set; } = State.Idle;

        private static readonly int IdleHash = Animator.StringToHash("Idle");
        private static readonly int RunHash = Animator.StringToHash("Run");
        private static readonly int JumpHash = Animator.StringToHash("Jump");
        private static readonly int DoubleJumpHash = Animator.StringToHash("Double_Jump");
        private static readonly int FallHash = Animator.StringToHash("Fall");
        private static readonly int WallHash = Animator.StringToHash("Wall_Jump");
        private static readonly int HitHash = Animator.StringToHash("Hit");

        private Animator animator;
        private SpriteRenderer sprite;
        private PlayerMotor motor;
        private float doubleJumpUntil = -1f;
        private float hitUntil = -1f;
        private float lastSeenJumpAt = -1f;

        private void Awake()
        {
            animator = GetComponent<Animator>();
            sprite = GetComponent<SpriteRenderer>();
            motor = GetComponent<PlayerMotor>();
            animator.Play(IdleHash);
        }

        public void PlayHit(float seconds = 0.35f) => hitUntil = Time.time + seconds;

        private void LateUpdate()
        {
            if (motor.LastJump == PlayerMotor.JumpKind.Air && motor.LastJumpAt != lastSeenJumpAt)
                doubleJumpUntil = Time.time + doubleJumpClipSeconds;
            lastSeenJumpAt = motor.LastJumpAt;

            var next = Derive();
            if (next != Current)
            {
                Current = next;
                animator.Play(Hash(next), 0, 0f);
            }
            sprite.flipX = motor.FacingSign < 0;
        }

        private State Derive()
        {
            if (Time.time < hitUntil) return State.Hit;
            if (motor.IsWallSliding) return State.WallSlide;
            if (!motor.IsGrounded)
            {
                if (Time.time < doubleJumpUntil) return State.DoubleJump;
                return motor.Velocity.y > 0f ? State.Jump : State.Fall;
            }
            return Mathf.Abs(motor.Velocity.x) > runThreshold ? State.Run : State.Idle;
        }

        private static int Hash(State s)
        {
            switch (s)
            {
                case State.Run: return RunHash;
                case State.Jump: return JumpHash;
                case State.DoubleJump: return DoubleJumpHash;
                case State.Fall: return FallHash;
                case State.WallSlide: return WallHash;
                case State.Hit: return HitHash;
                default: return IdleHash;
            }
        }
    }
}
```

### Thứ tự ưu tiên trong `Derive()`

| Thứ tự | Điều kiện | Clip |
|---|---|---|
| 1 | `Time.time < hitUntil` (`0.35 s`) | `Hit` |
| 2 | `motor.IsWallSliding` | `Wall_Jump` |
| 3 | Trên không & `Time.time < doubleJumpUntil` (`0.3 s`) | `Double_Jump` |
| 4 | Trên không & `Velocity.y > 0` | `Jump` |
| 5 | Trên không & `Velocity.y <= 0` | `Fall` |
| 6 | Trên đất & `|Velocity.x| > 0.5` | `Run` |
| 7 | Còn lại | `Idle` |

Thứ tự này quyết định trực tiếp hành vi. `Hit` đứng đầu để phản hồi trúng đòn ngay lập tức. `WallSlide` bắt buộc đứng trên `Fall` vì khi trượt tường nhân vật đang rơi ở `vy = -4`. `Run` dựa trên vận tốc thực thay vì phím bấm để chân vẫn chạy nốt trong `0.08 s` trượt phanh, và đứng im thay vì chạy tại chỗ khi ép phím vào tường.

### `Animator.Play` và giới hạn thời gian `Double_Jump`

`animator.Play(hash, 0, 0f)` chỉ gọi khi `next != Current` để không reset các clip đang lặp. Anh em lưu ý chuỗi truyền vào `StringToHash` phải khớp từng chữ với tên state trong Animator nhé; gõ lệch một ký tự là Unity không báo lỗi gì đâu, nhân vật cứ đứng trơ tư thế cũ luôn.

Clip `Double_Jump` dài 6 frame ở 20 fps (`0.3 s`) và không lặp. Biến `doubleJumpUntil` giữ clip này đúng `0.3 s`, hết hạn thì `Derive()` tự trả về `Jump` hoặc `Fall` theo vận tốc dọc thay vì bị đơ ở frame cuối suốt quãng rơi.

### Sheet `Wall_Jump` thật ra là tư thế bám tường

![5 frame của Wall_Jump.png phóng to: nhân vật áp người vào mép phải, mặt nhìn sang trái](/images/posts/unity-platformer/06/walljump-sheet.webp)

Dù file mang tên `Wall_Jump`, mở ra xem kỹ thì 5 frame bên trong thật ra là tư thế áp lưng vào vách bên phải, mặt nhìn sang trái. Vì vậy mình đặt enum là `WallSlide` cho rõ nghĩa trong khi hash vẫn trỏ vào state `Wall_Jump`, còn pha bật tường dùng clip `Jump`. Khi trượt tường `FacingSign` đang hướng về phía vách nên dòng `sprite.flipX = motor.FacingSign < 0` tự cho hướng lật đúng cho cả hai vách.

Dùng `sprite.flipX` thay cho `transform.localScale.x = -1` để không lật luôn collider offset, gizmo và mọi object con lệch trục gắn vào nhân vật sau này (như điểm bắn hay hiệu ứng dưới chân).

## Kiểm tra

Dòng thời gian trạng thái ghi từng frame qua hai lượt test (lượt 1: chạy, nhảy, double jump, chạm cột; lượt 2: bật tường qua lại trong khe):

![Dòng thời gian trạng thái: lượt 1 Idle, Run, Jump, Fall, DoubleJump, Jump, Fall, WallSlide khi chạm cột, Fall, Idle; lượt 2 trong khe Idle, Run, Jump, WallSlide, Jump sau khi bật tường kèm flipX đổi, WallSlide dài, Fall, Idle](/images/posts/unity-platformer/06/state-timeline.webp)

Kiểm tra thực tế trong Play mode: vừa rời đất chuyển `Jump`, qua đỉnh chuyển `Fall`, double jump lộn vòng đúng `0.3 s` rồi rơi về `Jump`/`Fall`; bám tường hiện `WallSlide`, bật tường lập tức lật `flipX` và về `Jump`; nhả phím khi đang chạy chân chạy nốt một thoáng rồi về `Idle`.

![Hai tư thế chụp trong game: bám tường trái với hình đã lật, và cú lộn vòng của double jump](/images/posts/unity-platformer/06/poses.webp)

Khi cần thêm động tác mới (ví dụ `Dash`), với Animator mạng nhện các bạn phải nối hai chiều với cả 6 state cũ rồi viết điều kiện cho từng mũi tên. Ở đây anh em chỉ cần ba bước: tạo clip `Dash` để Unity tự thêm state, bổ sung `Dash` vào enum `State` cùng hash tương ứng, rồi chèn đúng một dòng `if (motor.IsDashing) return State.Dash;` ngay dưới `Hit` trong `Derive()`. Thứ tự ưu tiên của toàn bộ nhân vật luôn nằm gọn trong một hàm chục dòng.

Nhân vật giờ đã có hồn hẳn rồi. Sang bài 7, mình sẽ tách toàn bộ 19 thông số cảm giác của motor ra thành `ScriptableObject` để cùng một prefab chạy thành ba nhân vật khác hẳn tính cách nhé.
