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

Hello anh em, chào mừng đến với bài cuối cùng của series Shmup trên Unity 6! Game chạy êm trong Editor rồi, hôm nay mình đóng gói bản WebGL để gửi link cho bạn bè chơi ngay trên trình duyệt nhé.

## Quy trình năm cổng kiểm tra

Đưa game từ Editor lên WebGL nên đi tuần tự qua 5 cổng: **Editor** → **Build Web** → **HTTP local** → **Hosting** → **Đo và tối ưu**. Chốt sạch từng cổng giúp cô lập lỗi nhanh, tránh vừa sửa bug gameplay vừa dò lỗi server.

Build thẳng scene `SEU_10_Juice` từ bài 10, không cần nhân bản scene mới. Nhớ lưu sạch scene và asset trước khi bắt đầu nha.

## Cổng 1: Xác nhận bản Editor

Chơi trọn một vòng từ 0 điểm tới Game Over rồi Restart: kiểm tra điều khiển, âm thanh, pickup và đảm bảo Console sạch lỗi đỏ. Ghi lại phiên bản Unity cùng các package đang dùng. Game chơi bằng bàn phím và gamepad (không cảm ứng), nhớ ghi rõ điều này cạnh link chơi nhé.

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

Tên file cụ thể sẽ đi theo Product Name và chế độ nén bạn chọn; cứ đối chiếu với `index.html` và tuyệt đối đừng tự ý đổi tên lẻ từng file kẻo loader tìm không ra đường dẫn nha.

## Cổng 2: Cấu hình Build Profiles và Player Settings

Chắc chắn Unity Hub đã có sẵn **Web Build Support** nhé. Mở **File → Build Profiles** (trên Unity 6 mục này thay cho Build Settings cũ), chọn **Web** → **Switch Platform**. Trong **Scene List**, chỉ tick đúng duy nhất `SEU_10_Juice` thôi, đừng để dính mấy scene bài học cũ làm phình dung lượng bản build.

Chỉnh **Player Settings** cho lần build thử đầu tiên theo bảng này:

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

Mẹo cho lần build đầu là cứ tắt nén (`Disabled`) để xác nhận bản build chạy ổn trước khi đụng cấu hình server. Build vào `Builds/WebGL/ShootEmUp` (nằm ngoài `Assets` nhé). Lưu ý `Run In Background` không bảo đảm game chạy đều khi ẩn tab vì trình duyệt tự bóp tiến trình tab nền.

## Cổng 3: Kiểm tra qua HTTP local

Chạy static server từ thư mục gốc project (cần Node.js):

```bash
npx serve Builds/WebGL/ShootEmUp
```

Mở URL local server cấp (đừng mở thẳng `index.html` qua `file://` vì trình duyệt chặn WebAssembly).

Mở **DevTools** → tab **Network** và **Console**:

- Xác nhận 4 file `loader`, `framework`, `wasm`, `data` trả `200` đúng **Type** và dung lượng (tránh bẫy server trả `200` nhưng nội dung là trang HTML lỗi).
- Click vào canvas trước khi bấm phím. Âm thanh im tới cú click đầu là [chính sách autoplay mặc định của trình duyệt mà Unity ghi nhận](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-audio.html), không phải lỗi game đâu nha.
- Test cả tải mới lẫn reload: lái chạm 4 mép, nhặt buff, Game Over và Restart.

## Cổng 4: Hosting và HTTP Header

Upload nguyên thư mục build lên static host (giữ nguyên cấu trúc), dùng HTTPS và kiểm tra URL `index.html` trực tiếp trước khi nhúng iframe.

Khi chuyển sang bản release có nén (gzip hoặc Brotli), cấu hình đúng hai header trên server:

| Tệp | `Content-Encoding` | `Content-Type` |
|---|---|---|
| `.wasm` không nén | Không gắn `gzip`/`br` | `application/wasm` |
| `.wasm.gz` | `gzip` | `application/wasm` |
| `.wasm.br` | `br` | `application/wasm` |

Nếu nền tảng host không cho bạn tùy chỉnh header, cứ bật **Decompression Fallback** trong Player Settings (nó sẽ giải nén bằng JS phía trình duyệt, hơi chậm lúc khởi động một chút nhưng chạy được ở mọi nơi). Anh em có thể đọc thêm trong [hướng dẫn triển khai Web của Unity](https://docs.unity3d.com/6000.0/Documentation/Manual/webgl-deploying.html). Nếu nhúng game ở domain khác với nơi lưu build thì nhớ cấu hình thêm CORS; còn thấy `404` thì kiểm tra lại đúng đường dẫn file trước thay vì đi thêm header lung tung nhé.

## Cổng 5: Đo đạc trước khi tối ưu

| Chỉ số | Cách đo |
|---|---|
| Dung lượng output | Tổng byte các file trong thư mục build |
| Dữ liệu truyền tải | DevTools → Network, cold cache, cột Transfer Size |
| Thời gian vào game | Từ lúc mở URL tới khi điều khiển được tàu |
| Tính đúng đắn | Chạy lại kịch bản test đầy đủ sau mỗi thay đổi |

Mỗi lần tối ưu chỉ đổi đúng một thứ (stripping, compression hoặc nén texture) rồi ghi rõ điều kiện đo (trình duyệt, máy, mạng, cold hay warm cache) để biết cái gì thực sự có tác dụng. Nếu tăng mức Managed Stripping lên cao, nhớ chạy test kỹ lại mấy đoạn khởi tạo và reflection nha.

<details><summary>Case study: nhúng vào mục Arcade của trang này</summary>

Trang này quản lý danh sách game tại `public/webgl-games/registry.json`. Mỗi entry khai báo URL thư mục `Build`, `buildName`, kiểu compression và tỉ lệ khung hình; component `UnityPlayer` đọc entry để dựng URL cho `loader`, `framework`, `wasm` và `data`. Khi host build trên CDN hoặc R2, upload trước, mở thử từng URL file thật rồi mới cập nhật registry.

</details>

## Checklist trước khi chia sẻ

Trước khi gửi link cho mọi người chơi, anh em mở tab ẩn danh check nhanh bốn mục này nhé:

- Tải sạch không thiếu file, Console không báo lỗi đỏ.
- Âm thanh kêu bình thường sau cú click đầu tiên, khung hình giữ đúng tỉ lệ dọc 9:16.
- Chơi trọn một ván, bấm Restart không bị nhân đôi điểm hay bắn trùng event.
- Có dòng chú thích rõ game chơi bằng bàn phím hoặc gamepad ngay cạnh khung game.

## Mã nguồn chặng này

[Tải script bài 11](/downloads/shmup/lesson-11.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Chúc mừng anh em đã đi trọn từ project trống tới bản Shmup chạy trên trình duyệt! Cảm ơn mọi người đã đồng hành cùng Bill, hẹn gặp lại ở các series Unity tiếp theo nha.
