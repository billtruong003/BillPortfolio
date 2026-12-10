---
title: "Platformer #9: Ngọc, thùng gỗ, cửa thoát và bảng va chạm"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-09-collectibles
series: "platformer"
order: 9
excerpt: "Thêm mục tiêu cho căn phòng: nhặt đủ 5 viên ngọc để mở cửa, kèm thùng gỗ giẫm vỡ được. Một hàm StompCheck dùng chung, collider thùng đo theo hình vẽ thật, lỗi bộ đếm ngọc đứng im ở 0 và ô Layer Collision Matrix làm cả màn không thắng được."
coverImage: "/images/posts/unity-platformer/09/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Physics 2D", "Layer", "Tutorial"]
published: true
featured: false
---

Chào anh em, tới bài 9 là căn phòng của mình bắt đầu có "mục tiêu" thật sự rồi đây: rải 5 viên ngọc khắp phòng, nhặt đủ mới mở cửa thoát, kèm thêm 2 thùng gỗ chắn đường để giẫm vỡ hoặc nhảy qua.

![Toàn cảnh căn phòng: 5 viên ngọc, 2 thùng, 2 lá cờ, 2 bẫy, điểm Spawn và cửa thoát sau hai cột](/images/posts/unity-platformer/09/room-goals.webp)

Cũng ngay bài này, lúc dựng mình dính liền ba lỗi cực kỳ khó chịu vì Unity Console im phăng phắc, không báo đỏ một dòng nào: bộ đếm ngọc đứng im ở 0 dù ngọc biến mất khỏi màn hình, thùng gỗ lơ lửng cách mặt cỏ 5 pixel, và nhân vật đi thẳng xuyên qua thùng, cờ lẫn cửa thoát.

## Luật giẫm dùng chung (StompCheck)

Thùng gỗ ở bài này và toàn bộ địch ở bài 10-12 đều xài chung một quy tắc giẫm. Nếu anh em viết rải rác mỗi nơi một kiểu thì rất dễ dính hai lỗi kinh điển của game platformer: nhảy từ dưới lên đội đầu vào thùng treo hay địch mà vẫn tính là giẫm, hoặc rơi đúng lên đầu nhưng chết oan vì tới lúc Unity báo va chạm hai collider đã lún nhẹ vào nhau rồi.

Điều kiện chuẩn chỉ gồm hai vế thôi: nhân vật phải đang rơi (hoặc đứng yên theo chiều dọc), và chân không thấp hơn đỉnh mục tiêu quá một khoảng dung sai nhỏ.

![Ba trường hợp: đang rơi và chân trên đỉnh thùng thì tính là giẫm; đang bay lên đội đầu thì không tính; đụng cạnh với chân thấp hơn đỉnh quá 0.35 thì không tính](/images/posts/unity-platformer/09/stomp-check.webp)

Tạo `Assets/_Platformer/Scripts/Common/StompCheck.cs`:

```csharp
using UnityEngine;

namespace Platformer.Common
{
    public static class StompCheck
    {
        public static bool IsStomp(float playerBottom, float targetTop, float playerVelocityY, float tolerance = 0.35f)
        {
            // Must be falling. A rising player touching the top is a head-bump, not a stomp.
            if (playerVelocityY > 0.01f) return false;
            // Feet must be at or above the target's top edge, within a tolerance for the
            // overlap that has already happened during this physics step.
            return playerBottom >= targetTop - tolerance;
        }

        public static bool IsStomp(Collider2D player, Collider2D target, Vector2 playerVelocity, float tolerance = 0.35f)
            => IsStomp(player.bounds.min.y, target.bounds.max.y, playerVelocity.y, tolerance);
    }
}
```

Mình để `static class` vì phép kiểm tra này không cần giữ trạng thái; overload thứ hai nhận thẳng hai `Collider2D` để lấy `bounds.min.y` (chân nhân vật) và `bounds.max.y` (đỉnh mục tiêu). Mình chọn ngưỡng `0.01f` thay vì `0` để tránh nhiễu vận tốc dọc khi đang đứng trên mặt đất. Với thùng gỗ, lúc Unity báo va chạm chân nhân vật vẫn nằm trên đỉnh thùng 0.015 unit (khoảng đệm Physics 2D ở bài 1); còn `tolerance = 0.35f` là để gánh độ lún giữa hai collider khi giẫm địch ở bài 10 nhé.

