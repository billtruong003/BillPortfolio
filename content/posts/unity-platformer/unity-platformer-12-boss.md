---
title: "Platformer #12: Boss thắng bằng chân, không bằng vũ khí"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-12-boss
series: "platformer"
order: 12
excerpt: "Nhân vật không có vũ khí nên boss phải tự tạo sơ hở: khựng báo hiệu, lao tới, đâm vách, đứng thở dốc. Ba lần giẫm với nhịp nhanh dần sau mỗi đòn, collider đặt theo thân chứ không theo ô 72 pixel, và lỗi tách Vulnerable với Dangerous."
coverImage: "/images/posts/unity-platformer/12/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Boss", "State Machine", "Tutorial"]
published: true
featured: false
---

Tới bài 12 rồi, làm boss thôi anh em! Có một điểm khá thú vị ở bộ art này là nhân vật của mình không có vũ khí hay động tác đánh đấm gì cả, chỉ biết chạy, nhảy và giẫm. Thế nên trận boss Brute không đi theo kiểu đứng xa spam đạn bào máu, mà phải thiết kế để chính con boss tự lộ sơ hở: khựng lại báo hiệu, lao hết tốc lực đâm vào vách rồi đứng thở dốc chờ anh em nhảy xuống giẫm.

![Bốn khung trận đấu: boss khựng lại báo hiệu, lao tới với chiếc lưỡi quét ra, đâm vách và đứng thở dốc trong lúc người chơi nhảy lên, người chơi giẫm trúng và boss chớp trắng](/images/posts/unity-platformer/12/boss-cycle.webp)

## Vòng trận và nhịp nhanh dần

Boss sẽ lao qua lại giữa hai vách theo nhịp đọc được (chứ không đuổi bám sát nhân vật), để đỉnh vách lúc nào cũng là điểm an toàn cho anh em đứng căn thời cơ:

| Trạng thái | Hành vi | Thời lượng | Khi chạm vào |
|---|---|---|---|
| `Idle` | Chờ nhân vật vào đấu trường | tới khi thấy người | Chết |
| `Telegraph` | Đứng khựng báo hiệu | `0.9 s` | Chết |
| `Charge` | Lao về phía trước `13` unit/giây | tới khi đâm vách | Chết |
| `Recover` | Đứng thở dốc sau cú đâm | `1.8 s` | **Giẫm được** |
| `Hurt` | Chớp sau khi bị giẫm | `0.8 s` | An toàn |
| `Dead` | Nằm xuống, tắt collider | | An toàn |

Ba thông số chốt nhịp trận đấu: `Telegraph 0.9s` là thời gian phản ứng (xuống `0.3s` không kịp né, lên `2s` bị lê thê); `Charge 13` unit/giây nhanh hơn tốc độ chạy `9` nên không thể chạy thoát mà phải nhảy lên vách; `Recover 1.8s` vừa đủ nhảy xuống trừng phạt (kéo lên `4s` trận sẽ chán). Hết `Recover` hoặc `Hurt`, boss quay đầu vào `Telegraph`.

Thay vì phải vẽ hay code thêm chiêu thức mới cho từng pha, mình dùng một mẹo nhỏ nhưng cực hiệu quả: sau mỗi lần boss trúng đòn, cả `Telegraph` lẫn `Recover` đều nhân với `rampPerHit = 0.75` để nhịp trận siết dần lại, đánh tới pha cuối tim đập rõ nhanh hơn hẳn:

| Lần trúng đòn | Telegraph | Recover |
|---|---|---|
| 0 (mở trận) | `0.90 s` | `1.80 s` |
| Sau 1 lần | `0.68 s` | `1.35 s` |
| Sau 2 lần | `0.51 s` | `1.01 s` |

## Đấu trường

Nhân bản scene hiện tại thành `Room_Boss` (`Ctrl+D` trong Project), xoá `Enemy_Cannon` trên cột phải. Dùng Tile Palette **Eraser (D)** xoá sạch hai cột cao ở `x = 48..49` và `x = 54..55` (`y = 2..22`), rồi dùng **Brush (B)** với `RT_Grass` tô khối vách 4 × 4 ở `x = 48..51, y = 2..5`.

