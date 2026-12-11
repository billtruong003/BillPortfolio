---
title: "Platformer #13: Rung, chớp, âm thanh, không sửa dòng gameplay nào"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-13-juice
series: "platformer"
order: 13
excerpt: "Gắn lớp phản hồi từ bên ngoài: nghe các sự kiện gameplay đã phát sẵn để kích hoạt rung camera, âm thanh, chớp màu và nhấp nháy bất tử. Tắt đi game vẫn chạy đúng mọi luật, kèm lỗi cú rung boss đầu tiên bị nuốt vì thứ tự Awake/OnEnable."
coverImage: "/images/posts/unity-platformer/13/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Game Feel", "Camera Shake", "Audio", "Tutorial"]
published: true
featured: false
---

Chơi tới bài 12 thì mọi luật gameplay đã chạy ngon lành hết rồi, nhưng nói thật là game vẫn còn hơi "khô" và im ắng quá: giẫm địch không nghe tiếng, boss húc tường màn hình đứng im re, còn 1.2 giây bất tử sau hồi sinh thì gần như vô hình. Ở bài 13 này, mình sẽ thêm phần "juice" (rung camera, âm thanh, chớp sprite, nhấp nháy bất tử) theo cách sạch nhất: **không sửa một dòng nào trong code gameplay của 12 bài trước**.

## Nghe sự kiện thay vì chèn vào gameplay

Nếu anh em chèn thẳng `GameFeel.OnStomp()` vào `PatrolEnemy.Die()` hay `PlayerLife.Kill()` thì mọi script gameplay lập tức bị buộc chặt vào lớp trang trí. Rất may là các script từ bài 8-12 mình đã cho phát sẵn sự kiện (`Died`, `GraceUntil`, `GemChanged`, `BrokenEvent`, `Killed`, `HealthChanged`), nên `GameFeel` chỉ việc đứng ngoài lắng nghe thôi:

![Sơ đồ: bên trái là các script gameplay với sự kiện của chúng (PlayerMotor có LastJumpAt và IsGrounded, PlayerLife có Died và GraceUntil, RoomState có GemChanged, các loại địch có Killed, BreakableBox có BrokenEvent, BossBrute có HealthChanged), ở giữa là GameFeel chỉ nghe, bên phải là CameraShake, AudioSource, SpriteFlash và độ trong suốt của sprite người chơi](/images/posts/unity-platformer/13/event-flow.webp)

## Rung camera

### Hai tầng camera không tranh nhau

Nhờ kiến trúc hai tầng dựng sẵn ở bài 5, `CameraFollow` ghi **vị trí thế giới** của `CameraRoot` (đã kẹp trong phòng), còn `CameraShake` ghi **vị trí local** của con `Main Camera` rồi trả về `(0, 0, 0)` sau khi rung xong. Hai script không bao giờ ghi đè nhau.

![Hai tầng camera từ bài 5: CameraRoot đi theo người chơi, Main Camera là con](/images/posts/unity-platformer/05/two-layers.webp)

### CameraShake