## Thùng gỗ

### Pivot và collider theo hình vẽ thật

Anh em mở `Objects/Boxes/1_Idle.png` trong Sprite Editor lên xem thử: ô sprite rộng 32 × 32 pixel nhưng hình cái thùng chỉ chiếm 22 × 22 ở giữa, thừa tới 5 pixel trống ở cả bốn cạnh.

![Sprite Editor của 1_Idle.png: thùng 22x22 nằm giữa ô 32x32, khoảng trống 5 pixel ở đáy được đánh dấu, Pivot Custom 0.5, 0.15625](/images/posts/unity-platformer/09/box-sprite-editor.webp)

Nếu dùng `Bottom Center`, pivot nằm ở đáy ô, tức là thấp hơn đáy hình vẽ 5 pixel. Lúc đặt thùng tại `y = 2` (mặt sàn) thì hình vẽ bắt đầu từ `y = 2.3125` và trông lơ lửng ngay; để pivot `Center` đặt tại `y = 3` cũng bị y hệt. Cách sạch nhất là đặt pivot đúng đáy hình vẽ ngay trong Sprite Editor:

| Thiết lập | Giá trị | Ghi chú |
|---|---|---|
| Pivot | `Custom` (`Normalized`) | Áp dụng cho `1_Idle`, `1_Break` và cả 3 frame `1_Hit` (96 × 32 cắt `32 × 32`) |
| Custom Pivot | `(0.5, 0.15625)` | `5 / 32` cho khoảng trống 5 pixel ở đáy ô |
| Box Collider 2D | Size `(1.375, 1.375)`, Offset `(0, 0.6875)` | 22 px = 1.375 unit; tâm collider cao hơn pivot nửa chiều cao |

Frame 0 của `1_Hit.png` là thùng ép dẹp màu trắng để tạo chớp lúc bị giẫm, chứ không phải lỗi import đâu nhé các bạn. Box Collider 2D mặc định lấy kích thước cả ô 2 × 2 unit sẽ chặn nhân vật từ xa 5 pixel và cho giẫm trúng khoảng không phía trên thùng, nên buộc phải chỉnh ôm sát 1.375. Để zoom bình thường nhìn thoáng qua rất dễ bỏ sót khe hở 5 pixel này, tới lúc có người vào test game mới giật mình nhận ra.

![Bên trái: pivot giữa ô, collider cả ô 2x2, hình thùng lơ lửng trên cỏ. Bên phải: pivot ở đáy hình vẽ, collider 1.375 ôm sát thùng nằm trên cỏ](/images/posts/unity-platformer/09/box-pivot-wrong-vs-right.webp)

### Thùng đặc và BreakableBox

