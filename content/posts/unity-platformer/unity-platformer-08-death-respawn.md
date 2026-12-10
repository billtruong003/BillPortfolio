---
title: "Platformer #8: Chết và hồi sinh mà không load lại scene"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-08-death-respawn
series: "platformer"
order: 8
excerpt: "Bẫy, checkpoint, và một chuỗi chết rồi hồi sinh 0.8 giây không cần load lại scene. Collider của bẫy phải đo từ hình vẽ, và 1.2 giây bất tử sau khi hiện ra để không rơi vào vòng lặp chết."
coverImage: "/images/posts/unity-platformer/08/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Checkpoint", "Respawn", "Tutorial"]
published: true
featured: false
---

Từ bài 1 tới bài 7, căn phòng của mình vẫn đang là sân tập an toàn tuyệt đối, muốn thua cũng không thua được. Sang bài 8, anh em mình thêm bẫy, checkpoint và vòng lặp chết/hồi sinh gọn gàng: chạm bẫy thì phát VFX biến mất, `0.8 s` sau hiện ra tại lá cờ gần nhất với `1.2 s` bất tử mà hoàn toàn không phải gọi `SceneManager.LoadScene`.

![Bốn khung: chạy tới bàn dập, chết và biến mất tại chỗ, hiện ra ở điểm hồi sinh, điều khiển lại](/images/posts/unity-platformer/08/death-sequence.webp)

Khác với shmup (thua là load lại màn chơi từ đầu), người chơi platformer chết rất nhiều lần trong một màn. Gọi `LoadScene` vừa khựng gần nửa giây vừa xoá sạch tiến trình vừa đạt được (lá cờ đã cắm, ngọc đã nhặt ở bài 9). Vì vậy mình giữ nguyên scene, chỉ đóng băng rồi dịch chính object `Player` về điểm hồi sinh và bật lại.

## SpriteSequence: phát chuỗi sprite nhẹ không cần Animator

Bẫy lặp 7 frame, lá cờ chuyển từ kéo cờ sang cờ bay, và VFX chết/xuất hiện đều chỉ cần phát tuần tự một mảng sprite. Dựng nguyên một Animator Controller cho từng món nhỏ lẻ như vậy rất thừa thãi; anh em mình viết một script dùng chung tại `Assets/_Platformer/Scripts/Common/SpriteSequence.cs`:

```csharp
using UnityEngine;

namespace Platformer.Common
{
    [RequireComponent(typeof(SpriteRenderer))]
    public sealed class SpriteSequence : MonoBehaviour
    {
        [SerializeField] private Sprite[] frames;
        [SerializeField, Min(1f)] private float fps = 20f;
        [SerializeField] private bool loop = true;
        [SerializeField] private bool playOnEnable = true;

        public bool IsPlaying { get; private set; }
        public bool Finished { get; private set; }
        public System.Action Completed;

        private SpriteRenderer sr;
        private float t;
        private int index;

        private SpriteRenderer Renderer => sr != null ? sr : (sr = GetComponent<SpriteRenderer>());

        private void Awake() { sr = GetComponent<SpriteRenderer>(); }
        private void OnEnable() { if (playOnEnable) Play(); }

        public void Play(Sprite[] newFrames = null, float? newFps = null, bool? newLoop = null)
        {
            if (newFrames != null) frames = newFrames;
            if (newFps.HasValue) fps = newFps.Value;
            if (newLoop.HasValue) loop = newLoop.Value;
            if (frames == null || frames.Length == 0) { IsPlaying = false; return; }
            t = 0f; index = 0; IsPlaying = true; Finished = false;
            Renderer.sprite = frames[0];
        }

        public void Stop() { IsPlaying = false; }

        private void Update()
        {
            if (!IsPlaying) return;
            t += Time.deltaTime;
            var next = Mathf.FloorToInt(t * fps);
            if (next == index) return;
            if (next >= frames.Length)
            {
                if (loop) { t -= frames.Length / fps; next %= frames.Length; }
                else { index = frames.Length - 1; Renderer.sprite = frames[index]; IsPlaying = false; Finished = true; Completed?.Invoke(); return; }
            }
            index = next;
            Renderer.sprite = frames[index];
        }
    }
}
```

