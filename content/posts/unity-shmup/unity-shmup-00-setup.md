---
title: "Shmup #0: Chuẩn bị project Unity 6"
date: "2026-09-13"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-00-setup
series: "shmup"
order: 0
excerpt: "Chuẩn bị công cụ, sprite, cấu trúc thư mục và quy trình lưu mốc Git cho series game bắn máy bay 2D trên Unity 6."
coverImage: "/images/posts/unity-shmup/00/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

Chào anh em, mình là Bill. Chào mừng đến với series làm game bắn máy bay 2D (9:16) trên Unity 6!

## Mục tiêu và cách học

Tụi mình sẽ dựng trọn vẹn game từ đầu: lái tàu, bắn địch, vượt wave, nhặt buff, Game Over, Restart rồi xuất WebGL. Mỗi bài giải quyết gọn một hệ thống, làm xong bấm Play thấy kết quả ngay.

Triết lý xuyên suốt là **make it exist first, make it good later**. Bài 3 cố tình bắn đạn bằng `Instantiate` và `Destroy` cho chạy trước, sang bài 4 mới thay bằng Object Pool trên chính vấn đề vừa tạo ra.

> **Yêu cầu đầu vào**
>
> Bạn cần nắm biến, điều kiện, vòng lặp, hàm và class C#. Cần ôn nhanh thì ghé [tài liệu C# cho Unity](/docs/csharp) nha. Event và coroutine sẽ giải thích ngay bài dùng tới.
>
> Nếu ảnh Inspector lệch với bảng trong bài, lấy bảng làm chuẩn nhé. Từ bài #1 trở đi đều có gói script `.zip` (không kèm scene hay prefab). Game hỗ trợ bàn phím và gamepad, chưa có cảm ứng.

## Công cụ và tạo project

Project mẫu chạy trên **Unity 6000.3.10f1**, **URP 17.3.0** và **Input System 1.18.0**. Bản Unity 6 khác có thể khác nhẹ giao diện nhưng cùng quy trình.

1. Trong Unity Hub, cài thêm **Web Build Support** để bài 11 build WebGL nhé.
2. Tạo project bằng template **Universal 3D**, đặt tên `ShmupLab`. Chọn 3D vẫn làm 2D bình thường bằng sprite unlit và camera orthographic, lại khớp sẵn renderer cho shader ở bài 10.
3. Mở **Window → Package Manager**, cài **2D** feature set và **Input System** nếu chưa có. Bấm Yes khi Unity hỏi khởi động lại.
4. Kiểm tra **Project Settings → Player → Active Input Handling** đã là Input System chưa.

## Chuẩn bị sprite theo vai trò

Anh em dùng bộ hình sẵn có hoặc tải [Kenney Space Shooter Extension](https://kenney.nl/assets/space-shooter-extension). Cứ chọn theo vai trò thay vì tìm đúng tên file:

| Vai trò | Hình cần có | Tên gợi nhớ |
|---|---|---|
| Player | Tàu hướng mũi lên | Player |
| Đạn | Hình nhỏ dài theo Y | Laser |
| Địch | Hai hình phân biệt được | InsectBasic, InsectFast |
| Thiên thạch | Nhỏ, vừa, lớn | Asteroid |
| Pickup | Ba biểu tượng | Life, Shield, Rapid |
| Nền | Màu nền và hoa văn sao lặp | Background, Stars |

Kích thước pixel khác mẫu không sao vì cả series tính theo PPU và world units. Thiếu texture sao lặp thì bài 1 có cách tự rải sao ngay trong Editor.

## Cấu trúc thư mục

Tạo sẵn các thư mục sau trong **Project window** cho gọn nhé:

```text
Assets/
  _ShootEmUp/
    Art/Sprites/
    Art/Shaders/
    Audio/
    Input/
    Prefabs/
    Scenes/
    ScriptableObjects/
    Scripts/
  _Common/Scripts/
  ThirdParty/
```

`_ShootEmUp` gom tài nguyên game này, `ThirdParty` chứa asset tải ngoài, còn `_Common` để trống tới bài 4 cho Object Pool dùng chung.

Thói quen quan trọng khi làm Unity: luôn di chuyển file trong Project window thay vì File Explorer nhé, để Unity dời kèm file `.meta` giữ GUID. Lỡ dời ngoài Windows làm mất `.meta` là cả scene báo Missing reference đỏ lòm ngay.

![Thư mục _ShootEmUp và _Common trong Project window](/images/posts/unity-shmup/00/setup_02_project-tree.webp)

## Cấu hình import sprite

Chọn sprite tàu trong Project window, chỉnh nhanh ba dòng này trên Inspector: **Texture Type = Sprite (2D and UI)**, **Sprite Mode = Single**, **Pixels Per Unit = 100**, rồi nhớ bấm Apply nha.

![Texture Importer: ba dòng cần đổi trước khi Apply](/images/posts/unity-shmup/00/setup_01_texture-importer.webp)

- `Single` dùng cho ảnh đơn; spritesheet nhiều hình thì chọn `Multiple` và cắt trong Sprite Editor.
- **PPU** đổi pixel sang world units: ảnh 200 px ở PPU 100 (scale 1) rộng đúng 2 units. Camera bài sau rộng 9 units nên tàu chiếm khoảng 2/9 chiều ngang, nhìn rất vừa mắt.
- Texture nền dùng `Tiled` nhớ bật thêm **Mesh Type = Full Rect**. Camera cố định nên tắt mipmap luôn.

Kéo thử tàu vào scene xem hiện chưa. Nếu không thấy thì kiểm tra Sprite Mode, vùng slice và vị trí camera. Ok rồi thì xóa object thử khỏi Hierarchy nha.

## Lưu mốc bằng Git

Đừng nhân bản `.unity` để lưu bài cũ nha, vì scene cũ vẫn trỏ chung script và prefab sắp sửa. Tạo Git repo ngang hàng `Assets`, `Packages`, `ProjectSettings` với `.gitignore` sau:

```gitignore
/Library/
/Temp/
/Obj/
/Logs/
/UserSettings/
/Builds/
*.csproj
*.sln
*.slnx
```

Giữ nguyên toàn bộ `.meta`, `Packages` và `ProjectSettings`. Vào **Project Settings → Editor** đặt **Asset Serialization = Force Text** để diff được scene và prefab. Xong mỗi bài: Stop Play Mode, Save, commit và gắn tag `lesson-XX`.

## Kiểm tra trước khi sang bài 1

- Console sạch lỗi đỏ.
- Sprite tàu kéo vào scene hiển thị đúng.
- Input System đã cài và bật.
- Thư mục `_ShootEmUp/Scripts` và `_ShootEmUp/Scenes` đã tạo sẵn.

## Mã nguồn chặng này

Bài 0 chưa có script. Từ bài 1 trở đi, mỗi bài có gói ZIP chứa code và assembly definition (không kèm scene hay prefab).

Xong phần khởi động rồi, sang bài 1 dựng khung game thôi anh em: [Shmup #1](/lab/unity-shmup-01-scene-2d).
