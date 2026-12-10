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

## Bảng ánh xạ sự kiện sang phản hồi

Bài này giữ nguyên 100% luật gameplay, chỉ biến các sự kiện đã có thành phản hồi nghe nhìn:

- **Trước bài này (chỉ có logic)**: HP giảm, địch biến mất, điểm tăng.
- **Sau bài này (có phản hồi)**: nghe tiếng bắn, thấy hit flash, nhận biết kill bằng vụ nổ và phân biệt tàu trúng đòn qua âm thanh kèm rung camera.

Lưu scene bài 9 thành `SEU_10_Juice`. Bốn lớp phản hồi (âm thanh, flash, nổ, rung) hoạt động độc lập theo kiến trúc event listener: nếu tắt hết `GameSfx`, `HitFlash` và `ExplosionOnKill`, logic game vẫn chạy chính xác như bài 9.

| Sự kiện | Âm thanh | Hình ảnh | Camera |
|---|---|---|---|
| `Fired` | Laser (âm lượng nhỏ) | Đạn đã có | Không |
| `Enemy.Damaged` | Không bắt buộc | Flash ngắn | Không |
| `Enemy.Killed` | Explosion | Particle burst tại chỗ chết | Rung nhẹ |
| `Player.Damaged` | Hit riêng | Flash tàu | Rung mạnh hơn |
| `Collected` | Pickup | Khiên (nếu có) | Không |
| `GameOver` | Âm kết thúc | Panel đã có | Không thêm |

## 1. Âm thanh 2D (GameSfx)

