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

Hello anh em, lại là Bill đây. Project đã xong ở bài 0, hôm nay tụi mình dựng khung camera 9:16, Sorting Layer và nền sao cuộn mượt nhé.

## Bốn lớp hiển thị

Màn hình game xếp chồng bốn lớp sprite từ dưới lên:

- **Background**: `BG` → `Stars-Far` → `Stars-Near`
- **Projectiles / Enemies**: đạn và kẻ địch
- **Player**: tàu và lửa động cơ
- **FX / UI**: hiệu ứng nổ và giao diện

Thứ tự vẽ đè do **Sorting Layer** quyết định chứ không phụ thuộc Z. Kết quả cuối bài sẽ như thế này:

![Tàu đứng giữa khung dọc, hai lớp sao trôi phía sau](/images/posts/unity-shmup/01/scene_08_scrolling-stars.webp)

Mình dựng xong bố cục tĩnh trước rồi mới gắn script di chuyển, đỡ lẫn lỗi bố cục với lỗi code. Từ bài 0, tạo scene mới bằng template **Basic (URP)** và lưu thành `_ShootEmUp/Scenes/SEU_01_Scene.unity` nha.

## Camera orthographic 9 × 16 units

Trong Game view, thêm Fixed Resolution **1080 × 1920**. Xóa Directional Light vì sprite dùng **Sprite-Unlit-Default**, không cần ánh sáng.

Chỉnh Main Camera theo bảng này:

| Main Camera | Giá trị |
|---|---|
| Position / Rotation | (0, 0, −10) / (0, 0, 0) |
| Projection | Orthographic |
| Size | 8 |
| Background Type / Color | Solid Color / #0B0F2A |

![Bốn field cần đổi trên camera orthographic](/images/posts/unity-shmup/01/scene_02_camera-inspector.webp)

Nhớ nha, `Size` là **nửa** chiều cao camera. Size 8 cho khung cao 16 units; ở tỉ lệ 9:16, chiều rộng là `16 × 9/16 = 9` units. Camera tại gốc nên vùng hiển thị là X ∈ `[−4.5, 4.5]` và Y ∈ `[−8, 8]`, bài 2 (chặn mép tàu) và bài 7 (spawn địch) sẽ dùng lại đúng bốn biên này.

## Đặt tàu tại Y = −5.5

Kéo sprite tàu vào scene, đặt tên `Player`, Position `(0, −5.5, 0)`.

Mép dưới camera ở Y = −8. Tàu cao khoảng 2 units nên tâm ở −5.5 đưa đáy tàu tới −6.5, chừa 1.5 units cho lửa động cơ và khoảng thao tác. Sprite của bạn cao khác thì tính lại theo cùng công thức nhé.

![Transform và Sprite Renderer của Player](/images/posts/unity-shmup/01/scene_07_player-inspector.webp)

## Cấu hình Sorting Layer

Vào **Project Settings → Tags and Layers → Sorting Layers**, thêm lần lượt: `Background`, `Default`, `Enemies`, `Projectiles`, `Player`, `FX`, `UI`.

![Danh sách Sorting Layer theo đúng thứ tự vẽ](/images/posts/unity-shmup/01/scene_03_sorting-layers.webp)

Lớp nằm dưới danh sách vẽ sau (đè lên lớp trên); cùng lớp thì `Order in Layer` lớn hơn vẽ sau.

Người mới hay nhầm **Sorting Layer** với **Layer** góc trên phải Inspector: Sorting Layer lo thứ tự vẽ 2D, còn Layer lo va chạm physics (bài 5) và camera culling nha.

Đặt `Player` vào Sorting Layer **Player**, Order `0`.

## Lửa động cơ làm object con

Tạo Empty con của `Player` tên `EngineFire`, gắn Sprite Renderer với sprite lửa, Local Position `(0, −1.02, 0)`, Sorting Layer **Player**, Order **−1** để nằm dưới thân tàu. Là object con nên bài 2 tàu bay đâu lửa tự bám theo, khỏi viết thêm code.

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

Lúc này anh em nhìn qua hai cửa sổ sẽ thấy rõ sự khác biệt: Scene view hiện trọn cả phần nền dư ra ngoài khung camera (phần sắp trôi vào), còn Game view chỉ cắt đúng khung hình người chơi thấy.

![Scene view nhìn thấy cả phần nền tràn ra ngoài khung](/images/posts/unity-shmup/01/scene_04_scene-view.webp)

![Game view chỉ hiện đúng vùng camera cắt ra](/images/posts/unity-shmup/01/scene_05_game-view.webp)

Ngó kỹ bố cục tĩnh trước khi đụng vào code nha: nền phải kín hết mép Game view, lửa nằm sau đuôi tàu, lớp sao xa mờ hơn sao gần.

## Script cuộn nền liên tục

Trong `_ShootEmUp/Scripts`, tạo một Assembly Definition tên **ShootEmUp**, Root Namespace `ShootEmUp` (nếu anh em tải và chép `.asmdef` từ gói source thì khỏi tạo mới).

Tạo file `Scripts/Background/ScrollingLayer.cs`:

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

`Mathf.Repeat` giữ lại phần dư thay vì reset `distance = 0`, nên quay vòng mượt không khựng. Viết `if (distance > wrapDistance) distance = 0` sẽ bị hụt một đoạn nhỏ mỗi vòng, gây giật hình khó chịu lắm.

Gắn `ScrollingLayer` lên hai lớp sao với `Wrap Distance = 10`: **Stars-Far** Speed `0.6`, **Stars-Near** Speed `1.8`. Chênh tốc độ gấp 3 là ra chiều sâu parallax ngay. Nhớ đặt `Wrap Distance` bằng đúng chu kỳ hoa văn (1000 px / 100 PPU = 10 units) nha.

## Kiểm tra điểm lặp

Bấm Play và nhìn ít nhất 30 giây nhé. Lớp xa mất `10 / 0.6 = 16.67` giây cho một vòng (lớp gần `5.6` giây), chạy vài giây rồi tắt sẽ chưa kịp thấy lỗi đường nối.

Mấy lỗi hay gặp:

- **Giật tại đường nối**: `Wrap Distance` lệch chu kỳ texture, hoặc mép ảnh không liền.
- **Hở dải trống khi trôi**: `Tiled Size` chưa đủ cao, tăng Y lên.
- **Nền đứng yên**: kiểm tra đã gắn script, bật component và vào Play Mode chưa.

## Mã nguồn chặng này

[Tải script bài 1](/downloads/shmup/lesson-01.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Nền sao trôi đẹp rồi, sang bài 2 tụi mình cho tàu bay lượn thôi nha: [Shmup #2](/lab/unity-shmup-02-player-movement).