![Scene view: bên trái là khối vách 4 ô, mặt trên ở y = 6; bên phải là đấu trường từ x 52 tới 62 với boss đứng ở x 58 trước cúp](/images/posts/unity-platformer/12/arena.webp)

Vách cao 4 ô thấp hơn cú nhảy thường (`5.2` unit) để nhân vật đứng chờ gọn trên đỉnh `y = 6`, còn đấu trường rộng 10 ô (`x = 52..62`) chứa sẵn Ngọc 4 và cửa thoát. Nhắn nhẹ một lưu ý dễ dính chưởng cho anh em: sửa tile bằng Tile Palette thì Unity tự cập nhật collider, nhưng nếu sửa tile bằng code lúc runtime thì `TilemapCollider2D` không tự báo đổi và `CompositeCollider2D` vẫn giữ tường vô hình cũ; lúc đó phải ép dựng lại hình như thế này:

```csharp
tilemapCollider.enabled = false;
tilemapCollider.enabled = true;
composite.GenerateGeometry();
```

## Pivot và collider theo thân (ô 72 × 48)

Cắt 5 sheet trong `Enemies/Brute` (`Idle`, `Run`, `Run_Attack`, `Attack`, `Hit`) theo Grid By Cell Size `72 × 48`. Soi kỹ ô sprite sẽ thấy thân boss chỉ rộng 27 pixel ở nửa phải (`35..62`, tâm `48.5`), khoảng trống bên trái dành cho chiếc lưỡi quét ra trong `Run_Attack` và `Attack`:

![Hai ô 72 x 48 phóng to: ở Idle thân con boss nằm lệch về nửa phải ô, tâm thân ở 48.5 pixel trong khi tâm ô ở 36 pixel; ở Run_Attack chiếc lưỡi quét ra tới tận mép trái ô](/images/posts/unity-platformer/12/brute-cell.webp)

Nếu dùng `Bottom Center` (`x = 36`), pivot lệch trái tới `12.5` pixel (`0.78` unit). Bản đầu mình còn lỡ đặt collider `2.6 × 2.6` theo nguyên ô, thế là nhân vật đứng cách xa nửa ô bên trái vẫn lăn ra chết, còn nhảy đúng đầu boss lại hụt vào khoảng không:

![Collider theo ô 2.6 x 2.6 màu đỏ lệch hẳn sang trái và cao quá đầu boss, collider theo thân 1.7 x 1.6 màu xanh ôm vừa con boss](/images/posts/unity-platformer/12/collider-cell-vs-body.webp)

Lúc Slice cả 5 sheet, anh em đặt **Pivot** `Custom` ở `(0.6736, 0)` (`48.5 / 72`) rồi bấm **Apply**: nhờ vậy khi `flipX` lật hướng, thân boss xoay quanh đúng tâm thân mà không bị nhảy vị trí. Collider trong `Enemy_Brute` mình thu gọn về `1.7 × 1.6`, offset `(0, 0.8)`.

## EnemyData của Brute

Tạo `Enemy_Brute` (**Create > Platformer > Enemy Data**): gán `Idle` (11), `Walk` là `Run` (12), `Attack` là `Run_Attack` (12), `Hit` (5), bỏ trống Charge và Stun; đặt `Sight Range 20`, `Sight Height 6` (tạo hộp `40 × 12` quanh boss để nhận biết nhân vật đã vào phòng); `Bounce Velocity 22` (cao hơn địch thường `20` để sau cú giẫm đủ tầm lùi về đỉnh vách); bật `Stompable Only When Vulnerable`.

![Inspector của Enemy_Brute: Display Name Brute, Collider Size 1.7 1.6, Offset 0 0.8, Move Speed 3, Charge Speed 13, Sight Range 20, Sight Height 6, Telegraph 0.9, Bounce Velocity 22, Stompable Only When Vulnerable bật, Idle 11, Walk 12, Attack 12, Hit 5](/images/posts/unity-platformer/12/brute-data-inspector.webp)

## BossBrute.cs