Chuẩn bị 5 clip ngắn hoặc tải [Kenney Sci-fi Sounds](https://kenney.nl/assets/sci-fi-sounds), lưu trong `Audio/SFX`: `Laser`, `Explosion`, `Hit`, `Pickup`, `GameOver`.

Cập nhật `PlayerShooting.cs` và `PlayerPowerups.cs` từ gói bài 10 để bổ sung event `Fired` và `Collected`. Sự kiện `Health.Damaged` từ bài 5 chỉ bắn khi trúng sát thương thật, nên hồi máu sẽ không phát nhầm tiếng va chạm.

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

- `PlayOneShot` cho phép nhiều clip chồng lên nhau trên cùng một `AudioSource` (không cắt ngang tiếng đang phát như `Play`).
- `laserVolume = 0.35` hạ tiếng bắn liên thanh để không lấn át tiếng tàu bị trúng đòn.

Tạo Empty `GameSfx`, gắn `AudioSource` (**Play On Awake = tắt**, **Spatial Blend = 0** cho âm 2D) và `GameSfx`. Nối 5 nguồn event và 5 clip (tạm để trống `Camera Shake` tới phần 4). Đảm bảo chỉ có đúng một `AudioListener` trên Main Camera.

![GameSfx trước khi nối năm nguồn và năm clip](/images/posts/unity-shmup/10/juice_01_gamesfx-before.webp)

![GameSfx sau khi nối đủ](/images/posts/unity-shmup/10/juice_02_gamesfx-after.webp)

Chạy thử từng âm thanh; nếu một thao tác phát hai tiếng chồng, kiểm tra xem scene có bị trùng hai `GameSfx` không.

## 2. Hit Flash bằng Shader và MaterialPropertyBlock

Hit flash đổi màu RGB của sprite sang trắng trong thời gian ngắn (`0.08` giây) nhưng giữ nguyên alpha để không mất viền. Tạo `Art/Shaders/SpriteFlash.shader` (shader unlit tối giản tương thích URP):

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

Lưu ý hàm `frag` trộn `lerp` trước rồi mới nhân `tex.a` đúng một lần để khớp chế độ premultiplied alpha (`Blend One OneMinusSrcAlpha`), tránh viền bán trong suốt bị tối.

Tạo Material **Mat_SpriteFlash** dùng shader `ShootEmUp/SpriteFlash` (`Flash Amount = 0`), gán cho `SpriteRenderer` của `Player` và prefab địch, sau đó gắn `HitFlash` lên cả hai:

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

- `MaterialPropertyBlock` ghi đè `_FlashAmount` cho từng renderer mà không nhân bản material như `.material.SetFloat(...)`.
- `SetFlash(0f)` trong `OnEnable` và `OnDisable` tránh trường hợp địch chết đúng lúc đang nháy trắng rồi tái sinh trong trạng thái trắng toát.

![Một frame flash trên con địch vừa trúng đạn](/images/posts/unity-shmup/10/juice_04_enemy-prefab-hitflash.webp)

![Flash trắng trong 0.08 giây](/images/posts/unity-shmup/10/juice_05_flash-frame.webp)

Kiểm tra: địch 2 HP nháy ở phát đầu; tàu có khiên không phát `Damaged` nên không nháy khi đòn bị chặn.

## 3. Hiệu ứng nổ theo Pool

Tạo Empty **FX_Explosion** và thêm `ParticleSystem`:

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

- **Simulation Space = World**: hạt nổ giữ nguyên vị trí thế giới thay vì bị kéo đi khi object tái sử dụng.
- **Stop Action = Callback**: bắt buộc bật để Unity gọi `OnParticleSystemStopped()` trả object về pool.
- Preview trực tiếp trong Scene view trước khi nối code để chắc chắn material hạt hiển thị đúng.

Gắn `PooledObject` và `PooledParticle` rồi lưu thành prefab:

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

Tạo `ExplosionPool` (`Prefab = FX_Explosion`, `Prewarm = 8`, `Max Size = 30`), gắn `ExplosionOnKill` (có sẵn trong gói bài 10) vào scene và nối pool. `ExplosionOnKill` đặt vị trí/scale trước khi bật object để burst đầu tiên xuất hiện đúng tại chỗ địch chết.

![Vụ nổ tại chỗ con địch vừa chết](/images/posts/unity-shmup/10/juice_07_explosion-frame.webp)

## 4. Rung camera tách CameraRig

Nếu rung trực tiếp `Main Camera`, `ScreenBounds` sẽ đọc theo vị trí lệch làm biên di chuyển tàu và vùng spawn dịch chuyển theo. Cách tách sạch:

1. Tạo Empty **CameraRig** tại `(0, 0, 0)`, kéo `Main Camera` làm con với Local Position `(0, 0, −10)`, giữ nguyên Orthographic Size `8` và Rotation `0`.
2. Cập nhật `PlayerMovement.cs` và `ScreenBounds.cs` từ gói bài 10 để lấy tâm gameplay từ `CameraRig` (parent) thay vì camera con đang rung.
3. Gắn `CameraShake` lên **Main Camera** (không gắn lên `CameraRig`):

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

`falloff` giảm tuyến tính từ `1` về `0` tạo cảm giác va đập tắt dần; cú rung mới gọi `StopCoroutine` ghi đè cú cũ thay vì cộng chồng; `OnDisable` trả về `restPosition` để camera không lệch cố định.

Kéo `CameraShake` vào ô tương ứng trên `GameSfx`. Kill dùng rung nhẹ (`0.12` / `0.15 s`), còn tàu trúng đòn dùng mặc định mạnh hơn (`0.25` / `0.2 s`).

## Kiểm tra tích hợp

Chơi một vòng đầy đủ (bắn liên tục, diệt nhiều địch, chặn hit bằng khiên, hết khiên, trúng đòn, Game Over, Restart) và xác nhận:

- Nhặt bình máu không phát tiếng hit.
- Địch tái sử dụng từ pool không bị kẹt màu trắng.
- Vụ nổ nổ đúng chỗ địch chết và tự quay về inactive trong `ExplosionPool`.
- Camera quay về đúng `restPosition`, biên di chuyển tàu không trôi lúc rung.

![Ván chơi với đầy đủ âm thanh, flash, nổ và rung](/images/posts/unity-shmup/10/juice_08_juice.webp)

## Mã nguồn chặng này

[Tải script bài 10](/downloads/shmup/lesson-10.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #11](/lab/unity-shmup-11-build-webgl).
