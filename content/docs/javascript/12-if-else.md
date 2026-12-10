---
title: "Câu lệnh if else và Truthy/Falsy trong JavaScript"
description: "Cách rẽ nhánh trong JavaScript bằng if, else if, else, toán tử ba ngôi (? :) và bảng các giá trị truthy, falsy cần nắm để tránh lỗi logic ngầm."
section: "Điều khiển luồng"
order: 12
tags: ["if else javascript", "toán tử ba ngôi", "truthy", "falsy", "điều kiện"]
---

Từ nãy tới giờ code của mình hầu như chỉ chạy thẳng một mạch từ trên xuống dưới. Nhưng một ứng dụng web hay trò chơi thực tế luôn phải ra quyết định: người dùng chưa đăng nhập thì đẩy về trang login, giỏ hàng trống thì khóa nút thanh toán, máu về 0 thì hiện màn hình kết thúc. Câu lệnh `if...else` chính là công cụ để code rẽ nhánh theo từng tình huống.

## `if`, `else` và `else if`

Biểu thức điều kiện nằm trong cặp ngoặc tròn `(...)`. Nếu kết quả là đúng, JavaScript thực thi khối lệnh trong `{ ... }`; ngược lại nó nhảy sang nhánh `else` (nếu có):

```js
const hasPermission = false;

if (hasPermission) {
  console.log("Mở bảng quản trị");
} else {
  console.log("Bạn không có quyền truy cập");
}
// Bạn không có quyền truy cập
```

Khi có từ ba kịch bản trở lên, bạn nối thêm `else if`. JS kiểm tra tuần tự từ trên xuống dưới, hễ gặp nhánh đầu tiên thỏa mãn là chạy nhánh đó rồi **bỏ qua toàn bộ phần còn lại**:

```js
const score = 850;

if (score >= 1000) {
  console.log("Hạng S");
} else if (score >= 700) {
  console.log("Hạng A");
} else if (score >= 400) {
  console.log("Hạng B");
} else {
  console.log("Hạng C");
}
// Hạng A
```

Thứ tự viết điều kiện ở đây rất quan trọng. Nếu bạn lỡ đảo `score >= 400` lên đầu tiên, thì điểm `850` hay thậm chí `1500` đều bị giữ lại ở nhánh `Hạng B` và không bao giờ chạm được tới nhánh `Hạng S`. Nguyên tắc dễ nhớ: **đặt điều kiện chặt nhất hoặc ngưỡng cao nhất lên trên cùng**.

Một lỗi gõ phím khá âm thầm nữa là nhầm `===` thành một dấu `=`: ví dụ viết `if (hp = 0)` với biến `let hp`. Một dấu `=` là phép gán, nó vừa âm thầm xóa sạch `hp` về `0`, vừa trả về `0` (bị hiểu là sai) nên nhánh `if` không chạy và cũng chẳng có thông báo lỗi nào hiện ra. Dùng `const` bất cứ khi nào có thể sẽ giúp bạn phát hiện ngay lỗi gõ nhầm này bằng `TypeError`.

## Toán tử ba ngôi (`? :`) cho lựa chọn ngắn gọn

Nếu chỉ cần chọn một trong hai giá trị để gán vào biến hoặc chèn vào giao diện, viết nguyên cụm `if...else` năm dòng nhìn hơi cồng kềnh. Toán tử ba ngôi rút tất cả về một dòng theo khuôn `điều kiện ? giá trị đúng : giá trị sai`:

```js
const hp = 25;
const statusText = hp > 30 ? "Ổn định" : "Nguy hiểm";
console.log(statusText); // "Nguy hiểm"

const lives = 1;
console.log(`Còn ${lives} mạng${lives === 1 ? " (mạng cuối!)" : ""}`);
// Còn 1 mạng (mạng cuối!)
```

Lời khuyên cá nhân của mình: chỉ dùng toán tử ba ngôi cho đúng hai nhánh đơn giản. Tuyệt đối đừng lồng ba bốn dấu `? :` vào nhau trên một dòng, sau một tuần quay lại đọc chính bạn cũng phải mất cả phút mới lần ra nổi luồng chạy. Nhiều hơn hai nhánh cứ quay về `if...else if` cho sáng sủa.

## Truthy và Falsy: luật ngầm của `if` trong JavaScript

Trong JavaScript, thứ đặt bên trong `if (...)` không nhất thiết phải là `true` hay `false`. JS sẽ tự động quy đổi mọi giá trị về boolean để quyết định rẽ nhánh.

Tin tốt là bạn chỉ cần nhớ đúng danh sách các giá trị bị coi là **falsy** (tương đương `false`):

- `false`
- `0`, `-0` và `0n` (BigInt 0)
- `""` (chuỗi rỗng)
- `null`
- `undefined`
- `NaN`

Mọi thứ còn lại trong ngôn ngữ đều là **truthy** (tương đương `true`), bao gồm cả những thứ thoạt nhìn tưởng là rỗng như chuỗi `"0"`, chuỗi `"false"`, mảng rỗng `[]` và object rỗng `{}`.

```js
const username = "";

if (username) {
  console.log(`Xin chào ${username}`);
} else {
  console.log("Tên người dùng đang để trống");
}
// Tên người dùng đang để trống
```

Viết gọn kiểu `if (username)` rất tiện cho chuỗi hoặc kiểm tra object có tồn tại không, nhưng hãy cẩn thận với **hai cái bẫy kinh điển**:

1. **Khi số `0` là giá trị hợp lệ:** nếu một người dùng có `balance = 0` và bạn viết `if (balance)`, nhánh `else` sẽ chạy vì `0` là falsy. Với số, hãy so sánh tường minh như `if (balance !== undefined)` hoặc `if (balance >= 0)`.
2. **Kiểm tra mảng rỗng:** vì `[]` là **truthy**, nên `if (cart)` luôn đúng kể cả khi giỏ hàng không có món nào. Để kiểm tra mảng trống, luôn viết `if (cart.length === 0)`.

## Thử sức nhanh

Viết một đoạn kiểm tra kỹ năng dựa trên biến `mana`:

- Từ `20` trở lên: in `"Cầu lửa!"`
- Từ `5` đến dưới `20`: in `"Đánh thường"`
- Dưới `5`: in `"Hết mana"`

Sau đó dùng toán tử ba ngôi tạo biến `buttonLabel` nhận `"Sẵn sàng"` nếu `mana >= 20`, ngược lại nhận `"Đang hồi"`. Chạy thử với `mana = 12`.

<details>
<summary>Xem đáp án</summary>

```js
const mana = 12;

if (mana >= 20) {
  console.log("Cầu lửa!");
} else if (mana >= 5) {
  console.log("Đánh thường");
} else {
  console.log("Hết mana");
}
// Đánh thường

const buttonLabel = mana >= 20 ? "Sẵn sàng" : "Đang hồi";
console.log(buttonLabel); // "Đang hồi"
```

</details>

Trong trường hợp bạn cần so sánh một biến với nhiều giá trị cố định rời rạc (ví dụ trạng thái đơn hàng hoặc phím bấm điều hướng), câu lệnh ở bài kế tiếp [Switch trong JavaScript](/docs/javascript/switch) sẽ giúp code gọn hơn `else if` rất nhiều.
