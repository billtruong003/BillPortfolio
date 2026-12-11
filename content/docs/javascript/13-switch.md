---
title: "Câu lệnh switch trong JavaScript"
description: "Cách dùng switch trong JavaScript để so sánh một giá trị với nhiều trường hợp, tránh lỗi quên break (fall-through), gộp case và thay thế bằng object lookup gọn hơn."
section: "Điều khiển luồng"
order: 13
tags: ["javascript", "switch", "case", "break", "lookup object"]
---

Nếu anh em thấy mình đang viết một dãy `if / else if` dài ngoằng chỉ để so sánh cùng một biến với hàng loạt giá trị cố định (kiểu như kiểm tra trạng thái đơn hàng, phím bấm hay loại vũ khí), `switch` sẽ giúp code thoáng mắt hơn hẳn.

## Cú pháp cơ bản

```js
const orderStatus = "shipping";

switch (orderStatus) {
  case "pending":
    console.log("Chờ xác nhận");
    break;
  case "shipping":
    console.log("Đang giao hàng");
    break;
  case "delivered":
    console.log("Đã giao thành công");
    break;
  default:
    console.log("Trạng thái không xác định");
}
// Đang giao hàng
```

Cách chạy rất thẳng: JavaScript lấy giá trị trong `switch (...)` rồi đem so lần lượt với từng `case` bằng phép so sánh chặt `===`. Hễ khớp nhánh nào, nó chạy từ nhánh đó trở xuống cho tới khi gặp `break` thì thoát khỏi khối `switch`. Nếu không có nhánh nào khớp, `default` sẽ nhận phần xử lý cuối cùng.

Nhánh `default` tuy không bắt buộc về mặt cú pháp, nhưng trong thực tế anh em nên giữ thói quen luôn viết nó. Lúc API trả về một trạng thái mới mà frontend chưa kịp cập nhật, `default` giúp giao diện vẫn hiển thị tử tế thay vì im lặng không làm gì.

## Bẫy fall-through khi quên `break`

Điểm dễ dính lỗi nhất của `switch` trong JavaScript là hiện tượng **fall-through**: nếu một `case` thiếu `break`, code không dừng lại mà trôi thẳng xuống thực thi luôn các `case` phía dưới, mặc kệ giá trị có khớp hay không.

```js
const tier = "bronze";
let discount = 0;

switch (tier) {
  case "bronze":
    discount = 5;
  case "silver":
    discount = 10;
  case "gold":
    discount = 20;
}

console.log(discount); // 20 (sai hoàn toàn!)
```

Khách hạng đồng mà nhận luôn giảm giá 20% vì code khớp `"bronze"`, gán `5`, rồi trôi xuống gán `10`, rồi đè tiếp thành `20`. Trình duyệt chẳng báo lỗi đỏ nào cả, chỉ có doanh thu trên dashboard tự nhiên hụt đi thôi.

Sửa lại bằng cách chốt `break` ở cuối mỗi nhánh:

```js
switch (tier) {
  case "bronze":
    discount = 5;
    break;
  case "silver":
    discount = 10;
    break;
  case "gold":
    discount = 20;
    break;
  default:
    discount = 0;
}

console.log(discount); // 5
```

Cẩn thận cả nhánh ngay trước `default` nhé. Nếu quên `break` ở `case "gold"`, nó sẽ chạy đè luôn `discount = 0` trong `default`.

## Tận dụng fall-through để gộp nhiều case

Fall-through không hẳn lúc nào cũng xấu. Khi nhiều giá trị cần chạy chung một logic, anh em chỉ việc xếp các dòng `case` liền kề nhau mà không viết lệnh ở giữa. Ví dụ rất quen trong game web hoặc tool chỉnh sửa map có hỗ trợ phím tắt:

```js
const key = "ArrowUp";

switch (key) {
  case "w":
  case "W":
  case "ArrowUp":
    console.log("Di chuyển lên");
    break;
  case "s":
  case "S":
  case "ArrowDown":
    console.log("Di chuyển xuống");
    break;
  default:
    console.log("Phím không hỗ trợ");
}
// Di chuyển lên
```

Anh em sẽ dùng lại mẫu này rất nhiều khi học tới trang [Sự kiện](/docs/javascript/su-kien).

## Dùng `return` trong hàm để khỏi quên `break`

Nếu đặt `switch` bên trong một [hàm](/docs/javascript/ham) chỉ để tính ra một giá trị, dùng `return` trực tiếp ở mỗi nhánh vừa ngắn hơn vừa loại bỏ hoàn toàn nguy cơ quên `break`:

```js
function getWeaponDamage(weapon) {
  switch (weapon) {
    case "sword":
      return 15;
    case "bow":
      return 10;
    case "staff":
      return 20;
    default:
      return 3;
  }
}

console.log(getWeaponDamage("staff")); // 20
console.log(getWeaponDamage("branch")); // 3
```

## `switch` so sánh bằng `===`

Vì `switch` dùng so sánh chặt, chuỗi `"2"` và số `2` sẽ không khớp nhau đâu nha. Lỗi này hay xảy ra khi các bạn lấy giá trị từ thẻ `<input>` hoặc `<select>` trên HTML (vốn luôn trả về chuỗi):

```js
const selectedLevel = "2";

switch (selectedLevel) {
  case 2:
    console.log("Màn Rừng tối");
    break;
  default:
    console.log("Không tìm thấy màn chơi");
}
// Không tìm thấy màn chơi
```

Trước khi đưa vào `switch`, nhớ ép kiểu rõ ràng bằng `Number(selectedLevel)` (xem lại trang [Số](/docs/javascript/so)) hoặc viết `case "2":` cho khớp kiểu.

## Thói quen hiện đại: dùng Object lookup thay cho `switch` dài

Trong các dự án JavaScript hiện đại, khi mục đích chỉ đơn giản là ánh xạ từ một key sang một giá trị (nhãn hiển thị, màu badge trên dashboard, hệ số sát thương...), đa số dev sẽ dùng một object tra cứu kết hợp toán tử `??` thay vì viết `switch` nhiều tầng:

```js
const STATUS_LABELS = {
  pending: "Chờ xác nhận",
  shipping: "Đang giao hàng",
  delivered: "Đã giao thành công",
  cancelled: "Đã hủy",
};

function getStatusLabel(status) {
  return STATUS_LABELS[status] ?? "Trạng thái không xác định";
}

console.log(getStatusLabel("shipping")); // Đang giao hàng
console.log(getStatusLabel("refunded")); // Trạng thái không xác định
```

Cách này gọn, dễ thêm dữ liệu mới mà không phải động vào logic điều khiển. Nếu key có thể trùng tên thuộc tính mặc định của Object (như `"toString"` hay `"constructor"`), hoặc key không phải chuỗi, anh em chuyển sang dùng `new Map([...])` là an toàn tuyệt đối.

## Chọn nhanh công cụ rẽ nhánh

| Tình huống | Nên chọn |
| --- | --- |
| Điều kiện theo khoảng (`score >= 700`) hoặc ghép nhiều biến (`hp < 30 && potions > 0`) | [if else](/docs/javascript/if-else) |
| So một biến với vài giá trị cố định, mỗi nhánh chạy nhiều câu lệnh khác nhau | `switch` |
| Ánh xạ thuần 1-1 từ key sang giá trị (label, màu sắc, cấu hình) | Object lookup hoặc `Map` |

Xong phần rẽ nhánh rồi, bước tiếp theo anh em sang trang [Vòng lặp](/docs/javascript/vong-lap) để xử lý danh sách dữ liệu lặp đi lặp lại nhé.