Mình thống nhất một tiêu chí xuyên suốt series cho dễ nhớ: thứ gì chặn đường hoặc đứng lên được thì dùng collider đặc (`OnCollisionEnter2D`), còn thứ chỉ cần phát hiện chạm thì dùng trigger (`OnTriggerEnter2D`). Anh em tạo `Assets/_Platformer/Scripts/Level/BreakableBox.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Level
{
    [RequireComponent(typeof(BoxCollider2D), typeof(SpriteRenderer))]
    public sealed class BreakableBox : MonoBehaviour
    {
        [Header("Looks")]
        [SerializeField] private Sprite idle;
        [SerializeField] private Sprite[] hitFrames;
        [SerializeField] private Sprite breakSprite;
        [SerializeField, Min(1f)] private float hitFps = 20f;

        [Header("Behaviour")]
        [SerializeField, Min(1)] private int hitsToBreak = 1;
        [SerializeField, Min(0f)] private float bounceVelocity = 20f;
        [SerializeField, Min(0f)] private float breakLinger = 0.2f;

        public bool Broken { get; private set; }
        public System.Action<BreakableBox> BrokenEvent;

        private SpriteRenderer sr;
        private BoxCollider2D col;
        private int hits;
        private float hitAnimUntil;
        private int hitFrame;

        private void Awake()
        {
            sr = GetComponent<SpriteRenderer>();
            col = GetComponent<BoxCollider2D>();
            col.isTrigger = false;             // solid: the player stands on it
            if (idle != null) sr.sprite = idle;
        }

        private void Update()
        {
            if (Broken || Time.time >= hitAnimUntil || hitFrames == null || hitFrames.Length == 0) return;
            var elapsed = hitFrames.Length / hitFps - (hitAnimUntil - Time.time);
            var f = Mathf.Clamp(Mathf.FloorToInt(elapsed * hitFps), 0, hitFrames.Length - 1);
            if (f != hitFrame) { hitFrame = f; sr.sprite = hitFrames[f]; }
        }

        private void OnCollisionEnter2D(Collision2D collision)
        {
            if (Broken) return;
            var motor = collision.collider.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            var playerCol = collision.collider;
            if (!StompCheck.IsStomp(playerCol, col, motor.Velocity)) return;

            hits++;
            var body = motor.GetComponent<Rigidbody2D>();
            if (body != null) body.linearVelocity = new Vector2(body.linearVelocity.x, bounceVelocity);

            if (hits >= hitsToBreak) Break();
            else PlayHit();
        }

        private void PlayHit()
        {
            if (hitFrames == null || hitFrames.Length == 0) return;
            hitFrame = -1;
            hitAnimUntil = Time.time + hitFrames.Length / hitFps;
        }

        private void Break()
        {
            Broken = true;
            col.enabled = false;
            if (breakSprite != null) sr.sprite = breakSprite;
            BrokenEvent?.Invoke(this);
            if (breakLinger > 0f) Invoke(nameof(HideNow), breakLinger);
            else HideNow();
        }

        private void HideNow() => gameObject.SetActive(false);
    }
}
```

Đi ngang hoặc đội đầu vào thùng sẽ bị `StompCheck` loại ra nên thùng hoạt động như khối chắn bình thường. Giẫm đúng thì bật lên với `bounceVelocity = 20` (đạt khoảng 2.7 unit, thấp hơn lực nhảy 27.5 đạt 5.2 unit của bài 3 nên không phá thiết kế độ cao phòng). Animation Hit tự đếm 3 frame trong `Update` (0.15s rồi trả về sprite cũ) để đỡ phải thêm `SpriteSequence`. Khi đủ số lần giẫm, `Break()` chuyển sang sprite vỡ, tắt collider ngay để nhân vật rơi xuyên qua, và ẩn object sau `0.2` giây.

Dựng `Box_1` tại `(20, 2, 0)` trong `Level`, rồi nhân bản thành `Box_2` tại `(28, 2, 0)` trước bậc thang:

| Component | Thiết lập |
|---|---|
| `Sprite Renderer` | `1_Idle`, Order in Layer `40` |
| `Box Collider 2D` | Size `(1.375, 1.375)`, Offset `(0, 0.6875)`, tắt `Is Trigger` |
| `Breakable Box` | Idle `1_Idle`, Hit Frames `1_Hit_0..2`, Break Sprite `1_Break`, Hits To Break `2` |

![Inspector của Box_1: layer Ground, Box Collider 2D offset 0 0.6875 size 1.375, Breakable Box với Idle, 3 Hit Frames, Break Sprite, Hit Fps 20, Hits To Break 2, Bounce Velocity 20, Break Linger 0.2](/images/posts/unity-platformer/09/box-inspector.webp)

## Bảng va chạm (Layer Collision Matrix)

Đây là chỗ làm khối anh em đau đầu khi làm game trong Unity. Trong **Edit > Project Settings > Physics 2D > Layer Collision Matrix**, cặp layer nào bỏ tick sẽ lờ nhau hoàn toàn cả va chạm đặc lẫn trigger, và Unity không hề báo một lời cảnh báo nào. Vì project này dùng chung với series shmup nên ô `Default × Player` đã bị tắt từ game trước:

![Layer Collision Matrix: ô hàng Default cột Player bỏ trống, được khoanh đỏ](/images/posts/unity-platformer/09/collision-matrix.webp)

