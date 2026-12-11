---
title: "Vòng lặp trong JavaScript"
description: "Cách dùng vòng lặp for, for...of, while, do...while trong JavaScript, điều khiển với break và continue, lặp object bằng Object.entries và tránh vòng lặp vô hạn."
section: "Điều khiển luồng"
order: 14
tags: ["javascript", "vòng lặp", "for", "for...of", "while", "break", "continue"]
---

Lập trình mà phải copy-paste cùng một đoạn code 10 lần để render 10 dòng dữ liệu hay sinh 10 con quái thì rõ ràng có gì đó sai sai rồi. Vòng lặp sinh ra để gom phần việc lặp lại đó vào một khối duy nhất. Trong JavaScript hàng ngày, anh em sẽ xoay quanh ba công cụ chính: `for`, `for...of` và `while`.

## `for`: khi biết rõ số lần lặp hoặc cần chỉ số

```js
for (let i = 0; i < 3; i++) {
  console.log(`Tạo wave quái số ${i + 1}`);
}
// Tạo wave quái số 1
// Tạo wave quái số 2
// Tạo wave quái số 3
```

Phần trong ngoặc của `for` chia làm 3 vế, ngăn bằng dấu `;`:

1. `let i = 0`: khởi tạo biến đếm, chạy đúng một lần lúc vào vòng.
2. `i < 3`: điều kiện tiếp tục, kiểm tra trước mỗi lượt. Sai là dừng ngay.
3. `i++`: cập nhật sau khi thân vòng chạy xong.

Biến đếm thường bắt đầu từ `0` để khớp với chỉ số của [mảng](/docs/javascript/mang).

Một lỗi rất hay gặp khi lặp qua mảng bằng `for` là viết nhầm `i <= items.length` thay vì `i < items.length`. Vì mảng dài 3 phần tử chỉ có chỉ số `0, 1, 2`, lượt cuối cùng đọc `items[3]` sẽ lòi ra một giá trị `undefined` rất khó chịu mà JavaScript chẳng hề báo lỗi.

```js
const tabs = ["Tổng quan", "Đơn hàng", "Cài đặt"];

for (let i = 0; i < tabs.length; i++) {
  console.log(`${i + 1}. ${tabs[i]}`);
}
// 1. Tổng quan
// 2. Đơn hàng
// 3. Cài đặt
```

## `for...of`: gọn và an toàn nhất khi duyệt mảng

Phần lớn thời gian khi duyệt danh sách sản phẩm, đơn hàng hay quái vật, anh em chỉ quan tâm tới từng phần tử chứ không cần đụng vào biến `i`. Lúc đó `for...of` sạch hơn nhiều và triệt tiêu luôn lỗi nhầm `<` với `<=`:

```js
const orderTotals = [150_000, 320_000, 85_000];
let revenue = 0;

for (const amount of orderTotals) {
  revenue += amount;
}

console.log(revenue); // 555000
```

Mỗi lượt lặp tạo ra một ràng buộc biến mới cho `amount`, nên các bạn cứ dùng `const` thoải mái nhé.

Nếu dùng `for...of` mà thỉnh thoảng vẫn cần số thứ tự (index), anh em không nhất thiết phải quay về `for (let i = 0; ...)` đâu, chỉ cần kết hợp với `.entries()` là có cả cặp `[index, item]`:

```js
const enemies = [
  { name: "Slime", hp: 15 },
  { name: "Goblin", hp: 30 },
];

for (const [index, enemy] of enemies.entries()) {
  console.log(`#${index + 1} ${enemy.name}: ${enemy.hp} HP`);
}
// #1 Slime: 15 HP
// #2 Goblin: 30 HP
```

### Đừng nhầm `for...of` với `for...in`

`for...in` duyệt qua **tên thuộc tính (key)** của object. Đem nó đi duyệt mảng thì nhận về chuỗi `"0"`, `"1"`, `"2"` (chứ không phải số và cũng không phải giá trị), thậm chí có thể dính thêm thuộc tính kế thừa nếu mảng bị chỉnh prototype.

Quy tắc đơn giản Bill luôn giữ trong mọi dự án:

- Duyệt mảng, chuỗi, `Set`, `Map`: dùng `for...of`.
- Duyệt từng cặp key và value của [object](/docs/javascript/object): dùng `for...of` kết hợp `Object.entries()`:

```js
const stats = { str: 8, agi: 5, vit: 10 };

