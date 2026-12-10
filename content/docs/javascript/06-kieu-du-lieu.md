---
title: "Kiểu dữ liệu trong JavaScript và toán tử typeof"
description: "Tìm hiểu các kiểu dữ liệu cơ bản trong JavaScript: number, string, boolean, null, undefined, cách kiểm tra bằng typeof và giải thích vì sao typeof null trả về object."
section: "Cơ bản"
order: 6
tags: ["kiểu dữ liệu javascript", "typeof", "null", "undefined", "primitive"]
---

Biến trong JavaScript không bị khóa cứng kiểu, nhưng **giá trị** nằm bên trong biến thì luôn thuộc một kiểu dữ liệu rõ ràng. Hiểu đúng kiểu giúp bạn lường trước kết quả phép toán, bởi cộng hai số sẽ ra tổng, còn cộng một số với một chuỗi lại biến thành ghép chữ.

## Bảng tổng quan các kiểu nguyên thủy

Trong JS, năm kiểu cơ bản bạn dùng gần như mỗi ngày là `number`, `string`, `boolean`, `undefined` và `null` (ngoài ra JS hiện đại còn có `bigint` cho số nguyên siêu lớn và `symbol` cho khóa định danh duy nhất):

| Kiểu | Ví dụ giá trị | Mục đích chính |
| --- | --- | --- |
| `number` | `42`, `3.14`, `-10` | Số nguyên lẫn số thập phân |
| `string` | `"Bill"`, `'Xin chào'`, `` `ID: ${id}` `` | Văn bản, tên, nhãn hiển thị |
| `boolean` | `true`, `false` | Cờ đúng/sai cho điều kiện rẽ nhánh |
| `undefined` | `undefined` | Chưa được gán giá trị |
| `null` | `null` | Chủ động đánh dấu là đang trống |

Ngoài nhóm nguyên thủy trên, dữ liệu phức hợp như [mảng](/docs/javascript/mang), [object](/docs/javascript/object) hay hàm đều nằm dưới nhánh `object`.

## `number`: một kiểu duy nhất cho mọi con số

Khác với C# hay Java phải chia nhỏ ra `int`, `float`, `double`, JavaScript gom cả số nguyên và số thực vào chung một kiểu `number`:

```js
const itemCount = 3;
const unitPrice = 19.5;
const discount = -5;

console.log(itemCount * unitPrice + discount); // 53.5
```

Các thao tác làm tròn, ép từ chuỗi sang số hay sinh số ngẫu nhiên mình sẽ đi sâu ở bài [Số trong JavaScript](/docs/javascript/so).

## `string`: dữ liệu văn bản

Chuỗi nằm trong cặp nháy kép `"..."`, nháy đơn `'...'` hoặc dấu backtick `` `...` `` (template literal, rất tiện để chèn biến trực tiếp):

```js
const username = "Aki";
const role = 'Admin';
const banner = `Xin chào ${username} (${role})`;

console.log(banner); // Xin chào Aki (Admin)
```

Một cái bẫy cực hay gặp khi lấy dữ liệu từ thẻ `<input>` trên web: giá trị đọc ra luôn là `string`, dù người dùng gõ số. Nếu đem cộng thẳng với số, toán tử `+` sẽ chuyển sang nối chuỗi:

```js
console.log(10 + 5);   // 15
console.log("10" + 5); // "105"
```

Gặp tình huống này, bạn nhớ ép chuỗi về số trước khi tính toán. Mọi thao tác xử lý chữ có thêm ở bài [Chuỗi trong JavaScript](/docs/javascript/chuoi).

## `boolean`: đúng hoặc sai

`boolean` chỉ có đúng hai giá trị `true` và `false`. Bạn sẽ gặp nó ở các cờ trạng thái (`isLoggedIn`, `isMuted`, `hasDiscount`) và kết quả của mọi phép so sánh:

```js
const isDarkMode = true;
const cartTotal = 320;
const freeShip = cartTotal >= 300;

console.log(isDarkMode, freeShip); // true true
```

Đây là nguyên liệu chính cho câu lệnh rẽ nhánh ở bài [If else](/docs/javascript/if-else).

## Phân biệt `undefined` và `null`

Cả hai đều mang nghĩa "không có giá trị", nhưng ý đồ phía sau khác nhau rõ rệt:

- **`undefined`:** do chính JavaScript tự gắn khi bạn khai báo biến bằng `let` mà chưa gán gì, hoặc khi đọc một thuộc tính không tồn tại trong object.
- **`null`:** do lập trình viên chủ động gán để nói rõ "chỗ này cố tình để trống, chưa có dữ liệu".

```js
let selectedFile;
console.log(selectedFile); // undefined (chưa gán gì)

const profile = { name: "Aki" };
console.log(profile.avatar); // undefined (không có thuộc tính avatar)

let currentUser = null; // người dùng chưa đăng nhập, chủ động để trống
```

Kinh nghiệm thực tế: đừng tự gán `= undefined`. Cần biểu thị trạng thái rỗng thì cứ dùng `null`. Và trước khi đọc thuộc tính bên trong một biến có khả năng đang là `null` hoặc `undefined` (ví dụ `currentUser.name`), hãy kiểm tra trước hoặc dùng optional chaining `currentUser?.name` để tránh dính `TypeError: Cannot read properties of null`.

## Kiểm tra kiểu với `typeof` và ngoại lệ lịch sử

Toán tử `typeof` trả về tên kiểu dữ liệu dưới dạng một chuỗi viết thường:

```js
console.log(typeof 100);       // "number"
console.log(typeof "Aki");     // "string"
console.log(typeof true);      // "boolean"
console.log(typeof undefined); // "undefined"
console.log(typeof null);      // "object"
```

Dòng cuối không hề sai chính tả đâu nhé. `typeof null === "object"` là một bug có từ phiên bản JavaScript đầu tiên năm 1995. Về sau người ta giữ nguyên hành vi đó vì sửa lại sẽ làm sập vô số trang web cũ đang dựa vào nó. Do đó, muốn kiểm tra một giá trị có phải `null` hay không, hãy so sánh trực tiếp bằng `===`:

```js
const selectedItem = null;
console.log(selectedItem === null); // true
```

`typeof` rất hữu ích khi bạn nhận dữ liệu từ nguồn bên ngoài (form, localStorage, API) và muốn kiểm tra nhanh trước khi xử lý.

## Kiểu động và lý do TypeScript ra đời

Trong JS, một biến `let` hoàn toàn có thể đổi kiểu giữa chừng:

```js
let status = 200;
status = "OK";
console.log(typeof status); // "string"
```

Ngôn ngữ cho phép, nhưng anh em **không nên** viết kiểu đó trong dự án thật. Một biến lúc thì là số, lúc lại biến thành chuỗi sẽ khiến hàm phía sau rất dễ gãy. Khi dự án phình to, chính nhu cầu khóa chặt kiểu dữ liệu cho biến và hàm là lý do nhiều team chuyển sang [Kiểu trong TypeScript](/docs/javascript/typescript-kieu).

## Tự đoán kết quả

Thử nhẩm kết quả của 5 dòng dưới đây trước khi mở đáp án nhé:

```js
console.log(typeof 3.14);
console.log(typeof "3.14");
console.log("7" + 3);
console.log(typeof null);
let note;
console.log(note);
```

<details>
<summary>Xem đáp án</summary>

```js
console.log(typeof 3.14);   // "number"
console.log(typeof "3.14"); // "string"
console.log("7" + 3);       // "73"
console.log(typeof null);   // "object"
let note;
console.log(note);          // undefined
```

</details>
