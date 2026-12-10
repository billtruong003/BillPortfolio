---
title: "Giới thiệu JavaScript"
description: "Tổng quan về JavaScript (ES2023+): JS là gì, chạy trên trình duyệt và Node.js khác nhau ra sao, phân biệt JavaScript với Java và lộ trình học lên TypeScript."
section: "Bắt đầu"
order: 1
tags: ["javascript", "giới thiệu", "trình duyệt", "nodejs", "typescript"]
---

Hello anh em, lại là Bill đây. Chào mừng mọi người đến với bộ tài liệu JavaScript và TypeScript mà mình biên soạn cho các bạn muốn nắm chắc nền tảng web hiện đại, từ vài dòng script tương tác trên trình duyệt cho tới tool chạy bằng Node.js hay mini game web.

JavaScript (viết tắt là JS) vốn sinh ra để làm ngôn ngữ lập trình cho trình duyệt web. Bất cứ khi nào bạn bấm một nút thấy menu mở ra, gõ tìm kiếm thấy danh sách lọc tức thì, hay chơi một mini game ngay trên tab Chrome, đứng sau xử lý mọi thứ gần như chắc chắn là JavaScript.

## JavaScript chạy ở đâu

Nhiều bạn mới học cứ nghĩ phải cài bộ công cụ nặng hàng gigabyte mới viết được dòng code đầu tiên. Thực tế là máy bạn có sẵn môi trường chạy JavaScript ngay lúc này rồi: chính là trình duyệt bạn đang dùng để đọc trang này.

Hiện tại, JS phổ biến nhất ở hai môi trường:

- **Trình duyệt (Browser):** điều khiển trực tiếp giao diện web. JS đổi chữ, ẩn hiện phần tử, lắng nghe thao tác chuột và bàn phím, gọi API lấy dữ liệu hoặc vẽ đồ họa lên Canvas.
- **Node.js:** đưa JS ra khỏi trình duyệt để chạy thẳng trong terminal. Rất tiện khi anh em cần viết backend API, script tự động xử lý file, hoặc các tool nhỏ hỗ trợ quy trình làm việc hằng ngày.

Phần cú pháp lõi ở cả hai nơi hoàn toàn giống nhau: khai báo biến, `if`, vòng lặp, mảng, object hay hàm đều viết một kiểu. Điểm khác chỉ nằm ở bộ API đi kèm xung quanh: trình duyệt có `document` và `window` để thao tác trang web, còn Node.js có `fs`, `path` để đọc ghi ổ cứng.

## Một đoạn JavaScript hiện đại trông ra sao

Dưới đây là một đoạn JS nhỏ dùng cú pháp hiện đại (`const`, `let`, template literal) để tính lại điểm máu sau khi nhận sát thương và in kết quả:

```js
let hp = 100;
const damage = 35;

hp -= damage;
console.log(`Máu còn lại: ${hp}`); // Máu còn lại: 65
```

Anh em có thể mở ngay DevTools của trình duyệt (phím `F12`, chuyển sang tab **Console**), dán đoạn code trên rồi nhấn Enter là thấy kết quả ngay lập tức. Chi tiết các cách chạy code bài bản hơn mình gom sẵn ở trang [Cách chạy JavaScript](/docs/javascript/chay-javascript).

## JavaScript và Java là hai ngôn ngữ khác hẳn

Một hiểu nhầm cực kỳ quen thuộc của người mới là tưởng JavaScript là bản rút gọn của Java. Hồi năm 1995, cái tên "JavaScript" được đặt một phần để mượn sức hút của Java thời bấy giờ, chứ kiến trúc bên trong hai ngôn ngữ này gần như chẳng liên quan gì nhau.

| Tiêu chí | JavaScript | Java |
| --- | --- | --- |
| Môi trường chạy | Trình duyệt, Node.js, Deno, Bun | Máy ảo JVM |
| Kiểu dữ liệu | Kiểu động (không bắt buộc ghi kiểu) | Kiểu tĩnh (`int hp = 100;`) |
| Cách chạy | Chạy trực tiếp qua JS engine (V8...) | Biên dịch sang bytecode trước |
| Ứng dụng phổ biến | Web frontend, backend Node.js, tool, game web | Backend doanh nghiệp, Android |

Khi tìm tài liệu hoặc tra lỗi trên Google, anh em nhớ gõ rõ từ khóa `"JavaScript"` hoặc `"JS"`, đừng gõ `"Java"` nhé. Mình từng thấy không ít bạn chép nhầm dòng `int hp = 100;` từ bài hướng dẫn Java dán vào file `.js`, kết quả là trình duyệt báo ngay `SyntaxError: Unexpected identifier`.

## Học JavaScript trước, rồi mới sang TypeScript

Ở phần cuối của bộ tài liệu này, mình có viết thêm loạt bài về **TypeScript**. Hiểu đơn giản, TypeScript là JavaScript gắn thêm lớp kiểm tra kiểu dữ liệu tĩnh để bắt bug sớm ngay trong lúc gõ code (trước khi chạy thật).

Vì mọi mã TypeScript cuối cùng đều phải biên dịch ngược về JavaScript để trình duyệt hiểu, nên nắm vững JS thuần trước luôn là con đường ngắn và chắc nhất. Nếu tò mò TypeScript trông ra sao, mọi người có thể liếc qua [Giới thiệu TypeScript](/docs/javascript/typescript-gioi-thieu) sau khi xong phần cơ bản.

## Lộ trình đọc bộ tài liệu này

Các ví dụ trong loạt bài sẽ xoay quanh những tình huống thực tế trên web, công cụ dòng lệnh và mini game trình duyệt, để bạn gõ tới đâu thấy ứng dụng tới đó. Thứ tự đọc gợi ý:

1. Dựng môi trường và làm quen: [Cách chạy JavaScript](/docs/javascript/chay-javascript), [Output](/docs/javascript/output), [Cú pháp và comment](/docs/javascript/cu-phap-va-comment).
2. Nền tảng dữ liệu: [Biến](/docs/javascript/bien), [Kiểu dữ liệu](/docs/javascript/kieu-du-lieu), [Toán tử](/docs/javascript/toan-tu), [Chuỗi](/docs/javascript/chuoi), [Số](/docs/javascript/so).
3. Gom nhóm và điều khiển luồng: [Mảng](/docs/javascript/mang), [Object](/docs/javascript/object), [If else](/docs/javascript/if-else), [Vòng lặp](/docs/javascript/vong-lap), [Hàm](/docs/javascript/ham).
4. Tương tác thực tế trên web: [DOM](/docs/javascript/dom), [Sự kiện](/docs/javascript/su-kien), [JSON](/docs/javascript/json), [Async/Await](/docs/javascript/async-await) và bước sang TypeScript.

Xong phần khởi động rồi, anh em sang bài [Cách chạy JavaScript](/docs/javascript/chay-javascript) để bắt đầu gõ những dòng code đầu tiên nhé.
