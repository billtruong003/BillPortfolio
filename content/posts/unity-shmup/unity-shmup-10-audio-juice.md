---
title: "Shmup #10: Âm thanh, Hit Flash, hiệu ứng nổ và rung camera"
date: "2026-09-23"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-10-audio-juice
series: "shmup"
order: 10
excerpt: "Gắn âm thanh 2D, shader HitFlash dùng MaterialPropertyBlock, particle nổ theo pool và CameraShake tách rig vào các event gameplay."
coverImage: "/images/posts/unity-shmup/10/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

Chào các bạn, tụi mình sắp chạm vạch đích rồi nha! Bài 10 là phần Bill thích nhất: giữ nguyên luật gameplay, chỉ thêm âm thanh, hit flash, hiệu ứng nổ và rung camera để bắn đã tay hơn hẳn.

## Bảng ánh xạ sự kiện sang phản hồi

Trước và sau bài này khác biệt rõ ngay khi bấm Play:

- **Trước bài này (chỉ có logic)**: HP giảm, địch biến mất, điểm tăng.
- **Sau bài này (có phản hồi)**: nghe tiếng bắn, thấy hit flash, nhận biết kill bằng vụ nổ và phân biệt tàu trúng đòn qua âm thanh kèm rung camera.

Lưu scene bài 9 thành `SEU_10_Juice` nhé. Bốn lớp phản hồi (âm thanh, flash, nổ, rung) đều đứng độc lập theo kiến trúc event listener: tắt sạch `GameSfx`, `HitFlash` và `ExplosionOnKill` thì logic game vẫn chạy chuẩn như bài 9.

| Sự kiện | Âm thanh | Hình ảnh | Camera |
|---|---|---|---|
| `Fired` | Laser (âm lượng nhỏ) | Đạn đã có | Không |
| `Enemy.Damaged` | Không bắt buộc | Flash ngắn | Không |
| `Enemy.Killed` | Explosion | Particle burst tại chỗ chết | Rung nhẹ |
| `Player.Damaged` | Hit riêng | Flash tàu | Rung mạnh hơn |
| `Collected` | Pickup | Khiên (nếu có) | Không |
| `GameOver` | Âm kết thúc | Panel đã có | Không thêm |

## 1. Âm thanh 2D (GameSfx)

Anh em chuẩn bị 5 file âm thanh ngắn hoặc tải bộ miễn phí [Kenney Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds), bỏ vào `Audio/SFX`: `Laser`, `Explosion`, `Hit`, `Pickup`, `GameOver`.

Cập nhật `PlayerShooting.cs` và `PlayerPowerups.cs` từ gói bài 10 để thêm hai event `Fired` và `Collected`. Nhớ lại bài 5, sự kiện `Health.Damaged` chỉ bắn khi ăn sát thương thật, nên lúc nhặt bình hồi máu nó sẽ không phát nhầm tiếng bị đánh đâu nha.

**Assets/_ShootEmUp/Scripts/Audio/GameSfx.cs**

```csharp
using ShootEmUp.Combat;
using ShootEmUp.Core;
using ShootEmUp.Enemies;
using ShootEmUp.FX;
using ShootEmUp.Player;
using UnityEngine;

namespace ShootEmUp.Audio
{
    [RequireComponent(typeof(AudioSource))]
    public sealed class GameSfx : MonoBehaviour
    {
        [Header("Sources")]
        [SerializeField] private PlayerShooting playerShooting;
        [SerializeField] private PlayerPowerups playerPowerups;
        [SerializeField] private Health playerHealth;
        [SerializeField] private GameSession session;
        [SerializeField] private CameraShake cameraShake;

        [Header("Clips")]
        [SerializeField] private AudioClip laser;
        [SerializeField] private AudioClip explosion;
        [SerializeField] private AudioClip hit;
        [SerializeField] private AudioClip pickup;
        [SerializeField] private AudioClip gameOver;

        [Header("Mix")]
        [SerializeField, Range(0f, 1f)] private float laserVolume = 0.35f;

        private AudioSource source;

        private void Awake()
        {
            source = GetComponent<AudioSource>();
        }

        private void OnEnable()
        {
            playerShooting.Fired += OnFired;
            playerPowerups.Collected += OnCollected;
            playerHealth.Damaged += OnPlayerHealthChanged;
            session.GameOver += OnGameOver;
            Enemy.Killed += OnEnemyKilled;
        }

        private void OnDisable()
        {
            playerShooting.Fired -= OnFired;
            playerPowerups.Collected -= OnCollected;
            playerHealth.Damaged -= OnPlayerHealthChanged;
            session.GameOver -= OnGameOver;
            Enemy.Killed -= OnEnemyKilled;
        }

        private void OnFired() => source.PlayOneShot(laser, laserVolume);
        private void OnCollected(Data.PickupData _) => source.PlayOneShot(pickup);
        private void OnGameOver() => source.PlayOneShot(gameOver);

        private void OnEnemyKilled(Enemy _)
        {
            source.PlayOneShot(explosion, 0.8f);
            if (cameraShake != null) cameraShake.Shake(0.12f, 0.15f);
        }

        private void OnPlayerHealthChanged(Health h)
        {
            if (!isActiveAndEnabled) return;

            source.PlayOneShot(hit);
            if (cameraShake != null) cameraShake.Shake();
        }
    }
}
```

