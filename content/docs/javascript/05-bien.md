---
title: "Biến trong JavaScript: const, let và lý do bỏ var"
description: "Cách khai báo biến trong JavaScript hiện đại với const và let, giải thích cơ chế tham chiếu của const, lý do không nên dùng var và cách xử lý ReferenceError."
section: "Cơ bản"
order: 5
tags: ["biến javascript", "const", "let", "var", "scope"]
---

Mở bất kỳ file JavaScript nào lên, thứ xuất hiện dày đặc nhất luôn là biến: tên người dùng, tổng tiền giỏ hàng, trạng thái đang mở menu hay điểm số hiện tại. Hiểu ngắn gọn, biến là một cái tên bạn đặt để giữ lấy một giá trị, giúp code đọc ra và thay đổi khi cần.

Trong JavaScript hiện đại (từ ES6 trở đi), chúng ta chỉ cần dùng hai từ khóa: **`const`** và **`let`**.

## Mặc định hãy dùng `const`

`const` dùng cho biến **không gán lại** giá trị mới sau khi khởi tạo. Nếu bạn lỡ gán đè lên nó, JS sẽ chặn ngay lúc chạy bằng `TypeError`:

```js
const MAX_UPLOAD_MB = 10;
const appName = "TaskBoard";

// MAX_UPLOAD_MB = 20; // TypeError: Assignment to constant variable.
```

Một thói quen cực kỳ tốt trong JS hiện đại: **luôn gõ `const` trước**, chỉ khi nào thực sự cần gán lại giá trị cho biến đó thì mới đổi sang `let`. Sau này đọc lại file dài vài trăm dòng, nhìn thấy `const` là đầu óc nhẹ gánh ngay vì biết chắc cái tên đó không bị ai gán sang thứ khác giữa chừng.

Có một điểm nhiều bạn hay hiểu nhầm: `const` chỉ khóa việc **gán lại biến**, chứ không đóng băng dữ liệu bên trong [mảng](/docs/javascript/mang) hay [object](/docs/javascript/object). Bạn vẫn thêm phần tử vào mảng hoặc sửa thuộc tính object bình thường:

```js
const tags = ["js", "web"];
tags.push("frontend");
console.log(tags); // [ 'js', 'web', 'frontend' ]

// Gán cả mảng mới vào biến tags thì mới bị lỗi:
// tags = []; // TypeError: Assignment to constant variable.
```

## Khi nào dùng `let`

Khi giá trị của biến cần thay đổi theo thời gian (như bộ đếm, số máu còn lại, trạng thái đang tải), hãy dùng `let`:

```js
let hp = 100;
let isLoading = true;

hp = 80;
hp += 15;
isLoading = false;

console.log(hp, isLoading); // 95 false
```

Khác với C# hay Java, JS là ngôn ngữ kiểu động nên bạn không cần ghi tên kiểu phía trước `let` hay `const`. Khi cập nhật lại giá trị, chỉ gọi tên biến chứ không viết lại từ khóa `let`. Nếu lỡ gõ `let hp = 80;` lần thứ hai trong cùng khối `{ }`, JS sẽ báo `SyntaxError: Identifier 'hp' has already been declared`.

## Vì sao code mới không dùng `var` nữa

Đọc bài cũ trên mạng hoặc code legacy, anh em vẫn sẽ bắt gặp `var`. Nó vẫn chạy để giữ tương thích cho web cũ, nhưng có hai cái bẫy khiến `let` và `const` ra đời để thay thế:

**Thứ nhất, `var` bỏ qua phạm vi khối `{ }` (block scope).** Biến tạo bằng `var` bên trong `if` hay vòng `for` vẫn rò rỉ ra ngoài khối đó:

```js
if (true) {
  var leaked = 50;
}
console.log(leaked); // 50 (vẫn đọc được ngoài if!)

if (true) {
  let scoped = 50;
}
// console.log(scoped); // ReferenceError: scoped is not defined
```

Với `let` và `const`, biến sinh ra trong cặp `{ }` nào thì chỉ sống gọn trong cặp ngoặc đó. Code đỡ bị tình trạng biến chỗ này âm thầm đè lên chỗ kia.

**Thứ hai, `var` cho phép khai báo trùng tên mà không hề cảnh báo:**

```js
var score = 10;
var score = 0; // không báo lỗi, giá trị 10 biến mất lúc nào không hay
```

Chốt gọn: khi học code cũ thấy `var` thì biết nó là cách khai báo đời trước, còn code bạn tự viết cứ nhất quán dùng `const` và `let`.

## Làm quen với lỗi `ReferenceError`

Lỗi phổ biến nhất khi mới làm việc với biến là `ReferenceError`, thường xoay quanh ba nguyên nhân:

1. **Gõ sai tên hoặc sai hoa thường:** khai báo `totalPrice` nhưng bên dưới lại gọi `totalprice`.
2. **Gọi biến ngoài phạm vi sống:** tạo bằng `let`/`const` trong `if` rồi ra ngoài đem in.
3. **Đọc biến trước dòng khai báo:**

```js
console.log(level); // ReferenceError: Cannot access 'level' before initialization
let level = 1;
```

Mỗi khi gặp dòng chữ đỏ `ReferenceError`, cứ đọc đúng tên biến trong thông báo lỗi rồi dò ngược lên phía trên là ra ngay.

## Quy tắc đặt tên biến

- Chỉ bắt đầu bằng chữ cái, `_` hoặc `$`, tuyệt đối không bắt đầu bằng chữ số (`item1` hợp lệ, `1item` bị lỗi).
- Không chứa khoảng trắng và không trùng từ khóa của JS (`let`, `const`, `return`, `class`, `if`...).
- Đặt tên có nghĩa theo kiểu `camelCase`: `cartTotal`, `unreadCount`, `isDarkMode` luôn dễ bảo trì hơn `a`, `b`, `x1`.

Nắm được cách giữ dữ liệu bằng biến rồi, mời anh em qua trang [Kiểu dữ liệu trong JavaScript](/docs/javascript/kieu-du-lieu) để xem bên trong biến có thể chứa những loại giá trị nào nha.