Tạo `Assets/_Platformer/Scripts/Enemies/BossBrute.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Enemies
{
    [RequireComponent(typeof(Rigidbody2D), typeof(BoxCollider2D), typeof(SpriteRenderer))]
    [RequireComponent(typeof(SpriteSequence))]
    public sealed class BossBrute : MonoBehaviour
    {
        public enum State { Idle, Telegraph, Charge, Recover, Hurt, Dead }

        [Header("Data")]
        [SerializeField] private EnemyData data;
        [SerializeField] private LayerMask groundMask;
        [SerializeField] private LayerMask playerMask;
        [SerializeField] private int startDirection = -1;

        [Header("Fight")]
        [SerializeField, Min(1)] private int maxHealth = 3;
        [Tooltip("Seconds the boss stands open after a charge. Shrinks as health drops.")]
        [SerializeField, Min(0.1f)] private float recoverSeconds = 1.8f;
        [Tooltip("Each hit multiplies telegraph and recover time by this. Below 1 = fight speeds up.")]
        [SerializeField, Range(0.4f, 1f)] private float rampPerHit = 0.75f;
        [SerializeField, Min(0f)] private float hurtSeconds = 0.8f;

        [Header("Sensing")]
        [SerializeField, Min(0.02f)] private float wallThickness = 0.15f;
        [SerializeField, Min(0f)] private float wallMargin = 0.25f;
        [SerializeField, Min(0f)] private float wallProbeOffset = 0.05f;

        public State Current { get; private set; } = State.Idle;
        public int Health { get; private set; }
        public int Direction { get; private set; }
        public bool Vulnerable => Current == State.Recover;
        public bool Dangerous => Current == State.Idle || Current == State.Telegraph || Current == State.Charge;
        public EnemyData Data => data;
        public System.Action<int, int> HealthChanged;   // current, max
        public System.Action Defeated;

        private Rigidbody2D body;
        private BoxCollider2D box;
        private SpriteRenderer sr;
        private SpriteSequence seq;
        private float stateUntil;
        private int hitsTaken;

        private float Ramp => Mathf.Pow(rampPerHit, hitsTaken);

        private void Awake()
        {
            body = GetComponent<Rigidbody2D>();
            box = GetComponent<BoxCollider2D>();
            sr = GetComponent<SpriteRenderer>();
            seq = GetComponent<SpriteSequence>();
            body.bodyType = RigidbodyType2D.Kinematic;
            body.freezeRotation = true;
            Direction = startDirection >= 0 ? 1 : -1;
            Health = maxHealth;
            if (data != null) { box.size = data.colliderSize; box.offset = data.colliderOffset; }
        }

        private void OnEnable()
        {
            Health = maxHealth; hitsTaken = 0;
            Enter(State.Idle);
            HealthChanged?.Invoke(Health, maxHealth);
        }

        private void FixedUpdate()
        {
            if (data == null || Current == State.Dead) return;

            switch (Current)
            {
                case State.Idle:
                    if (PlayerInRoom()) Enter(State.Telegraph);
                    break;
                case State.Telegraph:
                    if (Time.time >= stateUntil) Enter(State.Charge);
                    break;
                case State.Charge:
                    if (WallAhead()) { Enter(State.Recover); break; }
                    body.MovePosition(body.position + new Vector2(Direction * data.chargeSpeed * Time.fixedDeltaTime, 0f));
                    break;
                case State.Recover:
                    if (Time.time >= stateUntil) { Direction = -Direction; Enter(State.Telegraph); }
                    break;
                case State.Hurt:
                    if (Time.time >= stateUntil) { Direction = -Direction; Enter(State.Telegraph); }
                    break;
            }
            sr.flipX = Direction > 0;
        }

        private void Enter(State s)
        {
            Current = s;
            switch (s)
            {
                case State.Idle:
                    Play(data.idle, true);
                    break;
                case State.Telegraph:
                    stateUntil = Time.time + data.telegraphSeconds * Ramp;
                    Play(data.idle, true);
                    break;
                case State.Charge:
                    Play(data.attack, true);          // Run_Attack
                    break;
                case State.Recover:
                    stateUntil = Time.time + recoverSeconds * Ramp;
                    Play(data.walk, true);            // Run, standing still = visibly winded
                    break;
                case State.Hurt:
                    stateUntil = Time.time + hurtSeconds;
                    Play(data.hit, false);
                    break;
                case State.Dead:
                    Play(data.hit, false);
                    break;
            }
        }

        private void Play(Sprite[] frames, bool loop)
        {
            if (seq == null || frames == null || frames.Length == 0) return;
            seq.Play(frames, data.fps, loop);
        }

        private bool PlayerInRoom()
        {
            var b = box.bounds;
            var size = new Vector2(data.sightRange * 2f, data.sightHeight * 2f);
            return Physics2D.OverlapBox(b.center, size, 0f, playerMask) != null;
        }

        private bool WallAhead() => Probe.WallAhead(box, Direction, groundMask, wallThickness, wallMargin, wallProbeOffset);

        private void OnCollisionEnter2D(Collision2D c) => Touch(c.collider);
        private void OnTriggerEnter2D(Collider2D c) => Touch(c);

        private void Touch(Collider2D other)
        {
            if (Current == State.Dead) return;
            var motor = other.GetComponentInParent<Player.PlayerMotor>();
            if (motor == null) return;

            var open = Vulnerable || !data.stompableOnlyWhenVulnerable;
            if (open && StompCheck.IsStomp(other, box, motor.Velocity))
            {
                var rb = motor.GetComponent<Rigidbody2D>();
                if (rb != null) rb.linearVelocity = new Vector2(rb.linearVelocity.x, data.bounceVelocity);
                TakeHit();
            }
            else if (Dangerous)
            {
                var life = other.GetComponentInParent<Player.PlayerLife>();
                if (life != null) life.Kill(data.displayName);
            }
        }

        public void TakeHit()
        {
            if (Current == State.Dead) return;
            Health--; hitsTaken++;
            HealthChanged?.Invoke(Health, maxHealth);
            if (Health <= 0) { Die(); return; }
            Enter(State.Hurt);
        }

        private void Die()
        {
            Current = State.Dead;
            box.enabled = false;
            Play(data.hit, false);
            Defeated?.Invoke();
        }

        private void OnDrawGizmosSelected()
        {
            var bc = GetComponent<BoxCollider2D>();
            if (bc == null) return;
            var b = bc.bounds;
            Gizmos.color = Vulnerable ? Color.green : Color.red;
            Gizmos.DrawWireCube(b.center, b.size);
        }
    }
}
```