- `PlayOneShot` cho phép nhiều âm thanh phát chồng lên nhau trên cùng một `AudioSource` (không bị cắt ngang tiếng trước như hàm `Play`).
- Mình hạ `laserVolume = 0.35` để tiếng bắn liên thanh nghe êm tai, không lấn át tiếng tàu bị trúng đòn.

Tạo Empty `GameSfx`, gắn `AudioSource` (nhớ tắt **Play On Awake** và để **Spatial Blend = 0** cho âm 2D nhé) rồi gắn `GameSfx`. Nối đủ 5 nguồn event và 5 clip (ô `Camera Shake` cứ để trống tới phần 4 nối sau). Kiểm tra luôn trong scene chỉ có đúng một `AudioListener` trên Main Camera nha.

![GameSfx trước khi nối năm nguồn và năm clip](/images/posts/unity-shmup/10/juice_01_gamesfx-before.webp)

![GameSfx sau khi nối đủ](/images/posts/unity-shmup/10/juice_02_gamesfx-after.webp)

Chạy test thử từng âm thanh một nhé; nếu thấy một thao tác mà kêu hai tiếng vọng chồng lên nhau thì kiểm tra xem scene có lỡ dư hai object `GameSfx` không.

## 2. Hit Flash bằng Shader và MaterialPropertyBlock

Hit flash đơn giản là kéo màu RGB của sprite chớp sang trắng trong chốc lát (`0.08` giây) nhưng vẫn giữ nguyên kênh alpha để không mất viền hình. Anh em tạo `Art/Shaders/SpriteFlash.shader` (shader unlit gọn nhẹ tương thích URP):

<details><summary>Shader đầy đủ (mở khi tạo file)</summary>

**Assets/_ShootEmUp/Art/Shaders/SpriteFlash.shader**

```hlsl
// Sprite shader for URP 2D: same as Sprite-Unlit, plus a _FlashAmount that blends the sprite towards _FlashColor.
// Driven per-instance from HitFlash.cs through a MaterialPropertyBlock, so every enemy shares one material.
Shader "ShootEmUp/SpriteFlash"
{
    Properties
    {
        [MainTexture] _MainTex ("Sprite Texture", 2D) = "white" {}
        [MainColor] _Color ("Tint", Color) = (1,1,1,1)
        _FlashColor ("Flash Color", Color) = (1,1,1,1)
        _FlashAmount ("Flash Amount", Range(0, 1)) = 0
    }

    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" "RenderPipeline"="UniversalPipeline" "IgnoreProjector"="True" "PreviewType"="Plane" }
        Cull Off
        Lighting Off
        ZWrite Off
        Blend One OneMinusSrcAlpha

        Pass
        {
            Name "Unlit"
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes
            {
                float3 positionOS : POSITION;
                float4 color      : COLOR;
                float2 uv         : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float4 color      : COLOR;
                float2 uv         : TEXCOORD0;
            };

            TEXTURE2D(_MainTex);
            SAMPLER(sampler_MainTex);

            CBUFFER_START(UnityPerMaterial)
                float4 _MainTex_ST;
                half4 _Color;
                half4 _FlashColor;
                half  _FlashAmount;
            CBUFFER_END

            Varyings vert(Attributes v)
            {
                Varyings o;
                o.positionCS = TransformObjectToHClip(v.positionOS);
                o.uv = TRANSFORM_TEX(v.uv, _MainTex);
                o.color = v.color * _Color;
                return o;
            }

            half4 frag(Varyings i) : SV_Target
            {
                half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, i.uv) * i.color;
                // lerp towards the flash colour but keep the sprite's alpha so the silhouette stays
                tex.rgb = lerp(tex.rgb, _FlashColor.rgb, _FlashAmount);
                tex.rgb *= tex.a; // premultiplied alpha, matches Blend One OneMinusSrcAlpha
                return tex;
            }
            ENDHLSL
        }
    }
    Fallback "Universal Render Pipeline/2D/Sprite-Unlit-Default"
}
```

