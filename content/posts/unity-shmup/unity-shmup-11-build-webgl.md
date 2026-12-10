---
title: "Shmup #11: Build và xuất bản WebGL"
date: "2026-09-24"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-11-build-webgl
series: "shmup"
order: 11
excerpt: "Quy trình năm bước đưa scene hoàn chỉnh lên trình duyệt: kiểm tra Editor, cấu hình Build Profiles, chạy HTTP local, cấu hình header hosting và đo dung lượng."
coverImage: "/images/posts/unity-shmup/11/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Quy trình năm cổng kiểm tra

Đưa project từ Editor lên bản WebGL công khai đi qua 5 cổng tuần tự: **Editor** → **Build Web** → **HTTP local** → **Hosting** → **Đo và tối ưu**. Chốt sạch lỗi ở từng cổng giúp bạn cô lập nguyên nhân thay vì vừa sửa bug gameplay vừa dò lỗi trình duyệt/server.

Ta build trực tiếp scene cuối `SEU_10_Juice` từ bài 10, không cần nhân bản thành scene mới. Lưu scene và toàn bộ asset trước khi bắt đầu.

## Cổng 1: Xác nhận bản Editor

Chơi trọn một vòng từ 0 điểm tới Game Over rồi Restart: kiểm tra điều khiển, âm thanh, pickup và đảm bảo Console sạch lỗi đỏ. Ghi lại phiên bản Unity và các package đang dùng. Vì game điều khiển bằng bàn phím và gamepad (không có cảm ứng), nhớ ghi rõ điều này bên cạnh link chơi.

## Cấu trúc thư mục output WebGL

Unity biên dịch game thành bộ file tĩnh tải qua HTTP: `.wasm` (WebAssembly thực thi), `.data` (asset đóng gói), cùng `framework.js` và `loader.js` để khởi tạo.

```text
ShootEmUp/
  index.html
  TemplateData/
  Build/
    ShootEmUp.loader.js
    ShootEmUp.framework.js
    ShootEmUp.wasm
    ShootEmUp.data
```

Tên file thực tế phụ thuộc vào Product Name và cấu hình nén; luôn đối chiếu với `index.html` và không đổi tên file lẻ làm lệch đường dẫn của loader.

## Cổng 2: Cấu hình Build Profiles và Player Settings

Đảm bảo Unity Hub đã cài **Web Build Support**. Mở **File → Build Profiles** (thay cho Build Settings cũ ở Unity 6), chọn **Web** → **Switch Platform**. Trong **Scene List**, chỉ tick duy nhất `SEU_10_Juice` để tránh đóng gói nhầm scene bài học cũ làm phình dung lượng.

Thiết lập **Player Settings** cho lần build kiểm chứng đầu tiên:

| Setting | Giá trị ban đầu | Mục đích |
|---|---|---|
| Product Name | `ShootEmUp` | Tên bản build |
| Default Canvas | `540 × 960` | Khung dọc 9:16 |
| Compression Format | `Disabled` | Loại bỏ biến số header server ở lần test đầu |
| Data Caching | Bật | Cho phép trình duyệt cache `.data` |
| Managed Stripping | Mức mặc định | Đảm bảo chạy đúng trước, tối ưu sau |
| Exceptions | Giữ hỗ trợ lỗi | Đọc được stack trace khi debug |
| Development Build | Bật khi debug, tắt khi đo | Tách rõ bản chẩn đoán và bản release |

![Player Settings cho nền tảng Web](/images/posts/unity-shmup/11/build_01_player-settings-webgl.webp)

Tắt nén (`Disabled`) cho lần build đầu giúp xác nhận bản build chạy ổn trước khi đụng tới cấu hình nén của server. Build vào `Builds/WebGL/ShootEmUp` (nằm ngoài `Assets`). Lưu ý `Run In Background` không đảm bảo game chạy đều khi tab bị ẩn do trình duyệt tự bóp tiến trình tab nền.

