---
title: "Platformer #14: Nền cuộn vô hạn, làm bằng shader rồi bỏ shader"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-14-background
series: "platformer"
order: 14
excerpt: "Hậu cảnh lát vô hạn, tự trôi và có parallax chậm hơn tiền cảnh. Bản đầu viết shader tính UV theo toạ độ thế giới rồi bỏ vì phải tự gánh lại ba việc của sprite pipeline; bản cuối chỉ dùng SpriteRenderer Tiled kéo về theo từng ô, kèm chẩn đoán lỗi 'nhòe' thực ra do bóp tương phản."
coverImage: "/images/posts/unity-platformer/14/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Parallax", "Shader", "Pixel Art", "Tutorial"]
published: true
featured: false
---

Tiếp tục series nhé mọi người! Hôm nay mình sẽ lo phần hậu cảnh cho căn phòng đỡ trống trải. Bộ art có sẵn 6 hoa văn nền `64 × 64` pixel lát liền mạch trong `Backgrounds`. Yêu cầu nghe rất gọn: phủ kín khung nhìn bất kể phòng rộng tới đâu, tự trôi nhè nhẹ ngay cả khi nhân vật đứng yên, và cuộn chậm hơn thế giới (parallax) lúc camera chạy.

![Căn phòng với nền hoa văn sọc chéo màu xanh xám phía sau](/images/posts/unity-platformer/14/cover.webp)

Thay vì đặt một tấm nền khổng lồ rồi cuộn `material.mainTextureOffset` phụ thuộc kích thước phòng, ban đầu mình ham hố viết shader trước, nhưng làm xong lại bỏ hẳn để quay về sprite lát gạch. Mình kể luôn cả hai lần thử để anh em thấy vì sao cách đơn giản hơn lại thắng.

## Lần một: shader lấy UV từ toạ độ thế giới

Ý tưởng: giữ một hình chữ nhật dính theo camera, nhưng tính UV từ toạ độ thế giới `worldXY = camPos + s` (với `s` là vị trí pixel so với tâm màn hình). Để nền trôi theo camera với tỉ lệ `p` (`0` dính camera, `1` dính thế giới) và tự trôi theo `scroll`:

```hlsl
float2 offset = _Scroll.xy * _Time.y - _WorldSpaceCameraPos.xy * (1.0 - _Parallax);
float2 uv = (i.worldXY + offset) * _Tiling.xy;
```

Thay `worldXY = camPos + s` vào được `uv = (s + camPos·p + scroll·t) · tiling`. Khi camera dịch một đoạn `d`, hoa văn trên màn hình dịch đúng `d·p`. Thử dịch camera `+4` unit (`192` pixel màn hình):

| Đối tượng | Dịch trên màn hình | Parallax đo được | Giá trị đặt |
|---|---|---|---|
| Thế giới | `-192 px` | `1.000` | |
| Lớp xa | `-48 px` | `0.250` | `0.25` |
| Lớp gần | `-106 px` | `0.552` | `0.55` |

Toán học của shader thì chạy chuẩn không cần chỉnh, nhưng đổi lại mình phải tự đi vá ba thứ mà sprite pipeline của Unity vốn đã lo sẵn (trong đó có một quả bom chỉ nổ khi build WebGL):

| Vấn đề gặp phải trên bản shader | Hệ quả & cách vá |
|---|---|
| `_MainTex_TexelSize` trong `UnityPerMaterial` về `0` trên WebGL (Editor vẫn bình thường) | `1 / 0` sinh `NaN`, cả tấm nền thành một màu phẳng; phải thêm property `_Texels` gõ tay kích thước texture |
| Làm tròn UV về tâm texel bị thừa | Point filter vốn đã snap UV; thứ cần snap là offset theo world unit để khớp lưới pixel của sprite |
| `_Scroll * _Time.y` phình mãi theo thời gian chạy | Mở game lâu bị mất độ chính xác float và cuộn giật cục; phải tự quấn chu kỳ trong shader |