`Play` cho phép phát lại mảng đã gán trên Inspector hoặc truyền mảng/FPS/loop mới lúc runtime, và bắn callback `Completed` khi chuỗi không lặp chạy tới frame cuối (lá cờ dùng sự kiện này để chuyển từ kéo cờ sang cờ bay).

Property `Renderer` lấy `SpriteRenderer` theo kiểu lazy-init thay vì chỉ dựa vào `Awake`: trên cùng một GameObject, nếu script khác gọi `Play()` ngay trong `OnEnable()` trước khi `Awake()` của `SpriteSequence` kịp chạy, `sr` vẫn chưa gán và sẽ ném lỗi null nếu không tự lấy tại chỗ.

## Thêm Layer `Hazard`, `Interactable` và Sorting Layer `FX`

Mở **Edit > Project Settings > Tags and Layers**, thêm hai User Layer `Hazard` (vật gây chết) và `Interactable` (cờ checkpoint, cửa thoát bài 9). Ở mục **Sorting Layers**, thêm `FX` nằm dưới `Player` để hiệu ứng biến mất/xuất hiện vẽ đè lên cả gạch lẫn nhân vật.

![Tags and Layers: Ground, Interactable, Hazard trong danh sách User Layer](/images/posts/unity-platformer/08/tags-layers.webp)

Tách layer riêng giúp `PlayerLife` chỉ chết khi chạm trigger thuộc `Hazard` (tránh chết nhầm trigger vùng camera hay âm thanh sau này), đồng thời chuẩn bị cho Physics 2D Layer Collision Matrix ở bài 9.

## Bàn dập và cách đặt collider từ hình vẽ

Cắt `Traps/1.png` (`48 × 48`, `Bottom Center`) thành 7 frame `1_0` tới `1_6`. Tạo script đánh dấu `Assets/_Platformer/Scripts/Level/Hazard.cs`:

```csharp
using UnityEngine;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D))]
    public sealed class Hazard : MonoBehaviour
    {
        public string label = "trap";

        private void Reset()
        {
            GetComponent<Collider2D>().isTrigger = true;
        }
    }
}
```

`Hazard` chỉ mang `label` để ghi lý do chết, và hàm `Reset()` tự bật `isTrigger = true` ngay khi anh em gắn component trong Editor cho đỡ quên.

Tạo GameObject rỗng `Level` để gom toàn bộ vật thể của phòng, rồi tạo con `Trap_A` ở `(44.5, 2, 0)` ngay trên mặt sàn với đủ 5 thiết lập: Layer `Hazard`, `SpriteRenderer` dùng sprite `1_0` kèm `Order in Layer = 30` để bẫy vẽ đè lên gạch, `SpriteSequence` nạp 7 sprite `1_0..1_6` chạy 12 fps lặp liên tục, `BoxCollider2D`, và script `Hazard` vừa tạo (tự bật `Is Trigger`).

### Đo collider theo hình, không ước chừng bằng mắt

`BoxCollider2D` mặc định ôm cả ô 48 × 48 (`3 × 3 unit`). Nếu kéo tay ước chừng (như `2.2 × 1.6`, đỉnh chạm `1.9 u`), người chơi nhảy qua rõ ràng vẫn chết oan. Đo chiều cao thực phần có hình của cả 7 frame bàn dập:

![7 frame của bàn dập: cao 16, 14, 13, 24, 26, 24, 20 pixel; khung xanh lá là collider 2.0 x 0.9](/images/posts/unity-platformer/08/trap-frames.webp)

Bàn dập luôn rộng `32 px` (`2.0 unit`), nhưng cao biến thiên từ `13 px` (`0.81 u`) lúc hạ thấp tới `26 px` (`1.62 u`) lúc vươn cao. Với collider tĩnh, mình chọn bám tư thế thấp: **Size `(2.0, 0.9)`**, **Offset `(0, 0.5)`** (vùng chết từ `0.05` tới `0.95 u` trên mặt sàn). Trong platformer, hitbox sát thương nhỏ hơn hình một chút cho người chơi cảm giác thoát trong gang tấc công bằng, còn hitbox lớn hơn hình gây cảm giác game ăn gian:

![Cùng một khoảnh khắc: bên trái collider 2.2 x 1.6 đã chạm hông nhân vật dù mặt bàn dập còn thấp bên dưới, bên phải collider 2.0 x 0.9 chỉ bao quanh bàn dập](/images/posts/unity-platformer/08/trap-collider-wrong-vs-right.webp)

Ở cùng một cú nhảy (chân thấp nhất khi băng ngang bẫy cách sàn `1.5 u`, trong khi mặt bàn dập ở frame đó chỉ cao `1.25 u`), collider đặt đại `2.2 × 1.6` giết nhân vật ngay giữa không trung, còn `2.0 × 0.9` đi qua an toàn. Kiểu lỗi này Unity không báo cảnh báo nào đâu vì bẫy vẫn giết người đúng theo collider của nó; cách duy nhất để bắt tận tay là chọn object bẫy trong Play mode rồi so trực tiếp khung gizmo xanh với hình vẽ nha.

![Inspector của Trap_A: layer Hazard, Sprite Sequence 7 frame 12 fps loop, Box Collider 2D Is Trigger, Offset 0 0.5, Size 2 0.9, Hazard label Trap_A](/images/posts/unity-platformer/08/trap-inspector.webp)

Nhân bản `Trap_A` thành `Trap_B` ở `(24.5, 12, 0)` trên bệ 2 và đổi `label`.

## Checkpoint

Cắt `Checkpoint_Flag_Out1.png` và `Checkpoint_Flag_Idle1.png` (`48 × 48`, `Bottom Center`, mỗi sheet 7 frame); giữ `Checkpoint_No_Flag.png` là `Single`, pivot `Bottom`:

![Bốn frame của lá cờ: No_Flag cột trơn, Flag_Out đang kéo cờ lên ở frame 2 và 5, Flag_Idle cờ đã bay](/images/posts/unity-platformer/08/checkpoint-states.webp)

Tạo `Assets/_Platformer/Scripts/Level/Checkpoint.cs`:

```csharp
using UnityEngine;
using Platformer.Common;

namespace Platformer.Level
{
    [RequireComponent(typeof(Collider2D), typeof(SpriteSequence))]
    public sealed class Checkpoint : MonoBehaviour
    {
        [Header("Looks")]
        [SerializeField] private Sprite noFlag;
        [SerializeField] private Sprite[] flagOut;
        [SerializeField] private Sprite[] flagIdle;
        [SerializeField, Min(1f)] private float fps = 20f;

        [Header("Respawn")]
        [SerializeField] private Vector2 respawnOffset = Vector2.zero;

        public bool IsActive { get; private set; }
        public Vector2 RespawnPoint => (Vector2)transform.position + respawnOffset;
        public static System.Action<Checkpoint> Activated;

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
            seq.Stop();
            if (noFlag != null) sr.sprite = noFlag;
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (IsActive) return;
            var life = other.GetComponentInParent<Player.PlayerLife>();
            if (life == null) return;
            Activate(life);
        }

        public void Activate(Player.PlayerLife life)
        {
            IsActive = true;
            life.SetRespawnPoint(RespawnPoint, this);
            Activated?.Invoke(this);
            seq.Completed = null;
            seq.Completed += () => seq.Play(flagIdle, fps, true);
            seq.Play(flagOut, fps, false);
        }

        public void Deactivate()
        {
            IsActive = false;
            seq.Stop();
            if (noFlag != null) sr.sprite = noFlag;
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = Color.green;
            Gizmos.DrawWireSphere(RespawnPoint, 0.25f);
        }
    }
}
```

Khi chạm cờ mới, `Activate` phát `flagOut` một lần rồi nối sang lặp `flagIdle` qua `Completed`, đồng thời `PlayerLife` gọi `Deactivate()` hạ lá cờ cũ để người chơi luôn biết chính xác cờ nào đang hoạt động. Nhờ cả cờ lẫn nhân vật đều dùng pivot đáy, `respawnOffset = (0, 0)` đặt chân nhân vật khớp ngay mặt sàn mà không cần số bù.

