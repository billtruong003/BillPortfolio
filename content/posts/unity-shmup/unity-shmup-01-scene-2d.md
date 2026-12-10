---
title: "Shmup #1: Camera 2D, Sorting Layer và nền sao cuộn"
date: "2026-09-14"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-01-scene-2d
series: "shmup"
order: 1
excerpt: "Cấu hình camera orthographic 9:16, phân lớp hiển thị bằng Sorting Layer và viết script cuộn nền sao liền mạch."
coverImage: "/images/posts/unity-shmup/01/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: true
---

## Bốn lớp hiển thị

Màn hình game gồm bốn lớp sprite xếp chồng từ dưới lên trên:

- **Background**: `BG` → `Stars-Far` → `Stars-Near`
- **Projectiles / Enemies**: đạn và kẻ địch
- **Player**: tàu và lửa động cơ
- **FX / UI**: hiệu ứng nổ và giao diện

Thứ tự vẽ đè do **Sorting Layer** quyết định, không phụ thuộc tọa độ Z. Đây là kết quả cuối bài:

![Tàu đứng giữa khung dọc, hai lớp sao trôi phía sau](/images/posts/unity-shmup/01/scene_08_scrolling-stars.webp)

Dựng xong toàn bộ bố cục tĩnh rồi mới gắn script di chuyển, tránh chồng chéo giữa lỗi bố cục và lỗi code. Từ project bài 0, tạo scene mới bằng template **Basic (URP)** và lưu thành `_ShootEmUp/Scenes/SEU_01_Scene.unity`.

## Camera orthographic 9 × 16 units

Trong Game view, thêm Fixed Resolution **1080 × 1920**. Xóa Directional Light vì sprite dùng material **Sprite-Unlit-Default** không cần ánh sáng.

Cấu hình Main Camera:

| Main Camera | Giá trị |
|---|---|
| Position / Rotation | (0, 0, −10) / (0, 0, 0) |
| Projection | Orthographic |
| Size | 8 |
| Background Type / Color | Solid Color / #0B0F2A |

![Bốn field cần đổi trên camera orthographic](/images/posts/unity-shmup/01/scene_02_camera-inspector.webp)

`Size` là **nửa** chiều cao camera. Với Size 8, khung nhìn cao 16 units; ở tỉ lệ 9:16, chiều rộng là `16 × 9/16 = 9` units. Camera đặt tại gốc nên vùng hiển thị là X ∈ `[−4.5, 4.5]` và Y ∈ `[−8, 8]`. Bốn giới hạn này dùng lại ở bài 2 (chặn biên tàu) và bài 7 (vị trí spawn địch).

## Đặt tàu tại Y = −5.5

Kéo sprite tàu vào scene, đặt tên `Player`, Position `(0, −5.5, 0)`.

Mép dưới camera nằm ở Y = −8. Tàu cao khoảng 2 units nên đặt tâm tại −5.5 sẽ đưa đáy tàu tới −6.5, chừa 1.5 units cho lửa động cơ và khoảng trống thao tác. Nếu sprite của bạn cao khác, tính lại theo cùng công thức.

![Transform và Sprite Renderer của Player](/images/posts/unity-shmup/01/scene_07_player-inspector.webp)

## Cấu hình Sorting Layer

Vào **Project Settings → Tags and Layers → Sorting Layers**, thêm lần lượt: `Background`, `Default`, `Enemies`, `Projectiles`, `Player`, `FX`, `UI`.

![Danh sách Sorting Layer theo đúng thứ tự vẽ](/images/posts/unity-shmup/01/scene_03_sorting-layers.webp)

Lớp nằm dưới trong danh sách được vẽ sau (đè lên lớp trên). Trong cùng lớp, `Order in Layer` lớn hơn vẽ sau.

Đừng nhầm **Sorting Layer** với **Layer** ở góc trên bên phải Inspector: Sorting Layer chỉ kiểm soát thứ tự vẽ 2D, còn Layer phục vụ va chạm physics (bài 5) và camera culling.

Đặt `Player` vào Sorting Layer **Player**, Order `0`.

## Lửa động cơ làm object con

Tạo Empty con của `Player` tên `EngineFire`, gắn Sprite Renderer với sprite lửa, Local Position khoảng `(0, −1.02, 0)`, Sorting Layer **Player**, Order in Layer **−1** để lửa nằm dưới thân tàu. Vì là object con, `EngineFire` sẽ tự bám theo khi tàu di chuyển ở bài 2.

![Cây Hierarchy với EngineFire là con của Player](/images/posts/unity-shmup/01/scene_01_hierarchy.webp)

## Dựng ba lớp nền