## Lần hai: Sprite Draw Mode Tiled kéo về theo ô

Cách thay thế bỏ hoàn toàn shader riêng: dùng một `SpriteRenderer` đặt Draw Mode `Tiled` đi theo camera để luôn phủ khung nhìn, cộng dồn `Drift` mỗi frame và trừ đi đúng 1 ô (`4` unit) mỗi khi đi hết chu kỳ. Trừ trọn một ô không gây nhảy hình và giữ `Drift` không bao giờ phình.

### Import hoa văn

Chọn `Backgrounds/1.png`: giữ `Sprite Mode = Single`, `Pixels Per Unit = 16` (1 ô hoa văn = `4 × 4` unit), `Filter Mode = Point`, `Compression = None`, và chỉnh thêm hai thông số bắt buộc cho nền lát là `Mesh Type = Full Rect` (để `Tiled` lát đúng hình chữ nhật thay vì cắt `Tight`) và `Wrap Mode = Repeat`.

![Import Settings của Backgrounds/1.png: Sprite Single, Pixels Per Unit 16, Mesh Type Full Rect, Generate Mipmap tắt, Wrap Mode Repeat, Filter Mode Point, 64x64 RGBA8](/images/posts/unity-platformer/14/bg-import.webp)

### ParallaxLayer

Tạo `Assets/_Common/Scripts/FX/ParallaxLayer.cs` (đặt trong `_Common` vì không phụ thuộc logic platformer):

```csharp
using UnityEngine;

namespace BillLab.Common.FX
{
    [ExecuteAlways]
    [RequireComponent(typeof(SpriteRenderer))]
    [DefaultExecutionOrder(200)]   // after any camera follow script, so it reads this frame's camera
    public sealed class ParallaxLayer : MonoBehaviour
    {
        [SerializeField] private Camera targetCamera;

        [Header("Drift")]
        [Tooltip("Direction of the constant scroll. Normalised, so only the angle matters.")]
        [SerializeField] private Vector2 direction = Vector2.right;
        [Tooltip("World units per second along that direction.")]
        [SerializeField] private float speed = 0.5f;

        [Header("Depth")]
        [Tooltip("0 = pinned to the camera, 1 = pinned to the world. Lower looks further away.")]
        [SerializeField, Range(0f, 1f)] private float parallax = 0.5f;

        [Header("Coverage")]
        [Tooltip("Extra tiles drawn past the edge of the view, so the wrap never shows.")]
        [SerializeField, Min(1)] private int paddingTiles = 2;

        public Vector2 Drift { get; private set; }
        public Vector2 TileSize => tile;
        public float ResetSeconds => speed <= 0f ? 0f : tile.x / speed;

        private SpriteRenderer sr;
        private Vector2 tile;

        private void OnEnable()
        {
            sr = GetComponent<SpriteRenderer>();
            if (targetCamera == null) targetCamera = Camera.main;
            Rebuild();
        }

        private void OnValidate()
        {
            sr = GetComponent<SpriteRenderer>();
            if (sr != null && sr.sprite != null) Rebuild();
        }

        private void Rebuild()
        {
            if (sr == null || sr.sprite == null || targetCamera == null) return;

            // one repeat of the pattern = the sprite at its native size
            tile = sr.sprite.bounds.size;
            if (tile.x <= 0f || tile.y <= 0f) return;

            sr.drawMode = SpriteDrawMode.Tiled;
            sr.tileMode = SpriteTileMode.Continuous;

            // cover the view plus a margin, rounded UP to whole tiles so the wrap is hidden
            var halfH = targetCamera.orthographicSize;
            var halfW = halfH * targetCamera.aspect;
            sr.size = new Vector2(
                Mathf.Ceil((halfW * 2f) / tile.x + paddingTiles * 2) * tile.x,
                Mathf.Ceil((halfH * 2f) / tile.y + paddingTiles * 2) * tile.y);
        }

        private void LateUpdate()
        {
            if (sr == null || targetCamera == null || tile.x <= 0f) return;

            if (Application.isPlaying)
            {
                Drift += direction.normalized * (speed * Time.deltaTime);
                // The reset. One whole tile looks identical to none, so subtracting tiles is
                // invisible, and it stops Drift growing for as long as the game is open.
                Drift = new Vector2(Wrap(Drift.x, tile.x), Wrap(Drift.y, tile.y));
            }

            Vector2 camPos = targetCamera.transform.position;

            // where the layer wants to be, then pulled back to the camera by whole tiles
            Vector2 want = camPos * (1f - parallax) + Drift;
            Vector2 rel = want - camPos;
            rel.x -= tile.x * Mathf.Round(rel.x / tile.x);
            rel.y -= tile.y * Mathf.Round(rel.y / tile.y);

            transform.position = new Vector3(camPos.x + rel.x, camPos.y + rel.y, transform.position.z);
        }

        private static float Wrap(float v, float period) => v - period * Mathf.Floor(v / period);
    }
}
```

