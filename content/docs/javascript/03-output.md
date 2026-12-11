---
title: "Output trong JavaScript: console.log, textContent và alert"
description: "Phân biệt các cách xuất kết quả trong JavaScript: dùng console.log và console.table khi debug, textContent để hiển thị an toàn lên trang web và lý do cần tránh document.write."
section: "Bắt đầu"
order: 3
tags: ["output", "console.log", "textContent", "innerHTML", "alert"]
---

Khi chạy code, bạn cần biết dữ liệu bên trong đang mang giá trị gì, còn người dùng thì cần thấy thông tin hiện ra trên màn hình. JavaScript có vài cách xuất kết quả khác nhau, và điểm mấu chốt là chọn đúng kênh cho đúng đối tượng xem.

## `console`: bộ công cụ in log dành cho lập trình viên

`console.log` ghi dữ liệu ra tab Console của trình duyệt (hoặc terminal khi chạy Node.js). Người dùng bình thường không mở F12 nên đây là nơi an toàn để bạn soi biến, kiểm tra luồng chạy và debug.

```js
let hp = 100;
console.log(hp); // 100

hp -= 30;
console.log("Máu sau khi trúng đòn:", hp); // Máu sau khi trúng đòn: 70
```

Bạn có thể truyền nhiều đối số ngăn cách bằng dấu phẩy, hoặc in thẳng cả object và mảng để xem cấu trúc bên trong:

```js
const user = { name: "Aki", role: "editor", active: true };
console.log(user);
```

Ngoài `console.log`, bộ `console` còn vài hàm rất được việc khi dự án bắt đầu nhiều log:

```js
console.warn("Dung lượng cache sắp đầy");
console.error("Không kết nối được tới API");

const items = [
  { name: "Bình máu", price: 25 },
  { name: "Khiên gỗ", price: 80 },
];
console.table(items);
```

`console.warn` tô vàng, `console.error` tô đỏ kèm dấu vết dòng gọi (stack trace), còn `console.table` kẻ sẵn thành bảng cực dễ đọc khi bạn cần soi một mảng object.

## `textContent`: hiển thị chữ lên giao diện cho người dùng

Muốn người dùng nhìn thấy điểm số, tên tài khoản hay thông báo trạng thái ngay trên trang web, bạn cần ghi giá trị vào một phần tử HTML. Cách chuẩn và an toàn nhất là gán vào thuộc tính `textContent`:

```html
<p>Tổng điểm: <span id="score">0</span></p>

<script>
  let score = 0;
  score += 15;
  document.querySelector("#score").textContent = String(score);
  // Trang web hiển thị: Tổng điểm: 15
</script>
```

Anh em có thể sẽ gặp một thuộc tính khác khá giống là `innerHTML`. Khác biệt quan trọng là `innerHTML` phân tích chuỗi như mã HTML thật. Nếu chuỗi đó đến từ ô nhập liệu của người dùng (ví dụ tên hiển thị hoặc bình luận), kẻ xấu có thể chèn thẻ `<img src="x" onerror="...">` để chạy mã độc ngay trên trình duyệt người khác (lỗi bảo mật XSS).

Thói quen an toàn của mình là mặc định luôn dùng `textContent` mỗi khi chỉ cần hiện chữ hoặc số. Phần thao tác sâu hơn với các thẻ HTML mình có trình bày kỹ ở bài [DOM trong JavaScript](/docs/javascript/dom).

## `alert`: hộp thoại bật giữa màn hình

`alert` mở một cửa sổ popup buộc người dùng phải bấm OK mới thao tác tiếp được:

```js
alert("Đã lưu cấu hình thành công!");
```

Nghe thì tiện, nhưng trong lúc popup đang mở, toàn bộ luồng JavaScript trên tab đó bị đóng băng. Nếu bạn đang chạy bộ đếm giờ, animation hoặc vòng lặp game, mọi thứ sẽ đứng hình chờ bấm nút. Vì thế `alert` chỉ nên dùng lúc test nhanh một nhánh code, còn sản phẩm thật thì cứ hiện thông báo bằng thẻ HTML (toast, banner hoặc modal) cho mượt.

Lưu ý thêm là `alert` thuộc về trình duyệt (`window.alert`), chạy trong Node.js sẽ báo `ReferenceError: alert is not defined`.

## Tránh xa `document.write`

Một số tài liệu cũ từ nhiều năm trước hay dạy cách in ra màn hình bằng `document.write("Xin chào")`. Anh em đừng dùng cách này trong code mới nhé.

Lý do rất đơn giản: nếu `document.write` vô tình chạy sau khi trang đã tải xong (ví dụ nằm trong sự kiện click của một nút bấm), trình duyệt sẽ **xóa trắng toàn bộ nội dung trang hiện tại** rồi mới ghi chuỗi kia vào. Đáng ngại hơn là nó không báo lỗi đỏ nào trong Console, nên người mới hay loay hoay mãi không hiểu sao bấm nút xong cả giao diện biến mất. Hãy dùng `textContent` thay thế hoàn toàn.

## Tóm tắt nhanh các cách output

| Cách dùng | Đối tượng thấy | Nên dùng khi nào |
| --- | --- | --- |
| `console.log` / `console.table` | Lập trình viên | Debug, theo dõi giá trị biến, soi mảng và object |
| `element.textContent` | Người dùng web | Cập nhật văn bản, điểm số, trạng thái trên UI |
| `alert` | Người dùng web | Chỉ để thử nhanh, tránh dùng trong ứng dụng thật |

**Thử nhanh trong 30 giây:** mở Console ở bất kỳ trang web nào, gõ `console.table([{ lang: "JS", year: 1995 }, { lang: "TS", year: 2012 }])` để xem bảng dữ liệu tự kẻ ra đẹp cỡ nào. Xong rồi thì mình đi tiếp sang [Cú pháp và comment](/docs/javascript/cu-phap-va-comment) để nắm các quy tắc viết code gọn sạch nha.