Mình lôi thẳng `Assets/_Common/Scripts/FX/CameraShake.cs` từ [Shmup #10](/lab/unity-shmup-10-audio-juice/) sang dùng lại, gắn vào `Main Camera` (nhớ là `Main Camera` chứ không phải `CameraRoot` nha anh em):

```csharp
using System.Collections;
using UnityEngine;

namespace BillLab.Common.FX
{
    public sealed class CameraShake : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float defaultStrength = 0.25f;
        [SerializeField, Min(0.01f)] private float defaultDuration = 0.2f;

        private Vector3 restPosition;
        private Coroutine routine;

        private void OnEnable() => restPosition = transform.localPosition;

        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            transform.localPosition = restPosition;
        }

        public void Shake() => Shake(defaultStrength, defaultDuration);

        public void Shake(float strength, float duration)
        {
            if (routine != null) StopCoroutine(routine);
            routine = StartCoroutine(Run(strength, duration));
        }

        private IEnumerator Run(float strength, float duration)
        {
            var elapsed = 0f;
            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                var falloff = 1f - elapsed / duration;
                transform.localPosition = restPosition + (Vector3)(Random.insideUnitCircle * (strength * falloff));
                yield return null;
            }
            transform.localPosition = restPosition;
            routine = null;
        }
    }
}
```

Mỗi frame camera lệch ngẫu nhiên trong hình tròn bán kính `strength × falloff`, giảm tuyến tính về `0` trong `duration` giây. Vì `Random.insideUnitCircle` chọn điểm bất kỳ bên trong hình tròn chứ không nằm trên viền, `strength` là biên độ lệch tối đa còn độ lệch thực tế từng frame thường nhỏ hơn.

### Kiểm chứng shakeMargin = 0.35

Do `CameraShake` cộng offset ở tầng con (ngoài phép kẹp phòng của `CameraRoot`), bài 5 đã chừa `shakeMargin = 0.35` trong `CameraFollow`. Giới hạn này quy ước `GameFeel` không rung quá `0.35` (mức cao nhất ở đây là `0.32`). Đo tại góc spawn `(6, 2)` nơi camera bị kẹp cả hai trục:

| Biên độ rung | Độ thò ra ngoài phòng lớn nhất |
|---|---|
| `0.10`, `0.18`, `0.30`, `0.32` | `0.000` |
| `0.60` (vượt lề) | `0.105`, `0.068`, `0.013` ở ba lần đo |

Vượt lề `0.105` unit tương đương gần 2 pixel (ở 16 PPU), đủ lộ một vạch tối nhấp nháy ở mép màn hình; giữ dưới `0.35` thì kín tuyệt đối.

## Chớp màu và nhấp nháy bất tử

### SpriteFlash

`HitFlash` của series shmup có `[RequireComponent(typeof(Health))]` và `using ShootEmUp.Combat;` nên không chuyển vào `_Common` được: ranh giới của `_Common` là tuyệt đối không tham chiếu ngược lên một game cụ thể (`CameraShake` chuyển được vì nó không cần biết ai gọi nó). Viết mới `Assets/_Platformer/Scripts/Common/SpriteFlash.cs` tách khỏi hệ thống máu, rồi gắn vào `Boss_Brute`:

```csharp
using System.Collections;
using UnityEngine;

namespace Platformer.Common
{
    [RequireComponent(typeof(SpriteRenderer))]
    public sealed class SpriteFlash : MonoBehaviour
    {
        private static readonly int FlashAmountId = Shader.PropertyToID("_FlashAmount");

        [SerializeField, Min(0.01f)] private float duration = 0.08f;
        [Tooltip("Used when the material has no _FlashAmount property: tint the SpriteRenderer colour instead. " +
                 "The default sprite shader multiplies by this colour, so white would change nothing.")]
        [SerializeField] private Color fallbackColor = new Color(1f, 0.35f, 0.35f);

        private SpriteRenderer sr;
        private MaterialPropertyBlock block;
        private Coroutine routine;
        private Color baseColor;
        private bool hasFlashProperty;

        private void Awake()
        {
            sr = GetComponent<SpriteRenderer>();
            block = new MaterialPropertyBlock();
            baseColor = sr.color;
            hasFlashProperty = sr.sharedMaterial != null && sr.sharedMaterial.HasProperty(FlashAmountId);
        }

        private void OnEnable() => SetAmount(0f);

        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            routine = null;
            SetAmount(0f);
        }

        public void Flash()
        {
            if (!isActiveAndEnabled) return;
            if (routine != null) StopCoroutine(routine);
            routine = StartCoroutine(Run());
        }

        private IEnumerator Run()
        {
            SetAmount(1f);
            yield return new WaitForSeconds(duration);
            SetAmount(0f);
            routine = null;
        }

        private void SetAmount(float amount)
        {
            if (sr == null) return;
            if (hasFlashProperty)
            {
                sr.GetPropertyBlock(block);
                block.SetFloat(FlashAmountId, amount);
                sr.SetPropertyBlock(block);
            }
            else
            {
                sr.color = amount > 0.5f ? fallbackColor : baseColor;
            }
        }
    }
}
```

Nếu material có shader property `_FlashAmount` (từ Shmup #10), `SpriteFlash` chớp trắng thật qua `MaterialPropertyBlock`. Nếu dùng shader sprite mặc định, nó đổi `sr.color` trong `0.08s`. Một điểm anh em rất hay nhầm ở đây: shader mặc định nhân màu texture với `sr.color`, nên để `fallbackColor` là màu trắng thì nhìn chẳng thấy đổi gì cả (vì `sr.color` vốn đã là trắng rồi); đổi sang đỏ nhạt `(1, 0.35, 0.35)` là chớp rõ ngay.

### Nhấp nháy lúc bất tử

`GameFeel` đọc `PlayerLife.GraceUntil` mỗi frame và đảo alpha sprite người chơi giữa `0.3` và `1` mỗi `0.08s` trong lúc bất tử. Nhớ đổi alpha thay vì bật tắt `SpriteRenderer.enabled` nhé, vì `PlayerLife` đang dùng chính `enabled` để giấu nhân vật lúc chết.

![Hai khung liên tiếp của người chơi vừa hồi sinh: khung trái mờ với alpha 0.3, khung phải rõ với alpha 1](/images/posts/unity-platformer/13/grace-blink.webp)

## Âm thanh

Sinh 5 file wav ngắn (`sfx_jump`, `sfx_land`, `sfx_gem`, `sfx_stomp`, `sfx_death`, có thể tạo nhanh bằng [sfxr.me](https://sfxr.me)) đặt trong `Assets/_Platformer/Audio/SFX/`. Vì clip rất ngắn, cấu hình Import Settings: Load Type `Decompress On Load`, Compression Format `PCM`.

## GameFeel

Tạo `Assets/_Platformer/Scripts/Core/GameFeel.cs`:

```csharp
using UnityEngine;
using BillLab.Common.FX;

namespace Platformer.Core
{
    [RequireComponent(typeof(AudioSource))]
    public sealed class GameFeel : MonoBehaviour
    {
        [Header("Sources")]
        [SerializeField] private Player.PlayerLife playerLife;
        [SerializeField] private Player.PlayerMotor playerMotor;
        [SerializeField] private Level.RoomState room;
        [SerializeField] private CameraShake cameraShake;
        [SerializeField] private Common.SpriteFlash bossFlash;

        [Header("Shake (strength, duration)")]
        [SerializeField] private Vector2 landShake = new Vector2(0.10f, 0.12f);
        [SerializeField] private Vector2 stompShake = new Vector2(0.18f, 0.15f);
        [SerializeField] private Vector2 deathShake = new Vector2(0.30f, 0.30f);
        [SerializeField] private Vector2 bossHitShake = new Vector2(0.32f, 0.25f);

        [Header("Clips")]
        [SerializeField] private AudioClip jumpClip;
        [SerializeField] private AudioClip landClip;
        [SerializeField] private AudioClip gemClip;
        [SerializeField] private AudioClip stompClip;
        [SerializeField] private AudioClip deathClip;
        [SerializeField, Range(0f, 1f)] private float jumpVolume = 0.4f;

        [Header("Landing")]
        [Tooltip("Only shake on landing when the fall was at least this fast.")]
        [SerializeField, Min(0f)] private float hardLandSpeed = 18f;

        [Header("Respawn grace")]
        [SerializeField, Min(0.02f)] private float blinkPeriod = 0.16f;
        [SerializeField, Range(0f, 1f)] private float blinkAlpha = 0.3f;

        private AudioSource source;
        private bool wasGrounded;
        private float lastFallSpeed;
        private float lastJumpAt = -1f;
        private int bossHealth;
        private Enemies.BossBrute boss;
        private SpriteRenderer playerSprite;

        private void Awake()
        {
            source = GetComponent<AudioSource>();
            if (playerLife != null) playerSprite = playerLife.GetComponent<SpriteRenderer>();
        }

        private void OnEnable()
        {
            if (playerLife != null) playerLife.Died += OnDied;
            if (room != null) room.GemChanged += OnGemChanged;
            BindEnemies(true);
        }

        private void OnDisable()
        {
            if (playerLife != null) playerLife.Died -= OnDied;
            if (room != null) room.GemChanged -= OnGemChanged;
            BindEnemies(false);
            SetPlayerAlpha(1f);
        }

        private void BindEnemies(bool bind)
        {
            foreach (var e in FindObjectsByType<Enemies.PatrolEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnPatrolKilled; else e.Killed -= OnPatrolKilled; }

            foreach (var e in FindObjectsByType<Enemies.ChargerEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnChargerKilled; else e.Killed -= OnChargerKilled; }

            foreach (var e in FindObjectsByType<Enemies.FlyerEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnFlyerKilled; else e.Killed -= OnFlyerKilled; }

            foreach (var e in FindObjectsByType<Enemies.CannonEnemy>(FindObjectsSortMode.None))
            { if (bind) e.Killed += OnCannonKilled; else e.Killed -= OnCannonKilled; }

            foreach (var b in FindObjectsByType<Enemies.BossBrute>(FindObjectsSortMode.None))
            {
                if (bind) { boss = b; b.HealthChanged += OnBossHealth; }
                else b.HealthChanged -= OnBossHealth;
            }

            foreach (var b in FindObjectsByType<Level.BreakableBox>(FindObjectsSortMode.None))
            { if (bind) b.BrokenEvent += OnBoxBroken; else b.BrokenEvent -= OnBoxBroken; }
        }

        private void Start()
        {
            // Read the boss's health here, not in OnEnable: see "Cú rung bị nuốt" below.
            if (boss != null) bossHealth = boss.Health;
        }

        private void Update()
        {
            Blink();
            if (playerMotor == null) return;

            // jump: the motor stamps LastJumpAt every time one is consumed
            if (!Mathf.Approximately(playerMotor.LastJumpAt, lastJumpAt))
            {
                lastJumpAt = playerMotor.LastJumpAt;
                if (lastJumpAt >= 0f) Play(jumpClip, jumpVolume);
            }

            // landing: remember how fast we were falling, then react on touchdown
            if (!playerMotor.IsGrounded)
                lastFallSpeed = Mathf.Max(lastFallSpeed, -playerMotor.Velocity.y);

            if (playerMotor.IsGrounded && !wasGrounded)
            {
                Play(landClip);
                if (lastFallSpeed >= hardLandSpeed) Shake(landShake);
                lastFallSpeed = 0f;
            }
            wasGrounded = playerMotor.IsGrounded;
        }

        private void OnPatrolKilled(Enemies.PatrolEnemy _) => Stomped();
        private void OnChargerKilled(Enemies.ChargerEnemy _) => Stomped();
        private void OnFlyerKilled(Enemies.FlyerEnemy _) => Stomped();
        private void OnCannonKilled(Enemies.CannonEnemy _) => Stomped();
        private void OnBoxBroken(Level.BreakableBox _) => Stomped();

        private void Stomped()
        {
            Play(stompClip);
            Shake(stompShake);
        }

        private void OnBossHealth(int current, int max)
        {
            // the boss also announces on spawn and on reset: only a DROP is a hit
            if (current >= bossHealth) { bossHealth = current; return; }
            bossHealth = current;
            Play(stompClip);
            Shake(bossHitShake);
            if (bossFlash != null) bossFlash.Flash();
        }

        private void OnDied(string reason)
        {
            Play(deathClip);
            Shake(deathShake);
        }

        private void OnGemChanged(int collected, int total)
        {
            if (collected > 0) Play(gemClip);
        }

        private void Blink()
        {
            if (playerLife == null) return;
            var inGrace = Time.time < playerLife.GraceUntil;
            var off = inGrace && Mathf.Repeat(Time.time, blinkPeriod) < blinkPeriod * 0.5f;
            SetPlayerAlpha(off ? blinkAlpha : 1f);
        }

        private void SetPlayerAlpha(float a)
        {
            if (playerSprite == null) return;
            var c = playerSprite.color;
            if (Mathf.Approximately(c.a, a)) return;
            c.a = a;
            playerSprite.color = c;
        }

        private void Shake(Vector2 sd)
        {
            if (cameraShake != null) cameraShake.Shake(sd.x, sd.y);
        }

        private void Play(AudioClip clip, float volume = 1f)
        {
            if (clip != null && source != null) source.PlayOneShot(clip, volume);
        }
    }
}
```

`BindEnemies` gom toàn bộ địch và thùng gỗ về một hàm `Stomped()`. Tiếng nhảy đọc từ `playerMotor.LastJumpAt`; tiếp đất ghi lại tốc độ rơi đỉnh điểm rồi luôn phát tiếng, nhưng chỉ rung khi `lastFallSpeed >= hardLandSpeed` (`18` unit/giây) để tránh giật màn hình ở các cú gõ nhảy thấp:

| Kiểu nhảy | Độ cao | Tốc độ lúc chạm đất | Phản hồi |
|---|---|---|---|
| Giữ nút `0.4 s` | `5.22` | `31.6` unit/giây | Tiếng + rung `0.10` |
| Gõ nhẹ `0.03 s` | `1.22` | `13.8` unit/giây | Chỉ có tiếng |

### Lỗi cú rung boss đầu tiên bị nuốt

Một pha lỗi thứ tự khởi tạo kinh điển của Unity mà Console không bao giờ hé răng: `BossBrute` phát `HealthChanged` cả lúc khởi tạo lẫn lúc mất máu, nên `OnBossHealth` chỉ phản ứng khi `current < bossHealth`. Cả hai cách khởi tạo `bossHealth` ban đầu mình thử đều bị nuốt mất cú rung đầu tiên (giẫm 3 phát chỉ rung 2):

1. Khởi tạo `bossHealth = -1` rồi bỏ qua sự kiện đầu tiên: nếu `BossBrute.OnEnable` chạy trước `GameFeel.OnEnable`, sự kiện khởi tạo bị trôi qua mất, thế là cú giẫm đầu tiên bị hiểu nhầm thành sự kiện khởi tạo.
2. Đọc `boss.Health` trong `GameFeel.OnEnable`: nếu `GameFeel.OnEnable` lại chạy trước `BossBrute.Awake`, nó đọc ra `0`, nên cú giẫm đầu (máu còn `2`) bị tưởng là hồi máu (`2 >= 0`) và bị bỏ qua luôn.

Thứ tự `Awake`/`OnEnable` giữa các GameObject khác nhau là thứ Unity không đảm bảo; chỉ có `Start` chắc chắn chạy sau toàn bộ `Awake`/`OnEnable` trong scene. Chuyển dòng `bossHealth = boss.Health` vào `Start` là dứt điểm mọi thứ tự. Mẹo nhỏ khi anh em gặp lỗi im lặng kiểu này: đặt tạm hai bộ đếm trong `GameFeel` để tách riêng "số sự kiện boss tới" và "số cú rung phát ra", nhìn phát biết ngay do mất sự kiện hay do nhận được nhưng tự lọc bỏ.

### Dựng GameFeel trong scene

Tạo GameObject `GameFeel` ở gốc scene với `Audio Source` (tắt Play On Awake, Spatial Blend `0` cho âm thanh 2D) và `Game Feel` gắn `Player`, `Room`, `Main Camera` (`CameraShake`), `Boss_Brute` (`SpriteFlash`, để trống nếu scene không có boss) cùng 5 clip wav.

![Inspector của GameFeel: Player Life, Player Motor, Room, Camera Shake trên Main Camera, Boss Flash trên Boss_Brute, bốn cặp strength và duration 0.1/0.12, 0.18/0.15, 0.3/0.3, 0.32/0.25, năm clip sfx, Jump Volume 0.4, Hard Land Speed 18, Blink Period 0.16, Blink Alpha 0.3](/images/posts/unity-platformer/13/gamefeel-inspector.webp)

| Sự kiện | Rung (strength, duration) | Mục đích |
|---|---|---|
| Tiếp đất mạnh | `0.10`, `0.12 s` | Tạo cảm giác trọng lượng |
| Giẫm địch, phá thùng | `0.18`, `0.15 s` | Xác nhận trúng đòn |
| Chết | `0.30`, `0.30 s` | Ngắt nhịp rõ |
| Boss trúng đòn | `0.32`, `0.25 s` | Mạnh nhất nhưng vẫn dưới lề `0.35` |

## Kiểm tra

- Đứng tại góc spawn và bắn cú rung `0.32`: khung nhìn thò ra ngoài phòng `0.000`.
- Nhảy đầy `0.4s` phát tiếng + rung; gõ nhẹ `0.03s` chỉ phát tiếng.
- Đánh boss trong `Room_Boss`: đủ 3 cú rung `0.32` và 3 lần chớp đỏ; `GameFeel` tự bắt đủ 7 nguồn sự kiện trong phòng (2 jumper, charger, flyer, boss, 2 thùng gỗ).
- Chết và hồi sinh: nhân vật nhấp nháy 7 nhịp trong `1.2s`, rõ lại đúng lúc hết bất tử. Tắt component `GameFeel` đi, toàn bộ gameplay vẫn chạy chính xác như cũ.
- Anh em có thể thử phá giới hạn nhanh ngay trong Play mode cho trực quan: tăng `Boss Hit Shake` lên `(0.6, 0.6)` ở góc phòng sẽ thấy vạch tối lộ ở mép màn hình; hạ `Hard Land Speed` về `0` sẽ thấy mọi cú tiếp đất nhẹ đều rung rất mỏi mắt (thử xong nhớ trả về số cũ nhé).

Gắn lớp `GameFeel` vào là cảm giác bấm phím khác hẳn ngay đúng không anh em? Hẹn mọi người ở bài 14, mình làm hậu cảnh parallax cuộn vô hạn, kể luôn chuyện viết shader cho đã rồi cuối cùng quay xe về sprite lát gạch.