Tạo `Level/Checkpoint_1` ở `(12, 2, 0)` với Layer `Interactable`, `SpriteRenderer` dùng `Checkpoint_No_Flag` (`Order in Layer = 20`), `BoxCollider2D` Size `(1.5, 2.6)` Offset `(0, 1.5)` bao dọc thân cột cờ từ ngay trên đế lên tới đỉnh, `SpriteSequence` tắt **Play On Enable** và để trống Frames (vì `Checkpoint` tự gọi `Play` khi kích hoạt), cuối cùng gắn `Checkpoint` và gán đủ `No Flag`, 7 frame `Flag Out` cùng 7 frame `Flag Idle`.

Vòng tròn xanh vẽ bởi `OnDrawGizmos` ở chân cột đánh dấu `RespawnPoint` phải nằm khớp mặt sàn. Nhân bản thành `Checkpoint_2` ở `(22, 2, 0)`, và tạo thêm GameObject rỗng `Level/Spawn` ở `(6, 2, 0)` làm điểm hồi sinh mặc định khi người chơi chưa chạm lá cờ nào.

![Bên trái Inspector của Checkpoint_2: layer Interactable, Box Collider 2D trigger offset 0 1.5 size 1.5 2.6, Checkpoint với No Flag, Flag Out 7, Flag Idle 7, Respawn Offset 0 0; bên phải Scene view: khung collider bao cột cờ và vòng xanh ở chân cột là điểm hồi sinh](/images/posts/unity-platformer/08/checkpoint-inspector.webp)

![Scene view của Checkpoint_2: khung collider bao cột cờ, vòng tròn xanh ở chân cột nằm đúng mặt sàn](/images/posts/unity-platformer/08/checkpoint-gizmo.webp)

## PlayerLife: chuỗi chết và hồi sinh

Thêm hàm cập nhật `IsGrounded` tức thì ngay trên `CheckGround()` trong `PlayerMotor.cs`:

```csharp
public void RefreshGround() { IsGrounded = CheckGround(); }
```

Tạo `Assets/_Platformer/Scripts/Player/PlayerLife.cs`:

```csharp
using System.Collections;
using UnityEngine;
using Platformer.Common;
using Platformer.Level;

namespace Platformer.Player
{
    [RequireComponent(typeof(PlayerMotor), typeof(Rigidbody2D), typeof(Collider2D))]
    public sealed class PlayerLife : MonoBehaviour
    {
        [Header("Layers")]
        [SerializeField] private LayerMask hazardMask;

        [Header("Respawn")]
        [SerializeField] private RoomBounds room;
        [SerializeField] private Transform initialSpawn;
        [SerializeField] private Vector2 vfxOffset = new Vector2(0f, 0.85f);
        [SerializeField, Min(0f)] private float deathDelay = 0.45f;
        [SerializeField, Min(0f)] private float appearDelay = 0.35f;
        [SerializeField, Min(0f)] private float fallOutMargin = 2f;
        [SerializeField, Min(0f)] private float respawnGrace = 1.2f;

        [Header("VFX (from the pack)")]
        [SerializeField] private Sprite[] disappearFrames;
        [SerializeField] private Sprite[] appearFrames;
        [SerializeField, Min(1f)] private float vfxFps = 20f;
        [SerializeField] private int vfxSortingOrder = 20;

        public bool IsDead { get; private set; }
        public int Deaths { get; private set; }
        public bool Invulnerable { get; set; }
        public float GraceUntil { get; private set; }
        public Vector2 RespawnPoint { get; private set; }
        public Checkpoint ActiveCheckpoint { get; private set; }
        public System.Action<string> Died;
        public System.Action Respawned;

        private PlayerMotor motor;
        private Rigidbody2D body;
        private Collider2D col;
        private SpriteRenderer sr;
        private CameraRig.CameraFollow follow;
        private SpriteSequence vfx;

        private void Awake()
        {
            motor = GetComponent<PlayerMotor>();
            body = GetComponent<Rigidbody2D>();
            col = GetComponent<Collider2D>();
            sr = GetComponent<SpriteRenderer>();
            var cam = Camera.main;
            if (cam != null && cam.transform.parent != null) follow = cam.transform.parent.GetComponent<CameraRig.CameraFollow>();
            RespawnPoint = initialSpawn != null ? (Vector2)initialSpawn.position : body.position;
        }

        public void SetRespawnPoint(Vector2 point, Checkpoint source = null)
        {
            if (ActiveCheckpoint != null && ActiveCheckpoint != source) ActiveCheckpoint.Deactivate();
            RespawnPoint = point;
            ActiveCheckpoint = source;
        }

        private void FixedUpdate()
        {
            if (IsDead || room == null) return;
            if (body.position.y < room.Rect.yMin - fallOutMargin) Kill("fell out of the room");
        }

        private void OnTriggerEnter2D(Collider2D other)
        {
            if (IsDead) return;
            if ((hazardMask.value & (1 << other.gameObject.layer)) == 0) return;
            var hz = other.GetComponent<Hazard>();
            Kill(hz != null ? hz.label : other.name);
        }

        public void Kill(string reason)
        {
            if (IsDead || Invulnerable || !enabled) return;
            IsDead = true; Deaths++;
            Died?.Invoke(reason);
            StartCoroutine(DeathRoutine());
        }

        private IEnumerator DeathRoutine()
        {
            var deathPos = body.position;
            body.linearVelocity = Vector2.zero;
            body.simulated = false;
            motor.enabled = false;
            col.enabled = false;
            sr.enabled = false;
            PlayVfx(disappearFrames, deathPos);

            yield return new WaitForSeconds(deathDelay);

            body.position = RespawnPoint;
            transform.position = RespawnPoint;
            body.simulated = true;
            motor.RefreshGround();
            if (follow != null) follow.SnapTo(RespawnPoint + vfxOffset);
            PlayVfx(appearFrames, RespawnPoint);

            yield return new WaitForSeconds(appearDelay);

            sr.enabled = true;
            col.enabled = true;
            motor.enabled = true;
            IsDead = false;
            Respawned?.Invoke();

            if (respawnGrace > 0f)
            {
                Invulnerable = true;
                GraceUntil = Time.time + respawnGrace;
                yield return new WaitForSeconds(respawnGrace);
                Invulnerable = false;
            }
        }

        private void PlayVfx(Sprite[] frames, Vector2 at)
        {
            if (frames == null || frames.Length == 0) return;
            if (vfx == null)
            {
                var go = new GameObject("PlayerVFX");
                var r = go.AddComponent<SpriteRenderer>();
                r.sortingLayerName = "FX";
                r.sortingOrder = vfxSortingOrder;
                vfx = go.AddComponent<SpriteSequence>();
            }
            vfx.transform.position = at + vfxOffset;
            vfx.gameObject.SetActive(true);
            vfx.Completed = null;
            vfx.Completed += () => vfx.gameObject.SetActive(false);
            vfx.Play(frames, vfxFps, false);
        }
    }
}
```

### Luồng chạy của `DeathRoutine`

Mọi nguồn gây chết (trigger trên `hazardMask`, rơi dưới `room.Rect.yMin - 2`, và kẻ địch bài 10 và 11 gọi từ ngoài) đều gom qua `Kill()`:
1. Dừng vận tốc, đặt `body.simulated = false`, tắt `motor`, `col`, `sr` để chặn input và tránh va chạm chết đúp.
2. Phát `disappearFrames` tại vị trí chết bằng một object `PlayerVFX` tái sử dụng (Sorting Layer `FX`, cộng `vfxOffset = (0, 0.85)` vì VFX vẽ ở tâm ô `96 × 96` còn pivot nhân vật ở chân), chờ `0.45 s` (clip 7 frame @ 20 fps dài `0.35 s` cộng `0.1 s` nhịp nghỉ).
3. Dịch `body.position` và `transform.position` về `RespawnPoint`, bật lại `simulated`, gọi `motor.RefreshGround()` để motor biết ngay đang đứng trên đất, rồi gọi `follow.SnapTo(...)` để camera nhảy thẳng về điểm hồi sinh không lia qua nửa phòng. Phát `appearFrames` và chờ `0.35 s`.
4. Bật lại `sr`, `col`, `motor` trả điều khiển và bật `Invulnerable` suốt `respawnGrace = 1.2 s`.