## Cổng 3: Kiểm tra qua HTTP local

Chạy static server từ thư mục gốc project (cần Node.js):

```bash
npx serve Builds/WebGL/ShootEmUp
```

Mở URL local server cấp (không mở trực tiếp `index.html` qua `file://` vì trình duyệt chặn tải WebAssembly theo chính sách bảo mật).

Mở **DevTools** → tab **Network** và **Console**:

- Xác nhận 4 file `loader`, `framework`, `wasm`, `data` trả status `200` với đúng **Type** và kích thước (tránh bẫy server trả `200` nhưng nội dung là trang HTML lỗi).
- Click vào canvas trước khi bấm phím. Âm thanh bị im tới lần tương tác đầu tiên là [chính sách autoplay mặc định của trình duyệt mà Unity ghi nhận](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-audio.html), không phải lỗi game.
- Kiểm tra cả lần tải mới lẫn reload: di chuyển tới 4 mép, nhặt buff, chơi tới Game Over và Restart.

## Cổng 4: Hosting và HTTP Header

Upload nguyên thư mục build lên static host (giữ nguyên cấu trúc tương đối), dùng HTTPS và kiểm tra URL `index.html` trực tiếp trước khi nhúng iframe.

Khi chuyển sang bản release có nén (gzip hoặc Brotli), cấu hình đúng hai header trên server:

| Tệp | `Content-Encoding` | `Content-Type` |
|---|---|---|
| `.wasm` không nén | Không gắn `gzip`/`br` | `application/wasm` |
| `.wasm.gz` | `gzip` | `application/wasm` |
| `.wasm.br` | `br` | `application/wasm` |

Nếu host không cho tùy chỉnh header, bật **Decompression Fallback** trong Player Settings (giải nén bằng JS phía client, đánh đổi thời gian khởi động chậm hơn). Xem thêm [hướng dẫn triển khai Web của Unity](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-deploying.html). Nếu nhúng game khác origin với nơi lưu build, cần cấu hình thêm CORS; gặp `404` thì sửa đúng đường dẫn file thay vì thêm header hàng loạt.

## Cổng 5: Đo đạc trước khi tối ưu

| Chỉ số | Cách đo |
|---|---|
| Dung lượng output | Tổng byte các file trong thư mục build |
| Dữ liệu truyền tải | DevTools → Network, cold cache, cột Transfer Size |
| Thời gian vào game | Từ lúc mở URL tới khi điều khiển được tàu |
| Tính đúng đắn | Chạy lại kịch bản test đầy đủ sau mỗi thay đổi |

Thay đổi đúng một yếu tố mỗi lần (stripping, compression hoặc nén texture) và luôn ghi kèm điều kiện đo (trình duyệt, thiết bị, mạng, cold hay warm cache). Nếu tăng mức Managed Stripping, nhớ kiểm tra kỹ các đoạn khởi tạo và reflection.

<details><summary>Case study: nhúng vào mục Arcade của trang này</summary>

Trang này quản lý danh sách game tại `public/webgl-games/registry.json`. Mỗi entry khai báo URL thư mục `Build`, `buildName`, kiểu compression và tỉ lệ khung hình; component `UnityPlayer` đọc entry để dựng URL cho `loader`, `framework`, `wasm` và `data`. Khi host build trên CDN hoặc R2, upload trước, mở thử từng URL file thật rồi mới cập nhật registry.

</details>

## Checklist trước khi chia sẻ

- Mở link ở cửa sổ ẩn danh mới: không thiếu file, không lỗi đỏ trong Console.
- Âm thanh hoạt động sau lần click đầu tiên, khung hình giữ đúng tỉ lệ 9:16.
- Chơi trọn một ván, Restart không nhân đôi điểm hay event.
- Có ghi chú rõ yêu cầu bàn phím hoặc gamepad ngay cạnh game.

## Mã nguồn chặng này

[Tải script bài 11](/downloads/shmup/lesson-11.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.
