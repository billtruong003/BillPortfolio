---
title: "Platformer #16: Những lỗi không hiện trong Console, và ba công cụ để bắt chúng"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-16-audit-tools
series: "platformer"
order: 16
excerpt: "Script soát 18 scene in ra CLEAN nhưng người đầu tiên mở game lên không qua nổi màn 1. Bài cuối xây dựng ba công cụ audit: đọc alpha pixel thật của sprite, hỏi thẳng Layer Collision Matrix, và chạy playtest bằng input thật, cùng bảng bảy lỗi chỉ lộ ra khi đo từng con số."
coverImage: "/images/posts/unity-platformer/16/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Testing", "Debugging", "Tutorial"]
published: true
featured: false
---

Chào mừng anh em tới bài cuối cùng của series Platformer! Trước khi tổng kết, mình kể nhanh một pha "quê độ" nhớ đời: ngay sau khi build xong ba màn ở bài 15, mình cho chạy script kiểm tra hình học (pivot, collider, sorting layer, cao độ sàn) qua toàn bộ 18 scene và nhận về dòng kết quả mát lòng mát dạ:

```
CLEAN across all 18 scenes
```

Ấy vậy mà vừa gửi link, người chơi thử đầu tiên đã nhắn lại bảo thùng gỗ với lá cờ bị hỏng, không cách nào qua nổi màn 1. Nhìn lại mới thấm: script kia chỉ kiểm tra hình học chứ không kiểm tra luật chơi, còn mấy bài test trước đó toàn gọi thẳng API như `room.Complete()` hay `gem.Take()` mà chưa từng cho nhân vật tự chạy bộ từ điểm spawn tới cửa thoát.

Bài cuối này mình sẽ cùng anh em dựng ba công cụ audit bắt đúng ba lớp lỗi mà Unity Console không bao giờ báo.

## Công cụ 1: đọc pixel thật thay vì ô sprite (`ArtAudit`)

Thùng gỗ chỉ rộng 22 px trong ô 32 (bài 9), boss Brute rộng 27 px lệch phải trong ô 72 (bài 12). Phép kiểm tra theo kích thước ô sẽ bỏ qua cả hai; muốn bắt lệch collider phải đọc alpha thật của từng pixel.

Tạo `Assets/_Platformer/Scripts/Debug/ArtAudit.cs`:

```csharp
#if UNITY_EDITOR
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Platformer.Debugging
{
    public static class ArtAudit
    {
        public static string Run(float tolerance = 0.1f)
        {
            var sb = new StringBuilder();
            var cache = new Dictionary<string, Texture2D>();
            int bad = 0;
            sb.AppendLine($"{"object",-18}{"artBottom",10}{"colBottom",10}{"dy",8}{"dx",8}");
            foreach (var sr in Object.FindObjectsByType<SpriteRenderer>(FindObjectsSortMode.None))
            {
                var col = sr.GetComponent<Collider2D>();
                if (sr.sprite == null || col == null || !col.enabled) continue;

                var s = sr.sprite;
                var path = UnityEditor.AssetDatabase.GetAssetPath(s.texture);
                if (!cache.TryGetValue(path, out var tex))
                {
                    tex = new Texture2D(2, 2);
                    tex.LoadImage(System.IO.File.ReadAllBytes(path));   // the PNG itself, always readable
                    cache[path] = tex;
                }

                // bounding box of the opaque pixels inside this sprite's rect (bottom-left origin)
                var r = s.rect;
                int minX = int.MaxValue, maxX = -1, minY = int.MaxValue;
                for (int y = 0; y < (int)r.height; y++)
                    for (int x = 0; x < (int)r.width; x++)
                        if (tex.GetPixel((int)r.x + x, (int)r.y + y).a > 0.01f)
                        {
                            if (x < minX) minX = x;
                            if (x > maxX) maxX = x;
                            if (y < minY) minY = y;
                        }
                if (maxX < 0) continue;

                var ppu = s.pixelsPerUnit;
                var pos = sr.transform.position;
                float left = minX - s.pivot.x, right = maxX + 1 - s.pivot.x;
                if (sr.flipX) { var l = left; left = -right; right = -l; }
                var artBottom = pos.y + (minY - s.pivot.y) / ppu;
                var artCentreX = pos.x + (left + right) * 0.5f / ppu;

                var b = col.bounds;
                var dy = b.min.y - artBottom;
                var dx = b.center.x - artCentreX;
                var note = "";
                if (Mathf.Abs(dy) > tolerance) note += dy > 0 ? " collider-above-art" : " collider-below-art";
                if (Mathf.Abs(dx) > tolerance) note += " off-centre";
                if (note != "") bad++;
                sb.AppendLine($"{sr.name,-18}{artBottom,10:F3}{b.min.y,10:F3}{dy,8:F3}{dx,8:F3} {note}");
            }
            sb.AppendLine(bad == 0 ? "OK - every collider sits on its art" : $"{bad} mismatched (some can be on purpose)");
            return sb.ToString();
        }
    }
}
#endif
```