Hậu quả là khi để thùng, cờ và cửa ở layer `Default`, nhân vật chạy từ `x = 16` đi thẳng xuyên qua `Box_1` (vượt qua `x = 20.5` thay vì dừng tại `x = 18.70`), cờ không kéo lên, cửa không nhận, cả màn không thắng nổi mà Console vẫn sạch trơn.

![Bên trái: thùng ở layer Ground, nhân vật bị chặn ngay trước thùng. Bên phải: thùng ở layer Default, nhân vật đi xuyên qua thùng](/images/posts/unity-platformer/09/box-blocked-vs-through.webp)

Bảng va chạm là một phần luật chơi nhưng lại nằm ngoài code, scene lẫn prefab, nên anh em có đọc đi đọc lại code bao nhiêu lần cũng không thấy lỗi đâu. Kinh nghiệm là đừng gom gameplay object vào `Default`; mình thêm User Layer `Pickup`, phân bổ rõ ràng rồi kiểm tra hàng `Player` tick đủ cả bốn layer dưới đây (xong xuôi nhớ chuyển `Box_1`, `Box_2` sang `Ground` nhé):

| Object | Layer | Lý do |
|---|---|---|
| Thùng (`Box_1`, `Box_2`) | `Ground` | Địa hình đặc: chặn nhân vật, địch ở bài 10 coi là tường để quay đầu |
| Ngọc | `Pickup` | Trigger nhặt đồ |
| Lá cờ, cửa thoát | `Interactable` | Trigger kích hoạt |
| Bẫy | `Hazard` | Gây chết (đã tạo ở bài 8) |

## Ngọc và RoomState

### RoomState tự đếm ngọc

Thay vì gõ tay `gemsTotal = 5` vào Inspector của cửa (sau này thêm viên thứ 6 mà quên sửa là lệch ngay), mình cho mỗi viên ngọc tự đăng ký với `RoomState` lúc khởi chạy. Anh em tạo `Assets/_Platformer/Scripts/Level/RoomState.cs` rồi gắn lên object `Room`:

```csharp
using System.Collections.Generic;
using UnityEngine;

namespace Platformer.Level
{
    public sealed class RoomState : MonoBehaviour
    {
        public int GemsTotal { get; private set; }
        public int GemsCollected { get; private set; }
        public bool AllGemsCollected => GemsTotal > 0 && GemsCollected >= GemsTotal;
        public bool Completed { get; private set; }

        public System.Action<int, int> GemChanged;   // collected, total
        public System.Action AllCollected;
        public System.Action RoomCompleted;

        private readonly List<Collectible> gems = new List<Collectible>();

        public void Register(Collectible gem)
        {
            if (gems.Contains(gem)) return;
            gems.Add(gem);
            GemsTotal = gems.Count;
            // The total changing is a change too: whoever shows the count must not
            // depend on running its Start after every gem's Start.
            GemChanged?.Invoke(GemsCollected, GemsTotal);
        }

        public void Collect(Collectible gem)
        {
            if (!gems.Contains(gem) || gem.Taken) return;
            GemsCollected++;
            GemChanged?.Invoke(GemsCollected, GemsTotal);
            if (AllGemsCollected) AllCollected?.Invoke();
        }

        public void Complete()
        {
            if (Completed) return;
            Completed = true;
            RoomCompleted?.Invoke();
        }

        public void ResetRoom()
        {
            foreach (var g in gems) g.Restore();
            GemsCollected = 0;
            Completed = false;
            GemChanged?.Invoke(0, GemsTotal);
        }
    }
}
```

`Register` cũng phát `GemChanged` vì tổng số ngọc đổi là một thay đổi trạng thái: HUD (bài 15) sẽ luôn nhận đúng `0/5` dù `Start` chạy trước hay sau các viên ngọc. `ResetRoom` trả toàn bộ ngọc về chỗ cũ khi chơi lại phòng; còn chết thường ở bẫy thì ngọc đã nhặt vẫn giữ nguyên.

### Collectible

Tạo `Assets/_Platformer/Scripts/Level/Collectible.cs`:

```csharp
using UnityEngine;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D), typeof(SpriteRenderer))]
    public sealed class Collectible : MonoBehaviour
    {
        [SerializeField] private RoomState room;
        [SerializeField, Min(0f)] private float bobAmplitude = 0.15f;
        [SerializeField, Min(0f)] private float bobSpeed = 2f;

        public bool Taken { get; private set; }

        private SpriteRenderer sr;
        private Collider2D col;
        private Vector3 basePosition;

        private void Awake()
        {
            sr = GetComponent<SpriteRenderer>();
            col = GetComponent<Collider2D>();
            col.isTrigger = true;
            basePosition = transform.position;
        }

        private void Start()
        {
            if (room == null) room = FindFirstObjectByType<RoomState>();
            if (room != null) room.Register(this);
        }

        private void Update()
        {
            if (Taken || bobAmplitude <= 0f) return;
            var offset = Mathf.Sin(Time.time * bobSpeed + basePosition.x) * bobAmplitude;
            transform.position = basePosition + new Vector3(0f, offset, 0f);
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (Taken) return;
            if (other.GetComponentInParent<Player.PlayerMotor>() == null) return;
            Take();
        }

        public void Take()
        {
            if (Taken) return;
            // Tell the room FIRST: RoomState.Collect rejects gems that are already taken,
            // so flipping the flag before the call silently loses the count.
            if (room != null) room.Collect(this);
            Taken = true;
            sr.enabled = false;
            col.enabled = false;
        }

        public void Restore()
        {
            Taken = false;
            sr.enabled = true;
            col.enabled = true;
            transform.position = basePosition;
        }
    }
}
```

Ngọc nhấp nhô `0.15` unit theo hàm sin, cộng `basePosition.x` vào pha để các viên không đồng nhịp. Khi nhặt chỉ tắt `SpriteRenderer` và `Collider2D` thay vì `Destroy` để `Restore()` bật lại được.

### Đặt 5 viên ngọc

Cắt 5 sheet `Objects/Gems/1.png..5.png` (112 × 16) theo Grid By Cell Size `16 × 16`, pivot `Center`. Tạo `Gem_1` trong `Level`: layer `Pickup`, `Sprite Renderer` (Order `50`), `Circle Collider 2D` (Radius `0.6`, đường kính 1.2 unit lớn hơn hình 1 unit để chạm sượt vẫn nhặt được, tick Is Trigger), `Collectible` (gắn `Room`), và `Sprite Sequence` (7 frame, Fps `10`, Loop và Play On Enable bật).

![Inspector của Gem_1: layer Pickup, Circle Collider 2D trigger radius 0.6, Collectible với Room, Bob Amplitude 0.15, Bob Speed 2, Sprite Sequence 7 frame fps 10 loop](/images/posts/unity-platformer/09/gem-inspector.webp)

Tọa độ 5 viên kiểm chứng bằng input thật:

| Ngọc | Vị trí | Khu vực | Cách lấy | Tọa độ nhân vật lúc nhặt |
|---|---|---|---|---|
| 1 | `(12, 8.5)` | Bệ 1 | Nhảy thường từ sàn, cách mép trái ~3 ô | `(10.86, 7.11)`, vừa đáp |
| 2 | `(27, 13.4)` | Bệ 2, phải bẫy B | Nhảy qua bẫy B | `(27.28, 14.01)`, đang rơi |
| 3 | `(38, 18.5)` | Bệ 3 | Nhảy đôi từ bệ 2 | `(36.81, 17.03)`, vừa đáp |
| 4 | `(56.5, 5.5)` | Sau cột phải | Vượt hai cột cao y = 23 rồi nhảy tại chỗ | `(57.40, 3.50)`, đang nhảy |
| 5 | `(30, 5.5)` | Bậc thấp sau thùng 2 | Nhảy thấp qua thùng 2 | `(28.95, 4.60)`, đang rơi |