`Rebuild` đọc kích thước một ô từ `sr.sprite.bounds.size` (`4 × 4` unit), bật `SpriteDrawMode.Tiled` và mở rộng kích thước tấm nền lên `48 × 36` (khung nhìn `32 × 18` cộng 2 ô đệm mỗi cạnh, làm tròn lên số ô chẵn để không lộ mép khi kéo về).

`[DefaultExecutionOrder(200)]` đảm bảo `LateUpdate` chạy sau `CameraFollow` (`100`) của bài 5; thiếu dòng này nền sẽ đọc vị trí camera của frame trước và lệch một nhịp mỗi khi camera tăng tốc hay dừng. Công thức `want = camPos * (1 - parallax) + Drift` cho `parallax = 0` dính theo camera, `parallax = 1` đứng yên như tilemap, ở giữa trôi ngược tỉ lệ `parallax`; sau đó trừ đi số ô nguyên lần `tile` khỏi độ lệch `rel` để giữ tấm nền luôn nằm ngay sau camera. `[ExecuteAlways]` cho phép xem nền bám theo camera ngay trong Scene view.

### Dựng nền trong scene

Tạo GameObject `Background` ở gốc scene (`z = 10` cho thoáng Scene view). Trong **Tags and Layers**, thêm Sorting Layer `Background` và kéo lên trên cùng (trên cả `Default`) để vẽ dưới mọi thứ. Gắn `Sprite Renderer` (sprite `1`, Sorting `Background`, Color `(0.42, 0.47, 0.64)`) và `Parallax Layer` (Target Camera `Main Camera`, Direction `(1, 0)`, Speed `0.6`, Parallax `0.35`, Padding Tiles `2`). Kích thước `48 × 36` và Draw Mode `Tiled` tự cập nhật; tốc độ `0.6` unit/giây kéo về một lần mỗi `6.67` giây.

![Inspector của Background: Sprite Renderer với sprite 1, Draw Mode Tiled 48 x 36, Tile Mode Continuous, Sorting Layer Background; Parallax Layer với Main Camera, Direction 1 0, Speed 0.6, Parallax 0.35, Padding Tiles 2](/images/posts/unity-platformer/14/parallax-inspector.webp)

### So với bản shader

| Hạng mục | Bản shader | Bản sprite |
|---|---|---|
| Khớp lưới pixel | Tự viết snap, dễ đặt sai chỗ | `Pixel Perfect Camera` xử lý đồng nhất như mọi sprite |
| Kích thước texture | Gõ tay `_Texels` vì `_MainTex_TexelSize` hỏng trên WebGL | Sprite tự biết qua `bounds.size` |
| Chặn phình float | Tự quấn `_Time` trong shader | Quấn `Drift` bằng một dòng `Wrap` |