Boss ráp lại toàn bộ thành phần đã có (`StompCheck`, `Probe`, `SpriteSequence`, `EnemyData`), chỉ thêm ba phần riêng: `Ramp = Mathf.Pow(rampPerHit, hitsTaken)` thu gọn thời lượng sau mỗi đòn; `Recover` phát dãy `Run` tại chỗ (chân chạy mà người đứng yên đọc ra dáng hụt hơi vì bộ art không có sheet `Stun`); và hai sự kiện `HealthChanged`, `Defeated` để bài 13 và 15 đăng ký nghe.

### Tách Vulnerable và Dangerous

Bản `Touch` đầu tiên mình viết theo kiểu nhị phân (giẫm lúc `Vulnerable` thì trúng, mọi trường hợp rơi vào `else` đều giết nhân vật):

```csharp
if (Vulnerable && StompCheck.IsStomp(other, box, motor.Velocity))
{
    // bounce, TakeHit
}
else
{
    var life = other.GetComponentInParent<Player.PlayerLife>();
    if (life != null) life.Kill(data.displayName);
}
```

Log thực tế khi nhân vật nhảy xuống giẫm boss rồi giữ yên trên đầu:

```
1.98  state=Recover vulnerable=True  playerBottom=3.615 bossTop=3.600 isStomp=True
1.98  boss hp 2/3
2.56  state=Hurt    vulnerable=False playerBottom=3.615 bossTop=3.600 isStomp=True
2.56  player died: Brute
```

Địch thường chết ngay sau cú giẫm đầu tiên nên chẳng bao giờ có lần chạm thứ hai. Boss thì khác: nó còn sống và chuyển pha sang `Hurt`. Đúng 0.58s sau nhân vật rơi lại lên đầu boss lúc `Vulnerable == false`, lọt thẳng vào nhánh `else` rồi chết oan ngay vì chính cú đánh trúng của mình. Vậy nên phải tách rạch ròi `Vulnerable` (chỉ `Recover` mới nhận sát thương) khỏi `Dangerous` (chỉ `Idle`, `Telegraph`, `Charge` mới giết nhân vật). Còn lúc boss đang `Recover`, `Hurt` hay `Dead` thì chạm ngang hay rơi trúng đều an toàn hết nhé anh em.