`ArtAudit` đọc thẳng file PNG từ đĩa (khỏi cần bật `Read/Write` cho texture), tìm bounding box của các pixel đục (`a > 0.01f`), đổi sang toạ độ thế giới rồi đối chiếu đáy (`dy`) và tâm ngang (`dx`) với `col.bounds`. Lệch quá `0.1` unit (`1.6` pixel ở 16 PPU) sẽ bị gắn cờ ngay. Nhớ gọi `ArtAudit.Run()` trong **Play mode** nhé các bạn (qua một menu Editor nhỏ hoặc gọi tạm trong `Start` rồi in Console), vì Charger, Cannon, Flyer và Boss chỉ áp kích thước collider từ `EnemyData` lúc `Awake`.

Kết quả trên màn 3 lúc Play:

```
object             artBottom colBottom      dy      dx
Enemy_Cannon          17.000    17.000   0.000   0.125  off-centre
Gem_4                  5.250     5.024  -0.226   0.000  collider-below-art
Checkpoint_2           2.000     2.200   0.200   0.000  collider-above-art
Box_2                  2.000     2.000   0.000   0.000
Enemy_Jumper1_A        7.000     7.000   0.000   0.000
Trap_A                 2.000     2.050   0.050   0.000
Enemy_Flyer            8.774     9.012   0.238  -0.031  collider-above-art
LevelExit              2.250     2.250   0.000   0.000
Enemy_Charger          2.000     2.000   0.000   0.031
Player                 2.015     2.015   0.000  -0.031
Boss_Brute             2.000     2.000   0.000   0.000
...
9 mismatched (some can be on purpose)
```

Các cảnh báo trên đều có chủ đích (ngọc mở rộng vùng nhặt, cờ thụt lên khỏi chân cột, Flyer bỏ qua hàng gai treo dưới, nòng pháo lệch trái 2 px). Khi tái hiện hai lỗi cũ ở bài 9 và bài 12 (thùng pivot giữa ô, boss collider 72 px), công cụ bắt trúng ngay độ lệch 5 px (`-0.313`) và `0.780` unit:

```
object             artBottom colBottom      dy      dx
Box_1                  2.313     2.000  -0.313   0.000  collider-below-art
Boss_Brute             2.000     2.200   0.200  -0.780  collider-above-art off-centre
```

## Công cụ 2: hỏi thẳng bảng va chạm (`ReachAudit`)

Ô `Player × Default` bị bỏ tick trong Layer Collision Matrix khiến thùng, cờ và cửa thoát tê liệt mà không có bất kỳ log nào (bài 9):

![Ô hàng Default cột Player trong Layer Collision Matrix bị bỏ trống](/images/posts/unity-platformer/09/collision-matrix.webp)

Tạo `Assets/_Platformer/Scripts/Debug/ReachAudit.cs` (chạy được cả trong Edit mode) để quét mọi gameplay object người chơi phải chạm được và hỏi thẳng `Physics2D.GetIgnoreLayerCollision`:

```csharp
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Platformer.Debugging
{
    public static class ReachAudit
    {
        public static string Run()
        {
            var sb = new StringBuilder();
            var playerGo = Object.FindFirstObjectByType<Player.PlayerMotor>();
            if (playerGo == null) return "no player in this scene";
            int p = playerGo.gameObject.layer;
            sb.AppendLine($"player layer = {LayerMask.LayerToName(p)}({p})");

            var problems = new List<string>();
            foreach (var go in Object.FindObjectsByType<GameObject>(FindObjectsInactive.Include, FindObjectsSortMode.None))
            {
                var col = go.GetComponent<Collider2D>();
                if (col == null) continue;

                var mustTouch =
                    go.GetComponent<Level.Collectible>() != null ||
                    go.GetComponent<Level.Checkpoint>() != null ||
                    go.GetComponent<Level.LevelExit>() != null ||
                    go.GetComponent<Level.BreakableBox>() != null ||
                    go.GetComponent<Level.Hazard>() != null ||
                    go.GetComponent<Enemies.PatrolEnemy>() != null ||
                    go.GetComponent<Enemies.ChargerEnemy>() != null ||
                    go.GetComponent<Enemies.CannonEnemy>() != null ||
                    go.GetComponent<Enemies.FlyerEnemy>() != null ||
                    go.GetComponent<Enemies.BossBrute>() != null;
                if (!mustTouch) continue;

                var blocked = Physics2D.GetIgnoreLayerCollision(p, go.layer);
                var line = $"{go.name,-16} layer={LayerMask.LayerToName(go.layer),-12} {(blocked ? "UNREACHABLE" : "ok")}";
                sb.AppendLine("  " + line);
                if (blocked) problems.Add(go.name);
            }
            sb.AppendLine(problems.Count == 0
                ? "OK - every interactive object is reachable by the player"
                : "BROKEN - player ignores: " + string.Join(", ", problems));
            return sb.ToString();
        }
    }
}
```

