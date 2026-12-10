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

## Mục tiêu và cách học

Series này dựng một game bắn máy bay màn hình dọc (9:16): lái tàu, bắn địch, vượt wave, nhặt buff, Game Over và Restart. Mỗi bài giải quyết một hệ thống độc lập với kết quả chạy thấy ngay trong Unity.

Triết lý xuyên suốt là **make it exist first, make it good later**. Bài 3 cố tình bắn đạn bằng `Instantiate` và `Destroy` để bài 4 thay bằng Object Pool trên chính vấn đề vừa tạo ra.

> **Yêu cầu đầu vào**
>
> Bạn cần nắm biến, điều kiện, vòng lặp, hàm và class C#. Nếu cần ôn lại, xem [tài liệu C# cho Unity](/docs/csharp). Event và coroutine sẽ được giải thích ngay tại bài sử dụng.
>
> Nếu thông số trên ảnh chụp Inspector lệch với bảng trong bài, lấy bảng trong bài làm chuẩn. Mỗi bài từ #1 trở đi kèm gói script `.zip` (không kèm scene hay prefab). Game điều khiển bằng bàn phím và gamepad, chưa hỗ trợ cảm ứng.

## Công cụ và tạo project

Project mẫu chạy trên **Unity 6000.3.10f1**, **URP 17.3.0**, **Input System 1.18.0**. Các bản Unity 6 khác có thể khác nhẹ giao diện nhưng cùng quy trình.

1. Trong Unity Hub, cài thêm module **Web Build Support** nếu bạn muốn xuất WebGL ở bài 11.
2. Tạo project mới theo template **Universal 3D**, đặt tên `ShmupLab`. Dùng template 3D vẫn làm game 2D bình thường bằng sprite unlit và camera orthographic, đồng thời khớp sẵn renderer cho shader ở bài 10.
3. Mở **Window → Package Manager**, cài **2D** feature set và **Input System** nếu chưa có. Chọn Yes khi Unity hỏi khởi động lại để chuyển input backend.
4. Xác nhận **Project Settings → Player → Active Input Handling** đang là Input System.

## Chuẩn bị sprite theo vai trò

Dùng bộ hình có sẵn hoặc tải [Kenney Space Shooter Extension](https://kenney.nl/assets/space-shooter-extension). Chọn asset theo vai trò thay vì tìm đúng tên file:

| Vai trò | Hình cần có | Tên gợi nhớ |
|---|---|---|
| Player | Tàu hướng mũi lên | Player |
| Đạn | Hình nhỏ dài theo Y | Laser |
| Địch | Hai hình phân biệt được | InsectBasic, InsectFast |
| Thiên thạch | Nhỏ, vừa, lớn | Asteroid |
| Pickup | Ba biểu tượng | Life, Shield, Rapid |
| Nền | Màu nền và hoa văn sao lặp | Background, Stars |

Kích thước pixel khác mẫu không thành vấn đề vì toàn bộ series tính theo PPU và world units. Nếu thiếu texture sao lặp, bài 1 có cách dựng sao bằng sprite trực tiếp trong Editor.

## Cấu trúc thư mục

Tạo các thư mục sau trong **Project window**:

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

`_ShootEmUp` chứa toàn bộ tài nguyên của game này, `ThirdParty` chứa asset tải ngoài, còn `_Common` để trống tới bài 4 cho Object Pool dùng chung.

Luôn di chuyển asset bên trong Project window thay vì File Explorer để Unity dời kèm file `.meta`. File `.meta` giữ GUID mà scene và prefab dùng để tham chiếu; mất `.meta` sẽ sinh lỗi Missing reference.

![Thư mục _ShootEmUp và _Common trong Project window](/images/posts/unity-shmup/00/setup_02_project-tree.webp)

## Cấu hình import sprite

Chọn sprite tàu trong Project window, chỉnh Inspector: **Texture Type = Sprite (2D and UI)**, **Sprite Mode = Single**, **Pixels Per Unit = 100**, rồi bấm Apply.

![Texture Importer: ba dòng cần đổi trước khi Apply](/images/posts/unity-shmup/00/setup_01_texture-importer.webp)

- `Single` dùng cho ảnh đơn; spritesheet nhiều hình chọn `Multiple` và cắt trong Sprite Editor.
- **PPU** quy đổi pixel sang world units: ảnh rộng 200 px ở PPU 100 với scale 1 sẽ rộng đúng 2 units. Camera bài sau rộng 9 units, nên tàu chiếm khoảng 2/9 chiều ngang màn hình.
- Với texture nền dùng chế độ `Tiled`, đặt thêm **Mesh Type = Full Rect**. Camera cố định nên có thể tắt mipmap.

Kéo thử tàu vào scene để kiểm tra hiển thị. Nếu không thấy, kiểm tra lại Sprite Mode, vùng slice và vị trí camera. Xong thì xóa object thử khỏi Hierarchy, giữ nguyên asset.

## Lưu mốc bằng Git

Nhân bản file `.unity` không đóng băng được bài cũ vì scene cũ vẫn trỏ tới cùng bộ script và prefab sắp sửa. Tạo Git repo ngang hàng với `Assets`, `Packages`, `ProjectSettings` và dùng `.gitignore`:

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

Giữ toàn bộ file `.meta`, `Packages` và `ProjectSettings`. Vào **Project Settings → Editor** đặt **Asset Serialization = Force Text** để diff được scene và prefab. Sau mỗi bài: Stop Play Mode, Save, commit và gắn tag `lesson-XX`.

## Kiểm tra trước khi sang bài 1

- Console không có lỗi đỏ.
- Sprite tàu kéo vào scene hiển thị đúng.
- Input System đã cài và kích hoạt.
- Thư mục `_ShootEmUp/Scripts` và `_ShootEmUp/Scenes` đã tạo sẵn.

## Mã nguồn chặng này

Bài 0 chưa có script. Từ bài 1 trở đi, mỗi bài có gói ZIP chứa code và assembly definition (không kèm scene hay prefab).

Tiếp theo: [Shmup #1](/lab/unity-shmup-01-scene-2d).