</details>

Chú ý nhỏ trong hàm `frag`: mình trộn `lerp` trước rồi mới nhân `tex.a` đúng một lần cho khớp chế độ premultiplied alpha (`Blend One OneMinusSrcAlpha`), nhờ vậy mấy viền bán trong suốt không bị sạm đen.

Tạo Material **Mat_SpriteFlash** chọn shader `ShootEmUp/SpriteFlash` (`Flash Amount = 0`), gán vào `SpriteRenderer` của cả `Player` lẫn prefab địch, xong gắn component `HitFlash` lên cả hai nha:

![Material Mat_SpriteFlash](/images/posts/unity-shmup/10/juice_03_material.webp)

**Assets/_ShootEmUp/Scripts/FX/HitFlash.cs**

```csharp
using System.Collections;
using ShootEmUp.Combat;
using UnityEngine;

namespace ShootEmUp.FX
{
    [RequireComponent(typeof(SpriteRenderer), typeof(Health))]
    public sealed class HitFlash : MonoBehaviour
    {
        private static readonly int FlashAmount = Shader.PropertyToID("_FlashAmount");

        [SerializeField, Min(0.01f)] private float duration = 0.08f;

        private SpriteRenderer spriteRenderer;
        private Health health;
        private MaterialPropertyBlock block;
        private Coroutine routine;

        private void Awake()
        {
            spriteRenderer = GetComponent<SpriteRenderer>();
            health = GetComponent<Health>();
            block = new MaterialPropertyBlock();
            health.Damaged += OnHealthChanged;
        }

        private void OnDestroy()
        {
            health.Damaged -= OnHealthChanged;
        }

        private void OnEnable()
        {
            SetFlash(0f);
        }

        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            routine = null;
            SetFlash(0f);
        }

        private void OnHealthChanged(Health h)
        {
            if (!isActiveAndEnabled) return;

            if (routine != null) StopCoroutine(routine);
            routine = StartCoroutine(Flash());
        }

        private IEnumerator Flash()
        {
            SetFlash(1f);
            yield return new WaitForSeconds(duration);
            SetFlash(0f);
            routine = null;
        }

        private void SetFlash(float amount)
        {
            spriteRenderer.GetPropertyBlock(block);
            block.SetFloat(FlashAmount, amount);
            spriteRenderer.SetPropertyBlock(block);
        }
    }
}
```

- `MaterialPropertyBlock` giúp ghi đè `_FlashAmount` cho riêng từng con địch mà vẫn dùng chung một material, không bị Unity tự nhân bản hàng tá material như khi gọi `.material.SetFloat(...)`.
- Gọi `SetFlash(0f)` ở cả `OnEnable` và `OnDisable` là cực cần thiết với object từ pool: tránh cảnh con địch vừa trúng đạn chớp trắng thì chết, tới lượt sau hồi sinh từ pool lại bay ra trong bộ dạng trắng xóa.

![Một frame flash trên con địch vừa trúng đạn](/images/posts/unity-shmup/10/juice_04_enemy-prefab-hitflash.webp)

![Flash trắng trong 0.08 giây](/images/posts/unity-shmup/10/juice_05_flash-frame.webp)

Test nhanh: địch 2 HP sẽ chớp trắng ở phát đầu; còn khi tàu đang bật khiên, đòn đánh bị chặn không bắn `Damaged` nên tàu cũng không chớp nhầm nhé.

## 3. Hiệu ứng nổ theo Pool

Tạo Empty **FX_Explosion** và thêm `ParticleSystem`, chỉnh các module theo bảng sau:

| Module | Cấu hình |
|---|---|
| Main | Duration 0.5, Looping tắt, Play On Awake tắt |
| Main | Lifetime 0.35–0.7, Speed 2.5–6, Size 0.25–0.55 |
| Main | Simulation Space **World**, Stop Action **Callback** |
| Emission | Rate 0, Burst tại 0, Count 22 |
| Shape | Circle, Radius 0.15 |
| Size over Lifetime | Giảm từ 1 về 0 |
| Color over Lifetime | Vàng/cam, alpha giảm về 0 |
| Renderer | Sorting `FX`, material `Universal Render Pipeline/Particles/Unlit` (Transparent) |

![ParticleSystem của FX_Explosion](/images/posts/unity-shmup/10/juice_06_particle-inspector.webp)