Viên 3 là chỗ nhảy đôi (bài 4) phát huy tác dụng: bệ 3 cao hơn bệ 2 năm ô và xa năm ô; nhảy thường chỉ đi ngang được khoảng 3.4 ô lúc chạm đỉnh 5.2 unit, cú nhảy thứ hai đưa nhân vật lên `y = 21.2` và đáp gọn tại `x = 36.8`. Để lấy viên 4, nhảy đôi từ mép phải bệ 3 lên đỉnh cột trái (`y = 23.015`), nhảy thường sang cột phải rồi thả xuống.

## Lỗi bộ đếm ngọc đứng im ở 0

Khi chưa có HUD (bài 15), mình gắn tạm `Assets/_Platformer/Scripts/Debug/RoomLog.cs` vào `Room` để log Console (nhớ dùng namespace `Platformer.Debugging` thay vì `Platformer.Debug` để khỏi đụng `UnityEngine.Debug` nha anh em):

```csharp
using UnityEngine;
using Platformer.Level;

namespace Platformer.Debugging
{
    // Temporary: prints what the room reports until the HUD exists.
    public sealed class RoomLog : MonoBehaviour
    {
        [SerializeField] private RoomState room;

        private void OnEnable()
        {
            room.GemChanged += OnGem;
            room.AllCollected += OnAll;
            room.RoomCompleted += OnDone;
        }

        private void OnDisable()
        {
            room.GemChanged -= OnGem;
            room.AllCollected -= OnAll;
            room.RoomCompleted -= OnDone;
        }

        private void OnGem(int collected, int total) => Debug.Log($"Ngọc {collected}/{total}");
        private void OnAll() => Debug.Log("Đủ ngọc, cửa mở");
        private void OnDone() => Debug.Log("Qua phòng");
    }
}
```

Bản `Take()` đầu tiên mình lật `Taken = true` trước khi gọi `room.Collect(this)`:

```csharp
public void Take()
{
    if (Taken) return;
    Taken = true;
    if (room != null) room.Collect(this);
    sr.enabled = false;
    col.enabled = false;
}
```

Chạy thử nhặt hai viên, ngọc biến mất khỏi màn hình nhưng Console chỉ in năm dòng đăng ký ban đầu:

```
Ngọc 0/1
Ngọc 0/2
Ngọc 0/3
Ngọc 0/4
Ngọc 0/5
```

Lý do rất gọn: cả `Take()` lẫn `RoomState.Collect()` đều kiểm tra `Taken` để chống đếm trùng. Vì `Take()` đặt `Taken = true` trước, tới lúc `Collect()` chạy `if (!gems.Contains(gem) || gem.Taken) return;` là thoát im lặng luôn, không tăng bộ đếm mà cũng chẳng phát sự kiện. Chỉ cần đảo thứ tự gọi `room.Collect(this)` trước khi gán `Taken = true` là log chạy mượt cả vòng:

```
Ngọc 0/1
Ngọc 0/2
Ngọc 0/3
Ngọc 0/4
Ngọc 0/5
Ngọc 1/5
Ngọc 2/5
Ngọc 3/5
Ngọc 4/5
Ngọc 5/5
Đủ ngọc, cửa mở
Qua phòng
```

## Cửa thoát

Cắt `Objects/Checkpoints/End_Idle` và `End_Pressed` (448 × 64) thành ô `64 × 64`, pivot `Bottom Center`. Dùng frame bóng trắng `End_Pressed_0` làm trạng thái khoá và 7 frame `End_Idle` cho cúp vàng lúc mở.

Tạo `Assets/_Platformer/Scripts/Level/LevelExit.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D), typeof(SpriteRenderer), typeof(SpriteSequence))]
    public sealed class LevelExit : MonoBehaviour
    {
        [SerializeField] private RoomState room;
        [Header("Looks")]
        [SerializeField] private Sprite lockedSprite;
        [SerializeField] private Sprite[] openFrames;
        [SerializeField, Min(1f)] private float fps = 20f;

        public bool IsOpen { get; private set; }
        public System.Action Entered;

        private SpriteSequence seq;
        private SpriteRenderer sr;

        private void Awake()
        {
            seq = GetComponent<SpriteSequence>();
            sr = GetComponent<SpriteRenderer>();
            GetComponent<Collider2D>().isTrigger = true;
        }

        private void Start()
        {
            if (room == null) room = FindFirstObjectByType<RoomState>();
            seq.Stop();
            if (lockedSprite != null) sr.sprite = lockedSprite;
            if (room != null)
            {
                room.AllCollected += Open;
                if (room.AllGemsCollected) Open();
            }
        }

        private void OnDestroy()
        {
            if (room != null) room.AllCollected -= Open;
        }

        public void Open()
        {
            if (IsOpen) return;
            IsOpen = true;
            if (openFrames != null && openFrames.Length > 0) seq.Play(openFrames, fps, true);
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (!IsOpen) return;
            if (other.GetComponentInParent<Player.PlayerMotor>() == null) return;
            if (room != null) room.Complete();
            Entered?.Invoke();
        }
    }
}
```

