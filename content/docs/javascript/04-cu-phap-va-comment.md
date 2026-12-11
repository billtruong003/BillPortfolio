---
title: "Cú pháp và comment trong JavaScript"
description: "Nắm chắc cú pháp cốt lõi của JavaScript: câu lệnh, khối code, cơ chế tự chèn dấu chấm phẩy (ASI), cách viết comment hữu ích và quy tắc phân biệt hoa thường."
section: "Bắt đầu"
order: 4
tags: ["cú pháp javascript", "comment", "dấu chấm phẩy", "camelCase"]
---

JavaScript có cú pháp khá dễ tính so với nhiều ngôn ngữ biên dịch chặt như C# hay Java. Mới học thì thấy thoải mái, nhưng chính sự dễ tính đó đôi khi lại đẻ ra những lỗi rất khó đoán nếu mình chưa nắm luật chơi của nó. Bài này mình sẽ điểm qua bốn nền tảng cú pháp bạn sẽ đụng mỗi ngày: câu lệnh, dấu chấm phẩy, comment và chữ hoa chữ thường.

## Câu lệnh và khối code

Mỗi dòng việc bạn giao cho máy làm gọi là một **câu lệnh (statement)**. Trừ khi có cấu trúc rẽ nhánh hay vòng lặp, JavaScript chạy tuần tự từng câu lệnh từ trên xuống dưới:

```js
let hp = 100;
hp -= 20;
console.log(hp); // 80
```

Khi cần gom nhiều câu lệnh đi chung với nhau (bên trong `if`, vòng lặp hay hàm), ta bọc chúng trong cặp ngoặc nhọn `{ }`, gọi là một **khối lệnh (block)**:

```js
if (hp < 50) {
  console.log("Máu xuống thấp rồi");
  console.log("Cần hồi máu ngay");
}
```

Khác với Python, JavaScript không dùng khoảng trắng thụt đầu dòng để xác định khối code. Tuy nhiên, anh em vẫn nên thụt lề đều 2 dấu cách (hoặc dùng formatter như Prettier) để nhìn phát biết ngay dòng nào thuộc khối nào.

## Có nên viết dấu chấm phẩy `;` không?

JavaScript có một cơ chế tên là **ASI (Automatic Semicolon Insertion)**, tự đoán chỗ kết thúc câu lệnh để chèn ngầm dấu `;` nếu bạn bỏ trống. Thế nên nhiều dự án không ghi chấm phẩy cuối dòng mà code vẫn chạy ngon lành.

Vấn đề là ASI không đoán đúng 100% mọi trường hợp. Ví dụ kinh điển nhất nằm ở từ khóa `return`:

```js
function getDiscount() {
  return
    50;
}

console.log(getDiscount()); // undefined
```

Nhìn qua tưởng hàm trả về `50`, nhưng vì ngay sau `return` là xuống dòng, JS tự chèn luôn dấu `;` thành `return;`. Kết quả là hàm trả về `undefined`, còn dòng `50;` bên dưới chẳng bao giờ được chạy tới.

Để đầu óc đỡ phải nhớ hàng loạt ngoại lệ của ASI, toàn bộ loạt bài này sẽ **luôn ghi dấu `;` cuối mỗi câu lệnh**, và luôn đặt giá trị trả về trên cùng dòng với `return`:

```js
function getDiscount() {
  return 50;
}

console.log(getDiscount()); // 50
```

## Viết comment sao cho có ích

Comment là phần ghi chú dành cho người đọc, bộ máy JavaScript sẽ bỏ qua hoàn toàn khi chạy. JS hỗ trợ hai dạng:

```js
// Comment một dòng: có hiệu lực từ dấu // tới hết dòng
let retryCount = 0; // có thể đặt ngay cuối dòng lệnh

/*
  Comment nhiều dòng.
  Tiện khi cần chú thích dài hoặc tạm vô hiệu hóa một đoạn code lúc debug.
*/
```

Chú ý là bạn **không thể lồng comment nhiều dòng vào nhau**. Nếu viết kiểu `/* ngoài /* trong */ phần thừa */`, dấu `*/` đầu tiên đã đóng comment lại rồi, khiến phần phía sau bị máy hiểu nhầm là code và báo ngay `SyntaxError`.

Một kinh nghiệm nhỏ khi đi làm: comment xịn giải thích **tại sao** lại làm vậy, đừng chỉ dịch lại dòng code sang tiếng Việt. So sánh hai cách viết sau:

```js
// Hơi thừa, đọc code là tự hiểu rồi
price = price * 0.9; // nhân giá với 0.9

// Hữu ích hơn nhiều: ghi lại quy tắc nghiệp vụ
price = price * 0.9; // giảm 10% cho đơn đầu tiên của tài khoản mới
```

## Phân biệt chữ hoa và chữ thường

JavaScript phân biệt hoa thường cực kỳ nghiêm ngặt (`case-sensitive`). `score`, `Score` và `SCORE` trong mắt JS là ba cái tên hoàn toàn khác nhau:

```js
const score = 10;
console.log(Score); // ReferenceError: Score is not defined
```

Chuyện này áp dụng luôn cho các tên dựng sẵn của trình duyệt và ngôn ngữ. `console.log` đúng, `Console.log` lỗi; `document.querySelector` đúng, `document.queryselector` sẽ quăng `TypeError: document.queryselector is not a function`.

Cộng đồng JS thống nhất ba quy ước đặt tên rất dễ nhớ:

- **Biến và hàm:** `camelCase` (`userEmail`, `calculateTotal`, `isLoggedIn`).
- **Class:** `PascalCase` (`CartItem`, `AudioPlayer`).
- **Hằng số cấu hình cố định:** `UPPER_SNAKE_CASE` (`MAX_RETRY`, `API_TIMEOUT_MS`).

## Soi lỗi nhanh

Đoạn code ngắn dưới đây có 3 điểm chưa ổn (gồm lỗi chạy và lỗi thiếu nhất quán). Anh em thử tự tìm trước khi mở đáp án nhé:

```js
let userScore = 100
userscore = userScore - 30;
Console.log(userScore);
```

<details>
<summary>Xem phân tích và cách sửa</summary>

1. Dòng 1 thiếu dấu `;` cuối lệnh (không gây lỗi chạy nhưng nên ghi cho đồng bộ).
2. Dòng 2 viết `userscore` (chữ `s` thường) khác với `userScore`, khiến JS không cập nhật biến cũ (và báo lỗi `ReferenceError` nếu chạy trong strict mode / ES module).
3. Dòng 3 viết hoa chữ `C` trong `Console.log`.

Bản đã sửa sạch sẽ:

```js
let userScore = 100;
userScore -= 30;
console.log(userScore); // 70
```

</details>

Nắm được khung cú pháp rồi, giờ mình bước vào phần cốt lõi đầu tiên là [Biến trong JavaScript](/docs/javascript/bien) nhé.
