---
title: "Mảng (Array) trong JavaScript: map, filter, find và các thao tác cơ bản"
description: "Làm chủ mảng (array) trong JavaScript hiện đại: truy cập phần tử với at(), push/pop, biến đổi dữ liệu bằng map, filter, find và sắp xếp an toàn với toSorted()."
section: "Collection"
order: 10
tags: ["mảng javascript", "array", "map", "filter", "find"]
---

Khi làm web hay game, hiếm khi nào bạn chỉ làm việc với một món đồ hay một người dùng đơn lẻ. Danh sách công việc (todo), giỏ hàng, lịch sử giao dịch, hay kho trang bị của nhân vật đều là những tập hợp có thứ tự. Trong JavaScript, cấu trúc sinh ra cho việc đó là **mảng (array)**.

## Khởi tạo và truy cập phần tử

Mảng được viết trong cặp ngoặc vuông `[...]`, các phần tử ngăn cách bằng dấu phẩy:

```js
const tasks = ["Viết tài liệu", "Review PR", "Deploy bản mới"];
console.log(tasks[0]); // "Viết tài liệu"
console.log(tasks[2]); // "Deploy bản mới"
```

Chỉ số mảng luôn bắt đầu từ **`0`**. Phần tử đầu tiên nằm ở `[0]`, còn phần tử cuối nằm ở `length - 1`. Từ ES2022 trở đi, bạn có thể dùng `.at(-1)` để lấy phần tử cuối nhìn gọn hơn hẳn:

```js
console.log(tasks.length);   // 3
console.log(tasks.at(-1));   // "Deploy bản mới"
console.log(tasks[10]);      // undefined (không báo lỗi, chỉ trả về undefined)
```

Muốn cập nhật một vị trí cụ thể, cứ gán trực tiếp qua chỉ số:

```js
tasks[1] = "Fix bug UI";
console.log(tasks); // [ 'Viết tài liệu', 'Fix bug UI', 'Deploy bản mới' ]
```

## Thêm, bớt và kiểm tra nhanh

`push` thêm phần tử vào cuối mảng, còn `pop` rút phần tử cuối ra và trả về chính nó:

```js
const inventory = ["Kiếm gỗ"];
inventory.push("Bình máu", "Chìa khóa");
console.log(inventory); // [ 'Kiếm gỗ', 'Bình máu', 'Chìa khóa' ]

const removed = inventory.pop();
console.log(removed);   // "Chìa khóa"
console.log(inventory); // [ 'Kiếm gỗ', 'Bình máu' ]
console.log(inventory.includes("Bình máu")); // true
```

Như mình có nhắc ở trang [Biến](/docs/javascript/bien), mảng khai báo bằng `const` vẫn `push` hay `pop` thoải mái. `const` chỉ ngăn bạn gán nguyên một mảng khác vào tên biến `inventory`.

## Bộ ba cực mạnh: `map`, `filter`, `find`

Trong JavaScript hiện đại (và đặc biệt khi sau này anh em đụng React, Vue hay Node.js), bạn sẽ dùng ba hàm này nhiều hơn hẳn vòng `for` truyền thống. Điểm chung đáng quý của chúng là **không làm biến đổi mảng gốc**.

### `map`: biến đổi từng phần tử sang dạng mới

`map` đi qua từng phần tử, chạy một hàm chuyển đổi và trả về một mảng mới có cùng độ dài:

```js
const prices = [100, 250, 80];
const discounted = prices.map((price) => price * 0.9);

console.log(discounted); // [ 90, 225, 72 ]
console.log(prices);     // [ 100, 250, 80 ] (mảng gốc giữ nguyên)
```

Cú pháp `(price) => price * 0.9` là [arrow function](/docs/javascript/arrow-function), cứ đọc nôm na là "nhận vào `price`, trả về `price * 0.9`".

### `filter`: lọc giữ lại những phần tử đạt điều kiện

`filter` chỉ giữ lại các phần tử làm cho hàm điều kiện trả về `true`:

```js
const scores = [45, 120, 80, 300, 210];
const passed = scores.filter((score) => score >= 100);

console.log(passed);        // [ 120, 300, 210 ]
console.log(passed.length); // 3
```

### `find`: lấy phần tử đầu tiên khớp điều kiện

Khác với `filter` luôn trả về một mảng, `find` dừng lại ngay khi thấy phần tử đầu tiên thỏa điều kiện và trả về chính phần tử đó. Nếu không tìm thấy ai, nó trả về `undefined`:

```js
const products = [
  { id: 1, name: "Bàn phím cơ", stock: 0 },
  { id: 2, name: "Chuột không dây", stock: 12 },
  { id: 3, name: "Lót chuột", stock: 5 },
];

const available = products.find((p) => p.stock > 0);
console.log(available?.name); // "Chuột không dây"

const missing = products.find((p) => p.id === 99);
console.log(missing); // undefined
```

Để ý cách mình viết `available?.name` ở trên nhé. Vì `find` có thể trả về `undefined`, nếu đọc thẳng `missing.name` chương trình sẽ văng ngay `TypeError: Cannot read properties of undefined`. Luôn kiểm tra `if (missing)` hoặc dùng optional chaining `?.` trước khi đọc thuộc tính bên trong.

## Mẹo ES2023: sắp xếp không làm hỏng mảng gốc

Tiện nói về việc giữ nguyên mảng gốc, hàm `sort()` truyền thống sẽ sửa thẳng lên mảng ban đầu. Từ ES2023, JS có thêm **`toSorted()`** trả về bản sao đã sắp xếp, rất an toàn cho UI:

```js
const nums = [30, 5, 100, 20];
const asc = nums.toSorted((a, b) => a - b);

console.log(asc);  // [ 5, 20, 30, 100 ]
console.log(nums); // [ 30, 5, 100, 20 ]
```

## Phân biệt nhanh `map`, `filter` và `find`

| Phương thức | Kết quả trả về | Dùng khi nào |
| --- | --- | --- |
| `map` | Mảng mới cùng độ dài | Muốn đổi định dạng hoặc tính lại giá trị cho từng phần tử |
| `filter` | Mảng mới (có thể rỗng hoặc ngắn hơn) | Muốn lọc ra danh sách các mục thỏa điều kiện |
| `find` | Đúng một phần tử hoặc `undefined` | Muốn tìm duy nhất mục đầu tiên khớp tiêu chí |

Bạn còn có thể nối chuỗi (chaining) chúng cực kỳ gọn mắt. Ví dụ lọc các lượt chơi trên 100 điểm rồi thưởng thêm 10 điểm cho mỗi lượt:

```js
const rawScores = [120, 45, 300, 80, 210];
const bonusScores = rawScores
  .filter((score) => score > 100)
  .map((score) => score + 10);

console.log(bonusScores); // [ 130, 310, 220 ]
```

Ở ví dụ `products` bên trên, mỗi phần tử nằm trong `{ ... }` chính là một object. Anh em đi tiếp sang bài [Object trong JavaScript](/docs/javascript/object) để tìm hiểu sâu về cấu trúc dữ liệu quan trọng bậc nhất này, hoặc xem thêm cách duyệt mảng ở bài [Vòng lặp](/docs/javascript/vong-lap).
