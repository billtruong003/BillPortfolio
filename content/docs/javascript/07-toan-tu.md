---
title: "Toán tử trong JavaScript: số học, so sánh ===, logic và ??"
description: "Hướng dẫn chi tiết các nhóm toán tử trong JavaScript: số học, so sánh chặt === thay cho ==, toán tử logic && || ! và toán tử gán mặc định ?? (nullish coalescing)."
section: "Cơ bản"
order: 7
tags: ["toán tử javascript", "so sánh ===", "nullish coalescing", "logic"]
---

Có biến và kiểu dữ liệu rồi, giờ mình cần cách để tính toán và đặt điều kiện cho chúng. Đó là việc của toán tử: từ mấy phép cộng trừ nhân chia quen thuộc, kiểm tra xem người dùng đã đăng nhập chưa, cho tới gán giá trị dự phòng khi dữ liệu bị thiếu.

## Toán tử số học và gán rút gọn

JavaScript có đủ các phép toán cơ bản, thêm `%` (chia lấy phần dư) và `**` (lũy thừa):

```js
let hp = 100;
hp = hp - 25;           // 75
const subtotal = 12 * 3; // 36
const avg = 50 / 4;      // 12.5
const remainder = 50 % 4; // 2
const power = 2 ** 3;    // 8

console.log(hp, subtotal, avg, remainder, power);
```

Phép chia lấy dư `%` rất hay dùng cho các bài toán lặp chu kỳ, như kiểm tra số chẵn lẻ, tô màu xen kẽ từng dòng bảng, hay cứ mỗi 5 đợt quái thì gọi boss ra:

```js
const wave = 10;
const isBossWave = wave % 5 === 0;
console.log(isBossWave); // true
```

Khi muốn tính rồi gán ngược lại cho chính biến đó, viết rút gọn sẽ gọn mắt hơn nhiều:

```js
let score = 0;
score += 10; // score = score + 10
score *= 2;  // score = score * 2
score++;     // tăng thêm 1
console.log(score); // 21
```

## So sánh: luôn ưu tiên `===` và `!==`

Đây là một trong những điểm dễ dính bug nhất với người mới học JS. Ngôn ngữ có hai cặp toán tử so sánh bằng:

- **`==` và `!=` (so sánh lỏng):** tự động ép kiểu hai vế cho giống nhau rồi mới so sánh.
- **`===` và `!==` (so sánh chặt):** khác kiểu dữ liệu là trả về `false` ngay lập tức.

Nhìn mấy dòng dưới là bạn thấy ngay vì sao `==` dễ gây tai nạn:

```js
console.log(5 == "5");  // true
console.log(5 === "5"); // false

console.log(0 == "");   // true
console.log(0 === "");  // false
```

Với `==`, số `0` và chuỗi rỗng `""` bị đánh đồng là bằng nhau. Tưởng tượng người dùng có số dư `0` hoặc để trống ô nhập liệu mà logic web hiểu nhầm hai trường hợp đó thành một thì rất mệt lúc truy bug.

Thói quen chuẩn trong JavaScript hiện đại là **luôn dùng `===` và `!==`**. Nếu cần so sánh chuỗi lấy từ ô `<input>` với một con số, hãy chủ động chuyển chuỗi sang số trước:

```js
const rawInput = "5";
console.log(Number(rawInput) === 5); // true
```

Các toán tử so sánh lớn hơn, nhỏ hơn (`>`, `<`, `>=`, `<=`) hoạt động giống hệt toán học thông thường:

```js
const battery = 20;
console.log(battery <= 20); // true
console.log(battery !== 0); // true
```

## Toán tử logic: `&&`, `||`, `!`

Ba toán tử này giúp bạn ghép nhiều điều kiện lại thành một biểu thức duy nhất:

- **`&&` (VÀ):** chỉ đúng khi cả hai vế đều đúng.
- **`||` (HOẶC):** đúng khi chỉ cần một trong hai vế đúng.
- **`!` (PHỦ ĐỊNH):** đảo ngược `true` thành `false` và ngược lại.

```js
const isLoggedIn = true;
const isAdmin = false;

console.log(isLoggedIn && isAdmin); // false
console.log(isLoggedIn || isAdmin); // true
console.log(!isAdmin);              // true
```

Ví dụ kiểm tra xem nút thanh toán hoặc nút tung kỹ năng có được kích hoạt hay không:

```js
const isAlive = true;
const mana = 20;
const canCastSkill = isAlive && mana >= 15;
console.log(canCastSkill); // true
```

## Gán giá trị mặc định chuẩn với `??`

Khi đọc cấu hình hoặc dữ liệu từ bộ nhớ trình duyệt (`localStorage`), nhiều lúc giá trị trả về có thể là `null` hoặc `undefined`. Code đời cũ thường dùng `||` để gán giá trị dự phòng, nhưng cách này có một lỗ hổng lớn:

```js
const savedVolume = 0; // người dùng chủ động tắt tiếng (mức 0)
const volume = savedVolume || 50;
console.log(volume); // 50 (sai ý đồ, tự dưng bật loa lên 50!)
```

Nguyên nhân là `||` coi `0`, `""` và `false` đều là "sai" nên nhảy sang lấy vế phải.

Để giải quyết triệt để, ES2020 bổ sung toán tử **nullish coalescing `??`**. Nó chỉ dùng vế phải khi vế trái thực sự là **`null` hoặc `undefined`**, còn `0`, `""`, `false` vẫn được giữ nguyên:

```js
const savedVolume = 0;
console.log(savedVolume ?? 50); // 0

let savedTheme;
console.log(savedTheme ?? "light"); // "light"
```

Lưu ý nhỏ về cú pháp: JS không cho viết lẫn `??` chung với `||` hay `&&` trên cùng biểu thức mà thiếu ngoặc tròn (ví dụ `a || b ?? c` sẽ báo `SyntaxError: Unexpected token '??'`). Khi cần kết hợp, cứ bọc ngoặc tròn rõ ràng như `(a || b) ?? c`.

## Thứ tự ưu tiên phép tính

Nhân, chia, chia dư luôn chạy trước cộng, trừ, đúng như quy tắc toán phổ thông. Nhưng trong dự án thực tế, thay vì cố nhớ bảng ưu tiên dài hàng chục bậc, anh em cứ thêm dấu ngoặc tròn `(...)` vào chỗ nào dễ gây phân vân để người đọc hiểu ngay trong một giây:

```js
const basePrice = 100;
const shipping = 20;

console.log(basePrice + shipping * 2);   // 140
console.log((basePrice + shipping) * 2); // 240
```

## Mẹo thực chiến cần nhớ

- Thấy cần so sánh bằng thì gõ thẳng `===`, đừng phân vân với `==`.
- Thấy cần gán giá trị mặc định cho biến có thể là `null`/`undefined` (đặc biệt khi `0` hay `""` là dữ liệu hợp lệ) thì dùng `??`.

Tiếp theo, mình cùng xem cách xử lý văn bản gọn gàng trong bài [Chuỗi trong JavaScript](/docs/javascript/chuoi) nhé.
