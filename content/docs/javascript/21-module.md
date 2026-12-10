---
title: "ES Module (import và export) trong JavaScript"
description: "Tổ chức code JavaScript nhiều file gọn gàng với ES Module: named export, export default, import, script type=\"module\" trên trình duyệt và cấu hình ESM trên Node.js."
section: "Dữ liệu"
order: 21
tags: ["javascript", "module", "esm", "import", "export"]
---

Lúc mới dựng một dashboard nhỏ hay một mini game, nhét hết mọi thứ vào một file `app.js` duy nhất thấy cũng nhanh đấy. Nhưng chỉ cần dự án phình lên tầm 700 dòng là mỗi lần muốn sửa một hàm tính toán hay đổi giao diện HUD lại phải kéo thanh cuộn lên xuống như đi tìm đồ trong nhà kho tắt đèn. **ES Module** giúp anh em tách code thành nhiều file nhỏ theo đúng trách nhiệm, file nào cần gì thì `import` đúng thứ đó.

## Tại sao không dùng nhiều thẻ `<script>` kiểu cũ?

Ngày xưa người ta gắn nối tiếp nhiều thẻ `<script src="..."></script>` trong HTML. Cách đó có hai nhược điểm rất đau đầu:

- Mọi biến ở cấp ngoài cùng bị đổ chung vào phạm vi toàn cục (`window`). File `player.js` khai báo `let hp`, file `enemy.js` cũng khai báo `let hp` là trình duyệt báo ngay `SyntaxError: Identifier 'hp' has already been declared`.
- Thứ tự thẻ `<script>` trong HTML phải xếp chuẩn từng dòng; đảo lộn thứ tự là file sau gọi hàm chưa kịp tải.

ES Module xử lý trọn vẹn cả hai: mỗi file có phạm vi riêng biệt và tự khai báo rõ các phụ thuộc của nó.

## Chia sẻ bằng `export` và nạp lại bằng `import`

Mặc định mọi biến, hàm hay class trong một file module đều là nội bộ (private). Thứ nào muốn file khác dùng được thì đặt `export` phía trước (gọi là **named export**):

```js
// combat.js
export const MAX_HP = 100;

export function calcDamage(attack, defense) {
  return Math.max(1, attack - defense);
}

// Không export -> chỉ dùng nội bộ trong combat.js
function rollCrit() {
  return Math.random() < 0.15;
}
```

Ở file khác, dùng ngoặc nhọn để lấy đúng tên đã export:

```js
// main.js
import { MAX_HP, calcDamage } from "./combat.js";

let enemyHp = MAX_HP;
enemyHp -= calcDamage(22, 5);
console.log(enemyHp); // 83
```

Nếu hai file tình cờ có hàm trùng tên, anh em đổi tên ngay lúc import bằng từ khóa `as`:

```js
import { calcDamage as calcPlayerDamage } from "./combat.js";
```

Lưu ý rất quan trọng khi chạy ES Module trực tiếp trên trình duyệt (không qua bundler như Vite): đường dẫn tương đối **phải** bắt đầu bằng `./` hoặc `../` và ghi đầy đủ đuôi `.js`. Viết `from "combat.js"` hay `from "./combat"` đều sẽ báo lỗi tải module hoặc 404.

## `export default` và nên chọn kiểu nào?

Mỗi file có thể có tối đa một `export default` đại diện cho thành phần chính. Lúc `import` thì không cần ngoặc nhọn và đặt tên gì cũng được:

```js
// apiClient.js
export default class ApiClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
  }
}
```

```js
// main.js
import ApiClient from "./apiClient.js";
```

Kinh nghiệm làm việc nhóm của Bill là ưu tiên **named export** cho phần lớn module tiện ích và logic. Khi cả dự án thống nhất dùng tên cố định (`import { saveScore } from "./storage.js"`), chức năng tự động import, tìm kiếm toàn dự án và đổi tên (rename symbol) trong VS Code hoạt động chính xác hơn hẳn so với `export default`.

## Chạy module trên trình duyệt

Chỉ cần gắn duy nhất file đầu vào với thuộc tính `type="module"`. Trình duyệt sẽ tự đi theo các câu lệnh `import` để tải phần còn lại:

```html
<body>
  <p>Máu: <span id="hp">100</span></p>
  <script type="module" src="./js/main.js"></script>
</body>
```

Thiếu `type="module"` sẽ gặp ngay lỗi `SyntaxError: Cannot use import statement outside a module`.

Script có `type="module"` mang sẵn vài tiện ích rất đáng giá:

- Tự động hoạt động giống `defer`, chờ HTML phân tích xong mới chạy.
- Luôn bật **strict mode** (gán nhầm vào biến chưa khai báo sẽ báo lỗi ngay thay vì âm thầm tạo biến toàn cục).
- Hỗ trợ `await` ngay ở cấp ngoài cùng của file (top-level await, xem trang [Async await](/docs/javascript/async-await)).
- Yêu cầu chạy qua HTTP server (Live Server, Vite, `npx serve`), không mở trực tiếp bằng giao thức `file://`.

## Chạy ES Module bằng Node.js

Từ Node 20 trở đi, anh em dùng trực tiếp `import`/`export` bằng một trong hai cách: đặt đuôi file là `.mjs`, hoặc thêm một dòng cấu hình vào `package.json`:

```json
{
  "type": "module"
}
```

Xong xuôi thì chạy `node main.js` bình thường như trên trình duyệt.

## Gợi ý chia thư mục cho web tool hoặc mini game

```text
index.html
js/
  main.js      điểm khởi động, gắn sự kiện
  api.js       gọi fetch, tải cấu hình JSON
  combat.js    công thức tính toán thuần (dễ test)
  ui.js        hàm cập nhật DOM
  storage.js   đọc và ghi localStorage
```

Tách phần tính toán (`combat.js`), dữ liệu (`api.js`, `storage.js`) ra khỏi phần giao diện (`ui.js`) là bước đệm rất đẹp trước khi anh em làm quen với React, Vue hay bất kỳ framework nào.

Và tới đây, nền tảng JavaScript thuần của anh em đã rất vững rồi. Chặng cuối của bộ tài liệu này sẽ đưa mọi người sang [Giới thiệu TypeScript](/docs/javascript/typescript-gioi-thieu) để thêm lớp bảo vệ kiểu dữ liệu cho những dự án lớn hơn nhé.