for (const [statName, value] of Object.entries(stats)) {
  console.log(`${statName}: ${value}`);
}
// str: 8
// agi: 5
// vit: 10
```

## `while` và `do...while`: lặp tới khi điều kiện thay đổi

Khi chưa biết trước sẽ phải lặp bao nhiêu lượt (chẳng hạn đánh tới khi boss gục, hoặc thử random vị trí spawn không trùng chướng ngại vật), dùng `while`:

```js
let bossHp = 50;
let turns = 0;

while (bossHp > 0) {
  bossHp -= 12;
  turns++;
}

console.log(`Hạ boss sau ${turns} lượt`); // Hạ boss sau 5 lượt
```

Nếu anh em muốn thân vòng chắc chắn chạy ít nhất 1 lần rồi mới kiểm tra điều kiện, dùng `do...while`:

```js
let roll = 0;
let tries = 0;

do {
  roll = Math.floor(Math.random() * 6) + 1;
  tries++;
} while (roll !== 6);

console.log(`Tung ra 6 sau ${tries} lần`);
```

> **Cẩn thận chỗ này:** nếu bên trong `while` không có lệnh nào đẩy điều kiện về `false` (ví dụ quên trừ `bossHp`), vòng lặp sẽ chạy vô hạn và làm treo cứng luôn tab trình duyệt. Với các logic tìm kiếm hoặc random có nguy cơ kẹt, kinh nghiệm thực chiến là luôn kẹp thêm một biến giới hạn kiểu `attempts < 100` để thoát an toàn.

## Điều khiển giữa vòng bằng `break` và `continue`

- `continue`: bỏ qua phần code còn lại của lượt hiện tại, nhảy thẳng sang lượt kế tiếp.
- `break`: thoát hẳn khỏi vòng lặp ngay lập tức.

```js
const rawEvents = ["click", "noise", "purchase", "scroll"];

for (const eventName of rawEvents) {
  if (eventName === "noise") continue;
  if (eventName === "purchase") {
    console.log("Đã thấy giao dịch, dừng quét log");
    break;
  }
  console.log(`Xử lý: ${eventName}`);
}
// Xử lý: click
// Đã thấy giao dịch, dừng quét log
```

## Khi nào dùng vòng lặp, khi nào dùng method mảng?

- Cần đếm số lần cố định hoặc chạy lùi (`i--`): `for`.
- Duyệt từng phần tử, có thể `break` sớm hoặc chạy `await` tuần tự: `for...of`.
- Chưa biết trước số lượt lặp: `while`.
- Muốn biến đổi hoặc lọc mảng sang một mảng mới mà giữ nguyên mảng gốc: ưu tiên `map`, `filter`, `find` ở trang [Mảng](/docs/javascript/mang) cho code dễ đọc hơn.

## Thử tay nhanh

Cho mảng sát thương từng đòn `[8, 15, 4, 20, 11]` đánh vào một boss có `40` máu. Dùng `for...of` trừ dần máu boss; ngay khi máu về `0` hoặc thấp hơn thì in `"Boss gục"` và dừng vòng lặp, sau đó in tổng số đòn đã tung ra.

<details>
<summary>Xem đáp án gợi ý</summary>

```js
const hits = [8, 15, 4, 20, 11];
let bossHp = 40;
let count = 0;

for (const damage of hits) {
  bossHp -= damage;
  count++;
  if (bossHp <= 0) {
    console.log("Boss gục");
    break;
  }
}

console.log(`Tổng số đòn: ${count}`);
// Boss gục
// Tổng số đòn: 4
```

</details>