### Chống vòng lặp chết bằng `respawnGrace = 1.2 s`

Nếu lá cờ vô tình nằm trên đường tuần tra của kẻ địch (bài 10), không có thời gian bất tử sẽ sinh vòng lặp chết mỗi `0.8 s` mà người chơi không kịp bấm gì. `1.2 s` ở tốc độ `9 unit/s` đủ chạy thoát gần 11 ô; `GraceUntil` lưu mốc hết bất tử để bài 13 làm hiệu ứng nhấp nháy báo cho người chơi. Tuy vậy, bất tử chỉ là lưới an toàn: nguyên tắc gốc vẫn là đặt checkpoint ở đoạn sàn không có địch đi qua.

### Gắn vào `Player`

Mở prefab `Player` (bấm **Open** trong Inspector, hoặc thêm trên object trong scene rồi chọn **Overrides > Apply All**), gắn `PlayerLife` và đặt `Hazard Mask = Hazard`. Cắt `Player/Spawn/Desappearing.png` (tên file trong bộ art bị viết sai chính tả sẵn, anh em cứ giữ nguyên nha) và `Appearing.png` thành ô `96 × 96` pivot `Center`, kéo 7 sprite của từng sheet vào `Disappear Frames` và `Appear Frames`. Riêng `Room` và `Initial Spawn` là object nằm trong scene nên không lưu được vào prefab asset; các bạn kéo chúng vào instance `Player` của từng màn chơi nhé:

![Inspector Player Life: Hazard Mask Hazard, Room, Initial Spawn, Vfx Offset 0 0.85, Death Delay 0.45, Appear Delay 0.35, Fall Out Margin 2, Respawn Grace 1.2, Disappear Frames 7, Appear Frames 7, Vfx Fps 20](/images/posts/unity-platformer/08/playerlife-inspector.webp)

## Kiểm tra

Kết quả đo khi chạy từ `x = 40` thẳng vào `Trap_A`:

| Thời điểm | Sự kiện |
|---|---|
| 0.36 s | Chết ở `x ≈ 42.97` (mép phải collider chạm mép bẫy ở `43.5`) |
| 1.18 s | Hiện ra tại `Spawn (6, 2)`, trả điều khiển sau `0.82 s` kể từ lúc chết |
| 2.40 s | Hết `1.2 s` bất tử |

Tự kiểm tra bằng tay trong Play mode:
- Tạm thêm `Died += r => Debug.Log($"Chết lần {Deaths}: {r}");` vào cuối `Awake`, lao vào `Trap_A` 5 lần liên tiếp: Console phải in đủ 1 tới 5 không trùng dòng (xong thì xoá dòng log).
- Chạm `Checkpoint_1` rồi chạy qua `Checkpoint_2` (cờ 2 kích hoạt ở `x ≈ 20.8`, cờ 1 hạ xuống): chết xong phải hiện ra ở `(22, 2)`, đứng yên trên sàn và camera đứng sẵn không lia.
- Nhảy đầy qua `Trap_A` phải an toàn; chọn `Trap_A` lúc Play để kiểm tra khung collider chỉ ôm sát phần bàn dập.
- Tạm dùng Eraser trong Tile Palette xoá 2 cột sàn để rơi xuống dưới `y = -2`: nhân vật chết và hồi sinh bình thường (Ctrl+Z trả sàn lại).

Vậy là căn phòng đã có đủ bẫy, cờ hồi sinh và vòng lặp chơi lại cực nhanh rồi đó anh em. Hẹn mọi người ở bài 9, mình sẽ thêm ngọc để nhặt, thùng gỗ đập được, cửa thoát màn và xử lý một cái bẫy rất hay gặp của Layer Collision Matrix trong Physics 2D nhé.