`LevelExit` không tự đếm ngọc mà chỉ nghe `AllCollected`, kiểm tra thêm `room.AllGemsCollected` trong `Start` phòng trường hợp đăng ký muộn, và gỡ đăng ký trong `OnDestroy`. Lúc cửa khoá, nhân vật đi xuyên qua không có gì xảy ra; khi mở, chạm vào gọi `room.Complete()` để bài 15 bật bảng qua màn.

Tạo `LevelExit` tại `(59, 2, 0)` trong `Level`: layer `Interactable`, `Sprite Renderer` (`End_Pressed_0`, Order `10`), `Sprite Sequence` (bỏ tick Play On Enable), `Box Collider 2D` (Size `2.5 × 3`, Offset `0, 1.75`, Is Trigger), và `Level Exit` (gắn `Room`, Locked `End_Pressed_0`, Open Frames `End_Idle_0..6`, Fps `20`).

![Inspector của LevelExit: layer Interactable, Sprite Sequence không tự phát, Box Collider 2D trigger offset 0 1.75 size 2.5 3, Level Exit với Room, Locked Sprite End_Pressed_0, 7 Open Frames, Fps 20](/images/posts/unity-platformer/09/exit-inspector.webp)

![Bên trái: chưa đủ 5 ngọc, cúp là bóng trắng, nhân vật đứng xuyên qua. Bên phải: đủ 5 ngọc, cúp vàng sáng](/images/posts/unity-platformer/09/exit-locked-vs-open.webp)

## Kiểm tra

Kết quả đo bằng input thật:

- Chạy vào `Box_1` từ bên trái: dừng tại `x = 18.70`, không vỡ.
- Thả từ `y = 7` xuống `Box_1`: chạm sau 0.26s (chân cao hơn đỉnh thùng 0.015), nảy với vận tốc 20 lên cao 2.7 unit; rơi xuống lần hai sau 0.52s thì thùng vỡ, nhân vật vẫn bật lên rồi rơi xuyên qua xuống sàn.

![Ba khung: giẫm lần 1 thùng chớp trắng và người nảy lên, thùng về dáng cũ, giẫm lần 2 thùng vỡ](/images/posts/unity-platformer/09/stomp-sequence.webp)

- Nhặt 4 viên rồi đi vào cúp trắng: đi xuyên qua, không có `Qua phòng`. Nhặt nốt viên thứ 5: Console in `Ngọc 5/5` và `Đủ ngọc, cửa mở`, cúp sáng vàng; chạy từ `x = 57` chạm mép trigger tại `x = 57.18` (mép phải collider `57.78` chạm mép trái trigger `57.75`) in `Qua phòng`.
- Mẹo kiểm tra nhanh vài ca biên cho chắc ăn: chết ở bẫy sau khi nhặt vài viên thì số ngọc giữ nguyên; nhân bản thêm viên thứ 6 thì Console tự in `Ngọc 0/6`; thử bỏ tick `Interactable × Player` trong bảng va chạm sẽ thấy cờ và cửa tê liệt ngay (xong nhớ tick lại nhé).

Khi làm xong HUD ở bài 15 thì anh em nhớ gỡ `RoomLog` khỏi `Room` đi cho gọn. Hẹn gặp anh em ở bài 10, mình sẽ thêm kẻ địch đi tuần trên bệ và xài lại đúng hàm `StompCheck` vừa viết hôm nay.
