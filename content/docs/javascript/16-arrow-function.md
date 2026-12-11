---
title: "Arrow function trong JavaScript"
description: "Cách dùng arrow function (=>) trong JavaScript: return ngầm, trả về object literal, kết hợp với filter, map, toSorted và lý do không nên dùng cho method của object."
section: "Hàm"
order: 16
tags: ["javascript", "arrow function", "callback", "this", "es2023"]
---

Mở bất kỳ repo JavaScript hay TypeScript nào hiện nay, từ React, Node.js tới các tool web nhỏ, anh em sẽ thấy dấu mũi tên `=>` xuất hiện dày đặc. Đó chính là **arrow function**, một cách viết hàm gọn hơn, đặc biệt mượt khi truyền làm callback cho các hàm xử lý mảng hoặc sự kiện.

## So nhanh với `function` thường

```js
function double(value) {
  return value * 2;
}

const doubleArrow = (value) => {
  return value * 2;
};

console.log(double(15));      // 30
console.log(doubleArrow(15)); // 30
```

Arrow function không tự đứng độc lập có tên như `function double()`, nên nếu muốn gọi lại nhiều lần thì anh em gán nó vào một biến `const`.

## Return ngầm cho hàm một biểu thức

Khi thân hàm chỉ tính đúng một biểu thức rồi trả về, các bạn bỏ luôn cặp ngoặc nhọn `{}` và từ khóa `return`:

```js
const double = (value) => value * 2;
const calcDamage = (attack, defense) => Math.max(0, attack - defense);
const rollD6 = () => Math.floor(Math.random() * 6) + 1;

console.log(double(12));         // 24
console.log(calcDamage(20, 6));  // 14
console.log(rollD6());           // số ngẫu nhiên từ 1 tới 6
```

Nếu chỉ có đúng một tham số, JS cho phép bỏ luôn ngoặc tròn kiểu `value => value * 2`. Tuy nhiên giữ ngoặc `(value) =>` giúp code đồng nhất, sau này thêm tham số thứ hai hoặc thêm kiểu bên TypeScript đỡ phải gõ lại cặp ngoặc.

> **Cẩn thận chỗ này:** hễ đã mở ngoặc nhọn `{ ... }` là JS coi đó là thân hàm nhiều dòng, không còn return ngầm nữa. Viết `const double = (n) => { n * 2 };` sẽ luôn trả về `undefined`. Nếu muốn return ngầm một object literal, anh em bắt buộc bọc nó trong ngoặc tròn `({})` để JS không hiểu nhầm `{` là đầu thân hàm:

```js
const createTag = (label) => ({ label, active: true });
console.log(createTag("urgent")); // { label: 'urgent', active: true }
```

## Sân chơi tốt nhất của arrow function: pipeline dữ liệu

Đây mới là chỗ mũi tên `=>` tỏa sáng thật sự. Khi lọc, biến đổi và sắp xếp dữ liệu cho một bảng dashboard hay danh sách người chơi, viết bằng `function` thường rất rối mắt, còn arrow function đọc trôi chảy từ trên xuống dưới:

```js
const players = [
  { name: "Aki", score: 180, active: true },
  { name: "Mira", score: 420, active: true },
  { name: "Ken", score: 95, active: false },
  { name: "Linh", score: 310, active: true },
];

const leaderboard = players
  .filter((p) => p.active)
  .toSorted((a, b) => b.score - a.score)
  .map((p, index) => `#${index + 1} ${p.name} (${p.score})`);

console.log(leaderboard);
// [ '#1 Mira (420)', '#2 Linh (310)', '#3 Aki (180)' ]
```

Mẹo ES2023 cho anh em: ở trên Bill dùng `.toSorted(...)` thay vì `.sort(...)`. Khác với `sort` làm thay đổi trực tiếp mảng gốc, `toSorted` trả về một bản sao đã sắp xếp, giúp dữ liệu gốc `players` không bị xáo trộn ngoài ý muốn.

## Điểm khác biệt cốt lõi: `this`

Arrow function không tự tạo `this` riêng cho nó, mà mượn luôn `this` từ phạm vi bao quanh nơi nó được định nghĩa.

Đặc tính này rất lợi khi viết callback bên trong `setTimeout` hoặc các method mảng nằm trong class/object (không còn sợ mất `this` như hồi JS cũ). Nhưng ngược lại, nếu đem arrow function đi làm **method trực tiếp của object**, `this` sẽ không trỏ vào object đó nữa:

```js
const counter = {
  value: 10,
  brokenPrint: () => console.log(this.value),
  print() {
    console.log(this.value);
  },
};

counter.brokenPrint(); // undefined
counter.print();       // 10
```

Vì vậy với method trong object, anh em cứ dùng cú pháp shorthand `print() { ... }` nhé.

## Kinh nghiệm chọn kiểu viết hàm trong dự án

- **Callback ngắn** cho `map`, `filter`, `find`, `addEventListener`: dùng arrow function.
- **Hàm helper 1 dòng** kiểu tính toán, format nhanh: dùng arrow function với return ngầm.
- **Method trong object**: dùng cú pháp rút gọn `methodName() {}`.
- **Hàm chính, logic dài nhiều bước**: dùng `function` (xem trang [Hàm](/docs/javascript/ham)) hoặc arrow function gán vào `const` đều ổn, chỉ cần cả team thống nhất một phong cách. Lưu ý nhỏ là `function` thường được hoisted (gọi được trước dòng khai báo), còn `const fn = () => {}` thì phải khai báo trước khi gọi.

Từ phần sau, anh em sẽ rời khỏi console thuần để bắt đầu tương tác trực tiếp với trang web qua [DOM](/docs/javascript/dom) và [Sự kiện](/docs/javascript/su-kien).
