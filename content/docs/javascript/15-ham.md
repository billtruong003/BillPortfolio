---
title: "Hàm trong JavaScript"
description: "Hàm (function) trong JavaScript: khai báo, tham số, return và early return, giá trị mặc định, destructuring tham số object, rest parameters và phạm vi biến."
section: "Hàm"
order: 15
tags: ["javascript", "hàm", "function", "return", "tham số", "scope"]
---

Có một cảnh tượng rất quen khi mới làm web hoặc game tool: công thức tính giá sau giảm giá (hoặc công thức tính sát thương) bị copy đi dán lại ở bốn chỗ khác nhau. Tới ngày cần sửa luật tính, anh em sửa được ba chỗ, quên mất chỗ thứ tư, thế là bug sinh ra. Hàm (`function`) giải quyết đúng vấn đề đó: đóng gói một đoạn logic vào một cái tên, cần thì gọi lại, sửa một nơi là ăn khắp dự án.

## Khai báo và gọi hàm

```js
function showMaintenanceNotice() {
  console.log("Hệ thống đang bảo trì");
  console.log("Vui lòng thử lại sau 5 phút");
}

showMaintenanceNotice();
// Hệ thống đang bảo trì
// Vui lòng thử lại sau 5 phút
```

Đoạn khai báo chỉ định nghĩa sẵn công việc, chưa chạy ngay. Muốn hàm thực thi, anh em phải gọi nó kèm cặp ngoặc tròn `showMaintenanceNotice()`.

Nếu lỡ gõ thiếu ngoặc (`showMaintenanceNotice;`), JavaScript sẽ không báo lỗi nhưng cũng chẳng chạy gì cả, vì lúc đó bạn mới chỉ nhắc tới tham chiếu của hàm thôi.

## Tham số và giá trị mặc định

Tham số là đầu vào giúp cùng một hàm xử lý được nhiều dữ liệu khác nhau:

```js
function formatPrice(amount, currency = "VND") {
  return `${amount.toLocaleString("vi-VN")} ${currency}`;
}

console.log(formatPrice(250000));        // 250.000 VND
console.log(formatPrice(19.99, "USD"));  // 19,99 USD
```

Trong JavaScript, nếu người gọi truyền thiếu tham số, tham số bị thiếu sẽ nhận `undefined` chứ không văng lỗi. Gán sẵn giá trị mặc định như `currency = "VND"` giúp hàm vừa gọn vừa an toàn hơn.

Lưu ý nhỏ: giá trị mặc định chỉ kích hoạt khi đối số là `undefined`. Nếu ai đó truyền `0`, `""` hay `null`, hàm vẫn giữ nguyên giá trị đó. Các tham số có giá trị mặc định nên xếp ở cuối danh sách để khi gọi đỡ phải truyền `undefined` chen giữa.

## `return` và thói quen early return

Người mới rất dễ nhầm giữa `console.log` và `return`. `console.log` chỉ in chữ ra màn hình cho người lập trình xem, còn `return` mới thật sự trả kết quả về cho nơi đã gọi hàm. Một hàm không có `return` luôn trả về `undefined`.

```js
function calcDamage(attack, defense) {
  return Math.max(0, attack - defense);
}

const hit = calcDamage(25, 8);
console.log(hit); // 17
```

Một thói quen cực tốt mà Bill luôn áp dụng là **early return** (thoát sớm khi gặp điều kiện lỗi hoặc trường hợp biên). Thay vì lồng nhiều tầng `if / else` thụt vào sâu tít, anh em kiểm tra trường hợp cần dừng trước rồi `return` ngay:

```js
function applyCoupon(subtotal, couponCode) {
  if (subtotal <= 0) return 0;
  if (couponCode !== "SALE20") return subtotal;

  return Math.round(subtotal * 0.8);
}

console.log(applyCoupon(100000, "SALE20")); // 80000
console.log(applyCoupon(100000, "NONE"));   // 100000
```

Đọc từ trên xuống thẳng tuột, không cần theo dõi nhiều cặp ngoặc nhọn lồng nhau.

## Mẹo hiện đại: truyền object destructuring và rest parameters

Khi một hàm bắt đầu nhận tới 4, 5 tham số, gọi kiểu `createEnemy("Goblin", 50, 12, true, 1.5)` rất khó nhớ thứ tự từng con số là gì. Trong JS hiện đại, anh em gom chúng thành một object rồi destructure ngay ở dòng khai báo tham số:

```js
function createEnemy({ name, hp = 30, attack = 5, isBoss = false }) {
  return { name, hp, attack, isBoss };
}

const boss = createEnemy({ name: "Dragon", hp: 500, isBoss: true });
console.log(boss);
// { name: 'Dragon', hp: 500, attack: 5, isBoss: true }
```

Nhìn chỗ gọi là hiểu ngay từng giá trị đại diện cho cái gì, đổi thứ tự trường cũng chẳng sao.

Còn khi muốn hàm nhận bao nhiêu đối số tùy ý (như tính tổng điểm nhiều lượt), dùng rest parameters `...`:

```js
function sumScores(...scores) {
  let total = 0;
  for (const s of scores) total += s;
  return total;
}

console.log(sumScores(10, 25, 40)); // 75
```

`...scores` gom toàn bộ đối số còn lại thành một mảng thật sự để anh em dùng luôn `for...of`, `map`, `reduce`.

## Phạm vi biến (scope)

Biến khai báo bên trong hàm chỉ sống trong hàm đó. Ra ngoài hàm mà gọi tới sẽ dính `ReferenceError`:

```js
function rollLootGold() {
  const gold = Math.floor(Math.random() * 20) + 1;
  return gold;
}

const reward = rollLootGold();
console.log(reward); // số từ 1 tới 20
// console.log(gold); // ReferenceError: gold is not defined
```

Giữ biến cục bộ bên trong hàm giúp các phần code không vô tình giẫm chân sửa nhầm dữ liệu của nhau. Cần lấy gì ra ngoài thì đưa qua `return`.

## Đặt tên hàm sao cho dễ đọc

Tên hàm nên bắt đầu bằng một động từ rõ ràng nói đúng việc nó làm: `calcDamage`, `formatPrice`, `renderTable`, `saveDraft`. Riêng các hàm trả về boolean (`true` / `false`), cộng đồng JS thường đặt tiền tố `is`, `has`, `can` như `isExpired`, `hasPermission`, `canAttack` để lúc viết `if (canAttack(player))` đọc tự nhiên như tiếng Anh.

Ngoài cú pháp `function` truyền thống, JavaScript còn có cách viết gọn hơn rất phổ biến khi truyền callback. Anh em xem tiếp ở trang [Arrow function](/docs/javascript/arrow-function) nha.