- **Simulation Space = World**: hạt nổ giữ đúng tọa độ thế giới chứ không bị kéo theo khi object tái sử dụng.
- **Stop Action = Callback**: nhớ bật mục này nha, quên là Unity không gọi `OnParticleSystemStopped()` để trả vụ nổ về pool đâu.
- Preview ngay trong Scene view trước khi nối code để chắc chắn material hạt hiển thị đúng.

Gắn `PooledObject` và `PooledParticle` rồi lưu thành prefab nha:

**Assets/_ShootEmUp/Scripts/FX/PooledParticle.cs**

```csharp
using BillLab.Common.Pooling;
using UnityEngine;

namespace ShootEmUp.FX
{
    [RequireComponent(typeof(ParticleSystem), typeof(PooledObject))]
    public sealed class PooledParticle : MonoBehaviour
    {
        private ParticleSystem system;
        private PooledObject pooled;

        private void Awake()
        {
            system = GetComponent<ParticleSystem>();
            pooled = GetComponent<PooledObject>();
        }

        private void OnEnable()
        {
            system.Play(true);
        }

        private void OnParticleSystemStopped()
        {
            pooled.Release();
        }
    }
}
```

Tạo `ExplosionPool` (`Prefab = FX_Explosion`, `Prewarm = 8`, `Max Size = 30`), gắn `ExplosionOnKill` (có sẵn trong gói bài 10) vào scene rồi kéo pool vào. `ExplosionOnKill` đặt vị trí và scale trước khi bật object lên nên chùm hạt nổ bung ra đúng ngay chỗ địch vừa chết.

![Vụ nổ tại chỗ con địch vừa chết](/images/posts/unity-shmup/10/juice_07_explosion-frame.webp)

## 4. Rung camera tách CameraRig

Đừng rung trực tiếp `Main Camera` ở ngoài gốc nhé, vì `ScreenBounds` đọc lệch làm biên tàu và vùng spawn dịch theo. Tách sạch chỉ mất 3 bước:

1. Tạo Empty **CameraRig** tại `(0, 0, 0)`, kéo `Main Camera` làm con với Local Position `(0, 0, −10)`, giữ nguyên Orthographic Size `8` và Rotation `0`.
2. Cập nhật `PlayerMovement.cs` và `ScreenBounds.cs` từ gói bài 10 để lấy tâm gameplay từ `CameraRig` (parent) thay vì camera con đang rung.
3. Gắn `CameraShake` lên **Main Camera** (không gắn lên `CameraRig` nha):

**Assets/_ShootEmUp/Scripts/FX/CameraShake.cs**

```csharp
using System.Collections;
using UnityEngine;

namespace ShootEmUp.FX
{
    public sealed class CameraShake : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float defaultStrength = 0.25f;
        [SerializeField, Min(0.01f)] private float defaultDuration = 0.2f;

        private Vector3 restPosition;
        private Coroutine routine;

        private void OnEnable()
        {
            restPosition = transform.localPosition;
        }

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

`falloff` giảm đều từ `1` về `0` tạo cảm giác chấn động dịu dần tự nhiên; cú rung mới sẽ gọi `StopCoroutine` đè lên cú cũ chứ không cộng dồn rung loạn xạ; và `OnDisable` kéo camera về đúng `restPosition` để không bao giờ bị lệch khung hình vĩnh viễn.

Giờ quay lại `GameSfx`, kéo `CameraShake` vào ô còn trống là xong. Hạ địch thì rung nhẹ nhàng (`0.12` / `0.15 s`), còn tàu mình trúng đòn thì rung mạnh tay hơn (`0.25` / `0.2 s`) cho dễ phân biệt.

## Kiểm tra tích hợp

Anh em bấm Play chơi trọn một ván cho đã tay (bắn liên tục, diệt nhiều địch, bật khiên đỡ đòn, hết khiên, ăn đòn, Game Over rồi Restart) và để ý kỹ 4 điểm này:

- Nhặt bình hồi máu không được phát nhầm tiếng hit.
- Địch lấy lại từ pool không con nào bị kẹt trắng toát.
- Vụ nổ bung đúng vị trí địch chết xong tự chuyển về inactive trong `ExplosionPool`.
- Camera luôn trả về đúng `restPosition`, biên di chuyển tàu không bị trôi lúc màn hình đang rung.

![Ván chơi với đầy đủ âm thanh, flash, nổ và rung](/images/posts/unity-shmup/10/juice_08_juice.webp)

## Mã nguồn chặng này

[Tải script bài 10](/downloads/shmup/lesson-10.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Game trong Editor giờ đã trọn vẹn nghe nhìn rồi, sang bài cuối cùng để build và đưa lên WebGL nha: [Shmup #11](/lab/unity-shmup-11-build-webgl).