### Hộp dò vách suy từ collider

Lỗi thứ hai từng làm mình đứng hình vài phút: bản đầu gõ cứng chiều cao hộp dò `2.0` quanh tâm collider. Khi thu collider về `1.7 × 1.6`, tâm collider hạ xuống `0.8` trên chân khiến hộp cao `2.0` thò xuống dưới mặt cỏ `0.2` unit. Kết quả là boss vừa vào `Charge` đã tưởng chính mặt sàn là vách và đứng im ru tại chỗ. Chuyển sang `Probe.WallAhead` thì chiều cao tự tính thành `1.6 - 2 × 0.25 = 1.1`, nằm gọn lỏn trong thân boss.

![Bên trái con boss là hộp dò cao 2.0 màu đỏ thò xuống dưới mặt cỏ; bên phải là hộp dò tính từ collider, cao 1.1, nằm gọn trong chiều cao thân](/images/posts/unity-platformer/12/probe-typed-vs-derived.webp)

## Dựng boss

Trong `Enemies`, tạo `Boss_Brute` tại `(58, 2, 0)`: layer `Enemy`, `Sprite Renderer` (`Idle_0`, Sorting `Enemies`), `Sprite Sequence` (bỏ tick Play On Enable), `Rigidbody 2D` Kinematic Freeze Rotation Z, `Box Collider 2D` (để mặc định, `EnemyData` ghi đè lúc `Awake`), và `Boss Brute` gắn `Enemy_Brute`, Ground Mask `Ground`, Player Mask `Player`, Start Direction `-1`.

![Inspector của Boss Brute: Data Enemy_Brute, Ground Mask Ground, Player Mask Player, Start Direction -1, Max Health 3, Recover Seconds 1.8, Ramp Per Hit 0.75, Hurt Seconds 0.8, Wall Thickness 0.15, Wall Margin 0.25, Wall Probe Offset 0.05](/images/posts/unity-platformer/12/boss-inspector.webp)

## Kiểm tra

Cho nhân vật đứng trên đỉnh vách `x = 49.6`, mỗi lần boss đâm vách trái nhảy xuống giẫm và cố tình ở lại trên đầu 0.7s (ép chạm lần hai trong lúc `Hurt`) rồi lùi về vách:

| Thời điểm | Sự kiện |
|---|---|
| `0.02 s` | `Telegraph` (nhân vật đã nằm trong hộp 40 × 12) |
| `0.94 s` | `Charge` (khựng `0.92s`) |
| `1.34 s` | `Recover` tại `x = 53.06`, sát vách trái |
| `1.98 s` | Giẫm lần 1: máu `3 -> 2`, nảy vận tốc `22` |
| `2.56 s` | Chạm lần hai lúc `Hurt`: không chết |
| `2.82 -> 3.50 s` | `Telegraph` `0.68s`, rồi lao sang phải |
| `4.14 -> 5.50 s` | `Recover` tại `x = 61.12`, sát tường phải (`1.36s`) |
| `7.46 s` | Giẫm lần 2: máu `2 -> 1` |
| `8.28 -> 8.80 s` | `Telegraph` `0.52s` |
| `9.44 -> 10.46 s` | `Recover` `1.02s` |
| `12.26 s` | Giẫm lần 3: máu `1 -> 0`, boss chết |

Hai điểm dừng `53.06` và `61.12` khớp kỳ vọng `53.05` và `60.95` (`mặt vách ± (0.85 + 0.05 + 0.15)`, sai số bên phải 0.17 nhỏ hơn một bước lao `0.26` unit), và các mốc thời gian khớp bảng `Ramp` trong vòng một bước vật lý. Lúc Play anh em thử chọn `Boss_Brute` trong Scene view, nhìn khung gizmo đổi đỏ khi nguy hiểm và bật xanh lúc `Recover` rất trực quan.

Xong trọn vẹn trận boss 3 pha nhịp nhanh dần rồi nha các bạn. Sang bài 13 mình sẽ gắn thêm rung camera, chớp sprite, âm thanh và nhấp nháy bất tử bằng một lớp phản hồi đứng hoàn toàn bên ngoài, không đụng vào một dòng code gameplay nào luôn.
