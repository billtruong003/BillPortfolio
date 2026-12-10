---
title: "Cách chạy JavaScript trên trình duyệt và Node.js"
description: "Hướng dẫn 4 cách chạy JavaScript phổ biến nhất: DevTools Console, thẻ script trong HTML, tách file .js dùng defer và chạy qua dòng lệnh với Node.js."
section: "Bắt đầu"
order: 2
tags: ["chạy javascript", "script", "defer", "console", "nodejs"]
---

Viết code xong thì phải có chỗ bấm chạy và xem kết quả ngay mới vào đầu được. Với JavaScript, anh em có bốn cách chạy quen thuộc nhất, đi từ kiểu thử nhanh một dòng trên trình duyệt cho tới cách tổ chức file gọn gàng cho dự án thật.

## 1. Thử nhanh bằng Console của trình duyệt

Khi chỉ muốn kiểm tra một biểu thức hay test nhanh một hàm có sẵn, bạn không cần tạo file gì cả. Mở Chrome, Edge hoặc Firefox, nhấn **F12** (hoặc `Ctrl + Shift + J` trên Windows, `Cmd + Option + J` trên macOS) để bật thẳng tab **Console**, gõ code rồi bấm Enter:

```js
let score = 0;
score += 10;
console.log(score); // 10
```

Nếu muốn gõ nhiều dòng trong Console mà chưa chạy ngay, giữ `Shift + Enter` để xuống dòng.

Một điểm nhỏ hay làm người mới giật mình: nếu bạn dán lại đúng đoạn `let score = 0;` lần thứ hai trên cùng tab đó, Console sẽ báo `SyntaxError: Identifier 'score' has already been declared` vì biến `score` đã tồn tại trong phiên làm việc hiện tại. Chỉ cần bấm `F5` tải lại trang là sạch sẽ như mới.

## 2. Viết trực tiếp trong thẻ `<script>` của HTML

Console tiện để nháp, nhưng tải lại trang là bay màu hết. Muốn lưu code lại để chạy mỗi lần mở web, cách đơn giản nhất là đặt trong thẻ `<script>` của một file `index.html`:

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Bảng điểm mini</title>
</head>
<body>
  <h1>Điểm hiện tại: <span id="score">0</span></h1>

  <script>
    const scoreEl = document.querySelector("#score");
    scoreEl.textContent = "50";
  </script>
</body>
</html>
```

Mở file `index.html` này bằng trình duyệt, dòng chữ trên màn hình sẽ đổi thành `Điểm hiện tại: 50`.

Anh em để ý vị trí thẻ `<script>`: nó nằm ở cuối `<body>`, ngay sau thẻ `<span id="score">`. Trình duyệt đọc HTML từ trên xuống dưới. Nếu bạn nhét thẻ `<script>` đó lên `<head>`, đoạn code sẽ chạy trước khi thẻ `<span>` kịp sinh ra, khiến `querySelector` trả về `null` và dòng gán `textContent` lập tức quăng lỗi `TypeError: Cannot set properties of null`.

## 3. Tách riêng file `.js` và gắn bằng `defer`

Nhét vài dòng vào HTML thì ổn, nhưng code dài cỡ vài chục dòng trở lên mà vẫn trộn chung với thẻ HTML thì đọc rất nhức mắt. Cách làm chuẩn trong dự án web là tách riêng file JavaScript, chẳng hạn `app.js`:

```js
// app.js
const scoreEl = document.querySelector("#score");
scoreEl.textContent = "50";
console.log("Đã khởi tạo giao diện xong");
```

Sau đó kéo file đó vào HTML bằng thuộc tính `src`, và đặt ngay trong `<head>` kèm từ khóa **`defer`**:

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <title>Bảng điểm mini</title>
  <script src="app.js" defer></script>
</head>
<body>
  <h1>Điểm hiện tại: <span id="score">0</span></h1>
</body>
</html>
```

Thuộc tính `defer` báo cho trình duyệt cứ tải file `app.js` song song trong lúc đọc HTML, nhưng đợi dựng xong toàn bộ cây DOM mới thực thi code. Nhờ vậy vừa nhanh, vừa không bao giờ dính lỗi chưa tìm thấy thẻ HTML.

Một lưu ý nhỏ: khi thẻ `<script>` đã có thuộc tính `src`, hãy để phần giữa cặp thẻ trống hoàn toàn. Mọi dòng code viết chen vào giữa `<script src="app.js">...</script>` đều bị trình duyệt bỏ qua. (Sau này khi chia nhiều file dùng `import`/`export`, mọi người sẽ chuyển sang `<script type="module" src="app.js"></script>`, nó cũng tự có hành vi giống `defer` luôn.)

## 4. Chạy thẳng trên terminal bằng Node.js

Với các đoạn code thuần logic, tính toán, xử lý chuỗi hay làm bài tập mà chưa đụng tới giao diện HTML, chạy bằng **Node.js** cực kỳ nhanh gọn.

Bạn tải bản LTS (Node 20 hoặc mới hơn) tại trang chủ `nodejs.org`, cài xong thì mở terminal kiểm tra:

```bash
node -v
```

Nếu terminal trả về kiểu `v20.x.x` hoặc `v22.x.x` là máy đã nhận Node.

Tạo thử một file tên `calc.js`:

```js
const baseDamage = 12;
const critMultiplier = 2;
console.log(`Sát thương chí mạng: ${baseDamage * critMultiplier}`);
```

Rồi chạy trong terminal:

```bash
node calc.js
```

Kết quả hiện ra ngay tại chỗ:

```text
Sát thương chí mạng: 24
```

Nhớ rằng Node.js chạy ngoài trình duyệt nên không có trang web nào cả. Nếu bạn gọi `document.querySelector` trong file chạy bằng Node, nó sẽ báo `ReferenceError: document is not defined`.

## Chọn cách nào cho tiện

- **Thử nhanh một hai dòng cú pháp:** mở DevTools Console.
- **Làm web, UI hoặc mini game trình duyệt:** tách file `.js` riêng, gắn trong `<head>` bằng `defer`.
- **Học logic cơ bản, viết script hoặc tool CLI:** chạy bằng Node.js.

Các bài tiếp theo chủ yếu in kết quả qua `console.log` để anh em chạy đâu cũng được, cả Console lẫn Node. Tiếp theo mình xem kỹ hơn các cách xuất kết quả trong [Output trong JavaScript](/docs/javascript/output) nha.
