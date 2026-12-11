---
title: "Chuỗi (String) trong JavaScript và các hàm xử lý hay dùng"
description: "Làm việc với chuỗi trong JavaScript hiện đại: template literal, thuộc tính length, at(), includes, trim, replaceAll, split và tính bất biến của string."
section: "Cơ bản"
order: 8
tags: ["chuỗi javascript", "string", "template literal", "split", "includes"]
---

Gần như mọi dữ liệu hiển thị lên màn hình web đều là chuỗi (string): tên tài khoản, đường dẫn URL, nội dung tìm kiếm, dòng chat hay thông báo lỗi. Thay vì phải viết vòng lặp thủ công để cắt ghép từng chữ, JavaScript trang bị sẵn khá nhiều phương thức giúp bạn xử lý văn bản chỉ trong một hai dòng.

## Ghép chuỗi hiện đại bằng template literal

Kiểu nối chuỗi cũ bằng dấu `+` rất dễ rối mắt và cực kỳ dễ quên dấu cách ở giữa:

```js
const playerName = "Aki";
const score = 120;
console.log("Người chơi " + playerName + " đạt " + score + "điểm");
// Người chơi Aki đạt 120điểm (thiếu dấu cách trước chữ "điểm")
```

Trong JavaScript hiện đại, bạn hãy bọc chuỗi bằng dấu backtick `` `...` `` (template literal) và nhúng trực tiếp biến hoặc biểu thức vào trong `${...}`:

```js
const playerName = "Aki";
const score = 120;
console.log(`Người chơi ${playerName} đạt ${score} điểm`);
// Người chơi Aki đạt 120 điểm

const hp = 35;
const maxHp = 50;
console.log(`Máu: ${hp}/${maxHp} (${(hp / maxHp) * 100}%)`);
// Máu: 35/50 (70%)
```

Template literal còn cho phép viết chuỗi nhiều dòng tự nhiên mà không cần chèn `\n` thủ công.

Một chi tiết nhỏ hay khiến người mới ngồi nhìn màn hình ngơ ngác: nếu bạn gõ nhầm dấu nháy kép `"Điểm: ${score}"` thay vì dấu backtick, JS sẽ không báo lỗi mà in ra nguyên xi dòng chữ `Điểm: ${score}`. Chỉ có dấu backtick `` ` `` (phím nằm ngay dưới nút `Esc`) mới kích hoạt `${...}` thôi nhé.

## Độ dài `length` và đọc ký tự với `.at()`

Thuộc tính `length` trả về số ký tự trong chuỗi, thường dùng nhất khi kiểm tra dữ liệu đầu vào từ form:

```js
const username = "Aki";
console.log(username.length); // 3

const input = "";
if (input.length === 0) {
  console.log("Vui lòng nhập tên người dùng");
}
```

Nhớ rằng `length` là thuộc tính nên không có dấu ngoặc tròn phía sau; gõ `username.length()` sẽ bị `TypeError: username.length is not a function`.

Để lấy từng ký tự theo vị trí (đếm từ `0`), bạn dùng ngoặc vuông hoặc phương thức `.at()` mới hơn (hỗ trợ chỉ số âm để lấy từ cuối chuỗi rất gọn):

```js
const code = "JS2025";
console.log(code[0]);      // "J"
console.log(code.at(-1));  // "5" (gọn hơn code[code.length - 1])
```

## Tìm kiếm và đổi chữ hoa chữ thường

`includes`, `startsWith` và `endsWith` đều trả về `true`/`false`, đọc lên gần giống tiếng Anh tự nhiên:

```js
const filename = "avatar-profile.png";
console.log(filename.includes("profile")); // true
console.log(filename.startsWith("avatar")); // true
console.log(filename.endsWith(".png"));     // true
```

Cả ba hàm này đều **phân biệt hoa thường**. Khi làm ô tìm kiếm (search box), anh em nên đưa cả chuỗi gốc lẫn từ khóa về chữ thường bằng `toLowerCase()` trước khi kiểm tra:

```js
const itemName = "Kiếm Lửa Huyền Thoại";
const keyword = "lửa";
console.log(itemName.toLowerCase().includes(keyword.toLowerCase())); // true
```

Một tính chất quan trọng cần ghi nhớ: **chuỗi trong JavaScript là bất biến (immutable)**. Mọi phương thức như `toUpperCase()`, `trim()`, `replace()` đều không sửa chuỗi cũ mà trả về một chuỗi hoàn toàn mới. Nếu muốn giữ kết quả mới, bạn phải gán lại vào biến:

```js
let title = "draft";
title.toUpperCase();
console.log(title); // "draft" (chưa đổi!)

title = title.toUpperCase();
console.log(title); // "DRAFT"
```

## Làm sạch, thay thế và tách chuỗi

Khi nhận dữ liệu từ người dùng, các hàm sau gần như xuất hiện trong mọi dự án:

- **`trim()`:** cắt sạch khoảng trắng thừa hai đầu (tránh trường hợp người dùng lỡ gõ `"  bill@mail.com "` làm sai kiểm tra).
- **`replace()` / `replaceAll()`:** thay thế từ khớp đầu tiên hoặc thay thế toàn bộ các chỗ xuất hiện.
- **`split()`:** tách chuỗi thành một [mảng](/docs/javascript/mang) dựa trên ký tự ngăn cách.

```js
const rawEmail = "   bill@example.com   ";
console.log(rawEmail.trim()); // "bill@example.com"

const slug = "hoc javascript co ban".replaceAll(" ", "-");
console.log(slug); // "hoc-javascript-co-ban"

const command = "/give Aki 50";
const parts = command.split(" ");
console.log(parts);    // [ '/give', 'Aki', '50' ]
console.log(parts[1]); // "Aki"
console.log(parts[2]); // "50" (lưu ý vẫn đang là chuỗi, chưa phải số)
```

## Thực hành nhỏ

Giả sử bạn nhận được một dòng CSV mô tả nhân vật có dính khoảng trắng thừa: `"  aki,mage,12  "`. Hãy cắt khoảng trắng hai đầu, tách theo dấu phẩy rồi dùng template literal in ra đúng định dạng `AKI (mage) - Lv.12`.

<details>
<summary>Xem lời giải tham khảo</summary>

```js
const raw = "  aki,mage,12  ";
const [name, role, level] = raw.trim().split(",");

console.log(`${name.toUpperCase()} (${role}) - Lv.${level}`);
// AKI (mage) - Lv.12
```

(Cú pháp `const [name, role, level] = ...` là array destructuring giúp lấy nhanh từng phần tử theo thứ tự thay vì viết `parts[0]`, `parts[1]`, `parts[2]`.)

</details>

Ở ví dụ `/give Aki 50` phía trên, `parts[2]` vẫn đang là chuỗi `"50"`. Cách chuyển chuỗi sang số an toàn và xử lý tính toán số học nằm ngay ở trang [Số trong JavaScript](/docs/javascript/so) nhé.