Trên màn 3 đã sửa:

```
player layer = Player(6)
  Gem_3            layer=Pickup       ok
  Trap_B           layer=Hazard       ok
  Boss_Brute       layer=Enemy        ok
  Checkpoint_2     layer=Interactable ok
  LevelExit        layer=Interactable ok
  Box_2            layer=Ground       ok
  ...
OK - every interactive object is reachable by the player
```

Khi đưa thử thùng, cờ và cửa về `Default`:

```
  Checkpoint_2     layer=Default      UNREACHABLE
  LevelExit        layer=Default      UNREACHABLE
  Box_2            layer=Default      UNREACHABLE
  Checkpoint_1     layer=Default      UNREACHABLE
  Box_1            layer=Default      UNREACHABLE
BROKEN - player ignores: Checkpoint_2, LevelExit, Box_2, Checkpoint_1, Box_1
```

## Công cụ 3: chạy bằng input thật (`Playtest`)

Để đẩy input kịch bản vào đúng pipeline của `PlayerMotor` (coyote time, jump buffer, jump cut, wall jump), thêm 3 field test vào `PlayerMotor`:

```csharp
// ---- test hook (lab only) ----
public bool UseTestInput;
public float TestMove;
public bool TestJumpHeld;
private bool prevTestJumpHeld;
```

Đầu `Update` bỏ qua bàn phím khi đang test:

```csharp
if (UseTestInput) return;
```

Đầu `FixedUpdate` bơm input test và tự kích hoạt jump buffer tại cạnh nhấn:

```csharp
if (UseTestInput)
{
    MoveInput = TestMove;
    JumpHeld = TestJumpHeld;
    if (TestJumpHeld && !prevTestJumpHeld) bufferCounter = jumpBufferTime;
    prevTestJumpHeld = TestJumpHeld;
    UpdateFacing();   // Update returned early, so turn the character here
}
```

Tạo `Assets/_Platformer/Scripts/Debug/Playtest.cs`:

```csharp
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Platformer.Debugging
{
    [DefaultExecutionOrder(-60)]   // set test input before PlayerMotor reads it
    public sealed class Playtest : MonoBehaviour
    {
        [System.Serializable]
        public struct Step
        {
            public float seconds;
            public float move;          // -1 left, 0 still, 1 right
            public float jumpAt;        // seconds into this step, -1 for none
            public float jumpHold;
        }

        public bool Running { get; private set; }
        public string Log => log.ToString();
        public int Deaths { get; private set; }

        private readonly StringBuilder log = new StringBuilder();
        private readonly List<Step> steps = new List<Step>();
        private Player.PlayerMotor motor;
        private Player.PlayerLife life;
        private Level.RoomState room;
        private Rigidbody2D body;
        private int index;
        private float stepT, totalT;
        private float savedMaxDelta;

        public void Begin(Vector2 startAt, params Step[] plan)
        {
            motor = FindFirstObjectByType<Player.PlayerMotor>();
            life = FindFirstObjectByType<Player.PlayerLife>();
            room = FindFirstObjectByType<Level.RoomState>();
            body = motor.GetComponent<Rigidbody2D>();

            log.Clear(); steps.Clear(); steps.AddRange(plan);
            index = 0; stepT = 0f; totalT = 0f; Deaths = 0; Running = true;

            body.position = startAt; body.linearVelocity = Vector2.zero;
            Physics2D.SyncTransforms();
            motor.RefreshGround();
            motor.UseTestInput = true;

            // a slow editor frame lets Unity run many physics steps at once, which would
            // desynchronise frame-driven input from the steps it is meant for
            savedMaxDelta = Time.maximumDeltaTime;
            Time.maximumDeltaTime = Time.fixedDeltaTime;

            Hook(true);
            Write("begin at " + startAt.ToString("F2"));
        }

        private void Hook(bool on)
        {
            if (life != null) { if (on) life.Died += OnDied; else life.Died -= OnDied; }
            if (room != null)
            {
                if (on) { room.GemChanged += OnGem; room.AllCollected += OnAllGems; room.RoomCompleted += OnRoomDone; }
                else { room.GemChanged -= OnGem; room.AllCollected -= OnAllGems; room.RoomCompleted -= OnRoomDone; }
            }
            foreach (var b in FindObjectsByType<Level.BreakableBox>(FindObjectsInactive.Include, FindObjectsSortMode.None))
            { if (on) b.BrokenEvent += OnBox; else b.BrokenEvent -= OnBox; }
            if (on) Level.Checkpoint.Activated += OnCheckpoint; else Level.Checkpoint.Activated -= OnCheckpoint;
            var exit = FindFirstObjectByType<Level.LevelExit>(FindObjectsInactive.Include);
            if (exit != null) { if (on) exit.Entered += OnExit; else exit.Entered -= OnExit; }
        }

        private void Write(string s) => log.AppendLine($"[{totalT:0.00}s @({body.position.x:0.0},{body.position.y:0.0})] {s}");

        private void OnDied(string reason) { Deaths++; Write("DIED: " + reason); }
        private void OnGem(int c, int t) { if (c > 0) Write($"gem {c}/{t}"); }
        private void OnAllGems() => Write("ALL GEMS - exit should open");
        private void OnRoomDone() => Write("ROOM COMPLETE");
        private void OnBox(Level.BreakableBox b) => Write("box broken: " + b.name);
        private void OnCheckpoint(Level.Checkpoint c) => Write("checkpoint: " + c.name + " respawn=" + c.RespawnPoint.ToString("F2"));
        private void OnExit() => Write("EXIT ENTERED");

        private void FixedUpdate()
        {
            if (!Running) return;
            if (index >= steps.Count) { Finish(); return; }

            var s = steps[index];
            motor.TestMove = s.move;
            motor.TestJumpHeld = s.jumpAt >= 0f && stepT >= s.jumpAt && stepT < s.jumpAt + s.jumpHold;

            stepT += Time.fixedDeltaTime;
            totalT += Time.fixedDeltaTime;
            if (stepT >= s.seconds) { Write($"step {index} done (move {s.move})"); index++; stepT = 0f; }
        }

        private void Finish()
        {
            Running = false;
            motor.TestMove = 0f; motor.TestJumpHeld = false; motor.UseTestInput = false;
            Time.maximumDeltaTime = savedMaxDelta;
            Hook(false);
            Write("end");
        }

        public void Abort() { if (Running) Finish(); }
    }
}
```

`Playtest` khóa tạm `Time.maximumDeltaTime = Time.fixedDeltaTime` trong lúc chạy để một frame chậm của Editor không dồn nhiều bước vật lý liên tiếp làm lệch nhịp kịch bản input, rồi trả lại giá trị cũ ở `Finish()`.

Lần chạy đầu trên màn 1 khi lỗi bảng va chạm còn nguyên (đi thẳng sang phải 2.9s qua `Checkpoint_1` x=12, `Box_1` x=20, `Checkpoint_2` x=22, `Box_2` x=28):

```
[0.00s @(6.0,2.0)] begin at (6.00, 2.00)
[1.62s @(20.0,2.0)] step 0 done (move 1)
[2.94s @(29.4,2.0)] step 1 done (move 1)
[2.94s @(29.4,2.0)] end
```

Không có bất kỳ sự kiện nào nổ ra luôn: chỉ 6 giây chạy input thật đã lột trần trọn vẹn ba lỗi (thùng không chặn, cờ không kéo, cửa không nhận) mà cả dàn test gọi API trước đó bỏ lọt suốt mười mấy bài.

![Nhân vật đứng ngay giữa thùng gỗ ở x = 20, như thể thùng không tồn tại](/images/posts/unity-platformer/16/walk-through-box.webp)

Sau khi sửa xong bảng va chạm, mình cho chạy 5 chặng input thật qua hết màn 1 với 0 lần chết:

```
[1.06s @(10.9,7.1)] gem 1/5                     nhảy từ sàn lên bệ 1
[0.84s @(27.5,13.5)] gem 2/5                    trên bệ 2, nhảy qua bẫy B
[1.14s @(36.8,17.0)] gem 3/5                    từ bệ 2 nhảy đôi lên bệ 3
[0.70s @(29.1,3.8)] gem 4/5                     nhảy thấp qua thùng 2
[0.78s @(55.8,6.0)] gem 5/5                     nhảy qua cột phải
[0.78s @(55.8,6.0)] ALL GEMS - exit should open
[1.00s @(57.7,5.2)] ROOM COMPLETE
[1.00s @(57.7,5.2)] EXIT ENTERED
```

Lưu ý khi viết kịch bản nhảy đôi: phải tách thành hai bước có khoảng nhả nút ở giữa, vì giữ `TestJumpHeld = true` liên tục sẽ không tạo cạnh nhấn mới cho cú nhảy thứ hai.

## Hai họ lỗi lặp lại trong series

1. **Giả định thứ tự khởi tạo** (4 lần ở bài 8, 13, 15): xử lý bằng cách đọc dữ liệu object khác trong `Start`, phát lại sự kiện khi tổng đổi, hoặc tự `GetComponent` lúc cần.
2. **Đo tín hiệu tuần hoàn trong cửa sổ dài hơn chu kỳ** (3 lần): so ảnh nền lặp chu kỳ 4 unit đo nhầm parallax `0.25` thành `0.75`; đo drift trong 8s > chu kỳ `6.67s` ra `0.097` thay vì `0.6` (bài 14); đo hai lớp nền chồng nhau ra `0.48` không thuộc lớp nào. Luôn kiểm tra chu kỳ trước khi chọn cửa sổ đo.

## Bảy lỗi lộ ra khi dựng lại và đo từng số

Khi dựng lại từng bài trong project sạch và buộc mọi khẳng định phải có số đo thực tế, lộ thêm 7 lỗi mà cả Console lẫn ba công cụ trên chưa từng chạm tới:

| Bài | Lỗi phát hiện | Lý do các lần soát trước lọt |
|---|---|---|
| 11 | Charger lao qua mép bệ rồi bay ngang giữa không trung | Chưa từng cho nó lao thử từ một bệ cao |
| 11 | Đạn pháo sinh bên trong cột rồi trả về pool ngay lập tức | Pool vẫn đếm đủ phát bắn dù không viên nào bay ra |
| 11 | Flyer bổ nhào dừng cách đầu nhân vật `0.38` unit | Vẫn bổ nhào đúng nhịp nhưng không chạm tới mục tiêu đứng yên |
| 12 | Cờ `stompableOnlyWhenVulnerable` trên asset boss không ai đọc | Hành vi tình cờ trùng với giá trị cờ đang bật |
| 13 | `SpriteFlash` tô trắng lên sprite vốn trắng, boss không chớp | Code chạy sạch nhưng không tạo thay đổi thị giác |
| 13 | `1.2` giây bất tử của bài 8 hoàn toàn vô hình | `GraceUntil` được ghi nhưng không script nào đọc để nhấp nháy |
| 14 | Nền đọc vị trí camera của frame trước | Lệch một nhịp, chỉ lộ khi camera tăng tốc |

Công cụ audit giúp chặn lỗi cũ quay lại; còn để bắt lỗi mới thì mọi giả định gameplay đều nên được kiểm chứng bằng số đo thực tế. Toàn bộ bản vá đợt này mình đã kiểm kỹ trong Editor, anh em nhớ build lại WebGL để xác nhận thêm một vòng trên trình duyệt cho yên tâm nhé.

## Kết series

Cảm ơn anh em đã đồng hành trọn vẹn 17 bài của series Platformer! Nhìn lại cả chặng đường từ lúc loay hoay sửa import sprite pixel art cho tới khi xuất được con game 3 màn chạy mượt trên WebGL cũng đã tay phết: nhân vật đủ bài coyote time, jump buffer, nhảy đôi, bám/bật tường và 3 profile `PlayerData`; camera hai tầng kẹp phòng và rung an toàn trong `shakeMargin`; bốn loại địch cùng trận boss Brute dùng chung `StompCheck` và `Probe`; lớp `GameFeel` tách rời hoàn toàn khỏi gameplay; tái sử dụng gọn gàng `PrefabPool` và `CameraShake` từ series shmup; và cuối cùng là bộ ba công cụ audit (`ArtAudit`, `ReachAudit`, `Playtest`) thay cho việc đợi người chơi đi báo lỗi giùm.

Chúc anh em tự tay dựng được những màn chơi platformer thật "đã tay" từ bộ nền tảng này. Hẹn gặp lại mọi người ở các series tiếp theo nha!