Đi chung đường render sprite giúp nền hưởng trọn cùng point filter và cùng bước làm tròn pixel với tilemap lẫn nhân vật, nên thật sự chẳng có lý do gì phải tự gánh thêm một file shader nữa cả.

## "Nhòe" hoá ra là bóp tương phản

Một pha chẩn đoán khá vui: lúc đưa bản đầu cho người chơi thử, họ kêu nền bị nhòe dù mình đã chỉnh import settings chuẩn từng ly (`Point`, tắt mipmap, không nén, RGBA32). Mở soi lại bảng màu gốc của hai hoa văn mới vỡ lẽ:

| File | Số màu | Giá trị RGB và độ chênh |
|---|---|---|
| `1.png` | 2 | `(188, 203, 213)` và `(170, 186, 206)`, chênh ~18 |
| `5.png` | 2 | `(187, 184, 208)` và `(181, 169, 201)`, chênh ~6 |

Bản đầu mình nhân tint `0.24` cho nền tối đi khiến hai màu chỉ còn chênh ~4 đơn vị mỗi kênh (dưới ngưỡng mắt phân biệt), lại chồng thêm lớp `5.png` alpha `0.35` trôi ngược chiều:

![Bên trái: hai lớp nền chồng nhau với tint 0.24, cả nền thành một mảng xám tối gần như không thấy hoa văn. Bên phải: một lớp với tint 0.42, sọc chéo hiện rõ](/images/posts/unity-platformer/14/tint-two-vs-one.webp)

Cách phân biệt nhanh nhòe do filter/mipmap với bóp tương phản là đếm số màu duy nhất trong một mảng `200 × 100` pixel chụp Game view: lọc Bilinear sẽ sinh hàng chục màu trung gian, còn bản hai lớp của mình chỉ có đúng 4 màu chênh nhau ~3 đơn vị. Bỏ lớp thứ hai và nâng tint lên `0.42` cho ra đúng 2 màu chênh 8, cạnh pixel sắc nét hoàn toàn. Với pixel art tương phản thấp, một lớp rõ ràng luôn hiệu quả hơn hai lớp mờ chồng nhau; muốn thêm lớp thứ hai thì cần hoa văn gốc có tương phản cao hơn.

![Phóng to 8 lần một cạnh sọc của nền: cạnh là bậc thang pixel sắc, chỉ có 2 màu](/images/posts/unity-platformer/14/pixel-zoom.webp)

## Kiểm tra

| Hạng mục | Cách đo | Kết quả |
|---|---|---|
| Tốc độ trôi | Đọc `Drift` trong `5.02s` (ngắn hơn chu kỳ kéo về `6.67s`) | Tăng `0 -> 3.024`, đúng `0.600` unit/giây |
| Parallax | Tắt trôi, dịch camera `+4` unit | Nền dịch `-1.400` unit so với camera, khớp `4 × 0.35` |
| Độ nét | Đếm màu mảng `200 × 100` px nền trong ảnh chụp Game view | Đúng `2` màu, không có màu trung gian |

Lưu ý nhỏ là cửa sổ đo tốc độ bắt buộc phải ngắn hơn chu kỳ kéo về `6.67s`: nếu đo trong `8s`, `Drift` đã quấn một vòng và hụt mất `4` unit, làm kết quả tụt sai về khoảng `0.1` unit/giây. Trong Play mode, anh em thử đổi `Direction` sang `(1, 0.5)` để xem nền trôi chéo hoặc đặt `Parallax = 0` để khóa nền dính cứng vào màn hình nhé.

Vậy là gọn gàng phần hậu cảnh sắc nét rồi nha anh em. Bài 15 mình sẽ nối ba màn chơi qua `LevelCatalog`, lưu tiến trình, dựng màn chọn nhân vật, làm HUD pixel-perfect và build lên WebGL.