Tạo Empty `Background` tại gốc tọa độ với ba object con:

- **BG**: Sprite Renderer phủ tối thiểu 9 × 16 units, Sorting Layer `Background`, Order `0`. Với ảnh 1000 × 1000 px ở PPU 100, đặt scale `(1, 1.7, 1)` để được 10 × 17 units.
- **Stars-Far**: Sprite Renderer, Draw Mode **Tiled**, Size `(10, 40)`, alpha `0.45`, Sorting Layer `Background`, Order `1`. Texture sao phải bật Full Rect và lặp liền mép trên/dưới.
- **Stars-Near**: cấu hình như Stars-Far nhưng alpha `0.8` và Order `2` để tách lớp tiền cảnh.

![Sprite Renderer của Stars-Near ở chế độ Tiled](/images/posts/unity-shmup/01/scene_06_stars-near-inspector.webp)

<details><summary>Phương án thay thế nếu không có texture sao lặp</summary>

Với mỗi lớp, tạo Empty rồi rải khoảng 12 sprite Circle nhỏ trong vùng X ∈ `[−4.5, 4.5]`, Y ∈ `[−5, 5]`, scale `0.03–0.06`. Nhân đôi nhóm con đó lên Y `+10` và xuống Y `−10`. Hoa văn lặp mỗi 10 units, khớp `wrapDistance` bên dưới (bỏ qua các field Tiled).

</details>

## Đối chiếu Scene view và Game view

Scene view hiển thị toàn bộ phần nền tràn ra ngoài khung camera (phần sẽ trôi vào khi chạy), còn Game view chỉ cắt đúng vùng nhìn thấy.

![Scene view nhìn thấy cả phần nền tràn ra ngoài khung](/images/posts/unity-shmup/01/scene_04_scene-view.webp)

![Game view chỉ hiện đúng vùng camera cắt ra](/images/posts/unity-shmup/01/scene_05_game-view.webp)

Kiểm tra bố cục tĩnh trước khi viết code: nền kín mép Game view, lửa nằm sau đuôi tàu, sao xa mờ hơn sao gần.

## Script cuộn nền liên tục

Trong `_ShootEmUp/Scripts`, tạo Assembly Definition tên **ShootEmUp**, Root Namespace `ShootEmUp` (nếu chép `.asmdef` từ gói source thì bỏ qua bước tạo mới).

Tạo `Scripts/Background/ScrollingLayer.cs`:

**Assets/_ShootEmUp/Scripts/Background/ScrollingLayer.cs**

```csharp
using UnityEngine;
namespace ShootEmUp.Background
{
    public sealed class ScrollingLayer : MonoBehaviour
    {
        [SerializeField, Min(0f)] private float speed = 1f;
        [SerializeField, Min(0.01f)] private float wrapDistance = 10f;
        private Vector3 startPosition;
        private float distance;
        private void Awake() => startPosition = transform.position;
        private void Update()
        {
            distance = Mathf.Repeat(distance + speed * Time.deltaTime, Mathf.Max(0.01f, wrapDistance));
            transform.position = startPosition + Vector3.down * distance;
        }
    }
}
```

`Mathf.Repeat` giữ lại phần dư thay vì đặt `distance = 0`, nhờ vậy vị trí nhảy lại đúng một chu kỳ mà không khựng. Nếu dùng `if (distance > wrapDistance) distance = 0`, mỗi vòng lặp sẽ hụt một đoạn nhỏ gây giật hình.

Gắn `ScrollingLayer` lên hai lớp sao với `Wrap Distance = 10`: **Stars-Far** Speed `0.6`, **Stars-Near** Speed `1.8`. Tốc độ chênh nhau gấp 3 tạo chiều sâu parallax. Lưu ý `Wrap Distance` phải bằng đúng chu kỳ hoa văn (1000 px / 100 PPU = 10 units).

## Kiểm tra điểm lặp

Bấm Play và quan sát ít nhất 30 giây. Lớp xa mất `10 / 0.6 = 16.67` giây cho một chu kỳ (lớp gần là `5.6` giây), nên chỉ chạy vài giây sẽ không thấy lỗi đường nối.

Lỗi thường gặp:

- **Giật tại đường nối**: `Wrap Distance` không khớp chu kỳ texture, hoặc mép ảnh không liền.
- **Hở dải trống khi trôi**: chiều cao `Tiled Size` chưa đủ, tăng Y lên.
- **Nền đứng yên**: kiểm tra đã gắn script, bật component và đang ở Play Mode chưa.

## Mã nguồn chặng này

[Tải script bài 1](/downloads/shmup/lesson-01.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #2](/lab/unity-shmup-02-player-movement).
