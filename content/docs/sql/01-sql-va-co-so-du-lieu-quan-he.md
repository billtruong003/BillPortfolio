---
title: "SQL và cơ sở dữ liệu quan hệ là gì?"
description: "Nhập môn SQL và cơ sở dữ liệu quan hệ: hiểu rõ bảng, dòng, cột, so sánh SQLite, PostgreSQL và MySQL, và khi nào nên chọn SQL thay cho file JSON hoặc NoSQL."
section: "Nền tảng"
order: 1
tags: ["sql", "cơ sở dữ liệu", "postgresql", "sqlite", "nhập môn"]
---

Hello anh em, lại là Bill đây. Nếu anh em từng làm game indie hoặc backend nhỏ, chắc hẳn không ít lần mình bắt đầu bằng cách lưu danh sách người chơi, bảng xếp hạng hay cấu hình vật phẩm vào một file `.json`. Lúc mới có vài chục người dùng thì cách đó chạy êm ru, mở file ra đọc còn thấy thích mắt nữa.

Nhưng chỉ cần dữ liệu phình lên vài chục nghìn dòng, hoặc hai người chơi cùng lúc mua đồ trong shop và ghi đè lên cùng một file, mọi thứ bắt đầu vỡ trận: file bị hỏng cấu trúc, đọc cả cục JSON lên RAM cho một câu tìm kiếm nhỏ xíu thì quá tốn tài nguyên, mà lọc top 10 người có điểm cao nhất tuần này cũng phải tự viết vòng lặp. Đó chính là lúc **cơ sở dữ liệu quan hệ (RDBMS)** và ngôn ngữ **SQL** bước lên sân khấu.

## Bảng, dòng và cột: hình dung nhanh như một trang tính chặt chẽ

Cơ sở dữ liệu quan hệ tổ chức dữ liệu thành các **bảng (table)**. Nếu anh em đã quen với Excel hay Google Sheets, cấu trúc này gần như y hệt:

- **Bảng (Table):** đại diện cho một loại đối tượng, ví dụ `players` (người chơi), `items` (vật phẩm) hay `match_scores` (điểm trận đấu).
- **Cột (Column):** mô tả một thuộc tính cố định của đối tượng và luôn đi kèm kiểu dữ liệu rõ ràng, như `username` là chuỗi, `level` là số nguyên.
- **Dòng (Row / Record):** là một bản ghi cụ thể, ví dụ hồ sơ của một người chơi.

Minh họa bảng `players` cực gọn:

| id | username | level | region |
|---|---|---|---|
| 1 | bill_dev | 42 | VN |
| 2 | mira_mage | 55 | SG |
| 3 | aki_tank | 38 | VN |

Điểm ăn tiền của mô hình "quan hệ" nằm ở chỗ: thay vì nhồi toàn bộ túi đồ, lịch sử trận đấu và thông tin tài khoản vào một bảng phình to lặp đi lặp lại, ta tách thành nhiều bảng gọn gàng rồi nối chúng với nhau bằng mã định danh (`id`). Nhờ vậy dữ liệu sạch, không bị mâu thuẫn khi cập nhật.

## SQL làm việc theo kiểu "nói điều mình muốn"

**SQL (Structured Query Language)** là ngôn ngữ chuẩn để trò chuyện với cơ sở dữ liệu quan hệ. Khác với C# hay Python vốn yêu cầu anh em viết từng vòng lặp `for` để tự tìm kiếm, SQL mang tính **khai báo (declarative)**: bạn chỉ cần mô tả kết quả mong muốn, còn chuyện quét dữ liệu thế nào cho nhanh thì hệ quản trị cơ sở dữ liệu tự lo.

Thử xem một câu truy vấn lấy 5 người chơi cấp cao nhất ở khu vực Việt Nam:

```sql
SELECT username, level
FROM players
WHERE region = 'VN'
ORDER BY level DESC
LIMIT 5;
```

Đọc từ trên xuống gần như một câu tiếng Anh bình thường: chọn `username` và `level`, từ bảng `players`, với điều kiện `region = 'VN'`, sắp xếp giảm dần theo `level`, lấy tối đa 5 dòng. Sau hậu trường, PostgreSQL hay SQLite sẽ tự chọn chiến lược tối ưu (chẳng hạn dùng Index) để trả kết quả trong vài mili giây.

## SQLite, PostgreSQL và MySQL: chọn cái nào cho dự án của bạn?

Cú pháp SQL cốt lõi giữa các hệ quản trị giống nhau tới hơn 80%, nhưng mỗi "ông lớn" lại tỏa sáng ở một bối cảnh khác nhau:

| Hệ quản trị | Đặc điểm nổi bật | Hợp với bài toán nào |
|---|---|---|
| **SQLite** | Toàn bộ database chỉ là **một file `.db` duy nhất**, không cần cài server riêng, chạy nhúng thẳng vào ứng dụng | Save game offline trong Unity/Godot, ứng dụng desktop/mobile, prototype nhanh, tool nội bộ |
| **PostgreSQL** | Chuẩn SQL rất chặt, mạnh về kiểu dữ liệu (`JSONB`, `ARRAY`, `TIMESTAMPTZ`), hỗ trợ CTE, Window Functions và xử lý đồng thời cực tốt | Backend web/game online, hệ thống bảng xếp hạng, thương mại điện tử, phân tích dữ liệu |
| **MySQL / MariaDB** | Phổ biến lâu đời, tài liệu cực nhiều, cài đặt đơn giản trên các hosting giá rẻ | Web CMS (WordPress), ứng dụng CRUD phổ thông, dự án kế thừa hệ thống sẵn có |

Trong suốt bộ tài liệu này, mình sẽ lấy **PostgreSQL** làm chuẩn chính (vì nó đang là lựa chọn mặc định của đa số backend hiện đại), đồng thời ghi chú ngay ở những chỗ **SQLite** có cú pháp hơi khác để anh em làm game offline hay công cụ cục bộ áp dụng được luôn.

## Khi nào nên dùng SQL, khi nào file JSON hay NoSQL lại hợp hơn?

Không có công cụ nào là "chân ái" cho mọi trường hợp. Kinh nghiệm chọn công cụ của mình khá đơn giản:

- **Dùng file JSON thuần** khi dữ liệu nhỏ (vài trăm dòng đổ lại), chủ yếu đọc một lần lúc mở game/app rồi giữ trong RAM, ít hoặc không có nhiều tiến trình cùng ghi đè. Ví dụ: file cài đặt âm lượng, danh sách hội thoại NPC tĩnh, dữ liệu cấu hình màn chơi.
- **Dùng SQL (PostgreSQL / SQLite)** khi dữ liệu có cấu trúc rõ ràng, cần tìm kiếm/lọc/tổng hợp nhiều chiều, hoặc liên quan tới **tính toàn vẹn** (tiền tệ, kho đồ, giao dịch mua bán, đơn hàng, bảng điểm). Khả năng đảm bảo giao dịch nguyên tử (Transaction ACID) của SQL cứu anh em khỏi vô số lỗi "trừ tiền xong nhưng không giao đồ".
- **Dùng NoSQL (MongoDB, Redis...)** khi cấu trúc dữ liệu biến đổi liên tục không cố định cột, cần lưu cache cực nhanh trên RAM (như Redis cho session hoặc leaderboard thời gian thực), hoặc cần ghi log khối lượng khổng lồ phân tán trên nhiều máy chủ. Thực tế nhiều hệ thống chạy song song cả hai: PostgreSQL làm nguồn dữ liệu gốc (source of truth), còn Redis làm lớp đệm tốc độ cao.

> **Góc nhỏ thực tế:** PostgreSQL hiện đại có sẵn kiểu cột `JSONB` cho phép lưu dữ liệu bán cấu trúc ngay trong bảng SQL mà vẫn đánh index tìm kiếm được. Thế nên rất nhiều dự án khởi đầu chỉ cần mỗi PostgreSQL là cân trọn từ tài khoản, thanh toán tới metadata linh hoạt của vật phẩm trong game.

## Lộ trình nhanh của bộ tài liệu SQL

Bộ tài liệu này đi theo đúng thứ tự thực chiến từ lúc chưa có bảng nào tới lúc viết được những câu truy vấn sạch sẽ cho backend:

1. **Nền tảng:** Tạo bảng và chọn kiểu dữ liệu chuẩn để không dính bẫy sai số tiền tệ.
2. **Truy vấn cơ bản:** Đọc, lọc, sắp xếp, thêm/sửa/xóa an toàn và gom nhóm thống kê.
3. **Quan hệ và JOIN:** Liên kết nhiều bảng, thiết kế khóa chính, khóa ngoại và ràng buộc dữ liệu.
4. **Truy vấn nâng cao:** Subquery, CTE (`WITH`), Window Functions và tối ưu bằng Index.

Nếu anh em chưa muốn cài server nặng nề trên máy, có thể thử trực tiếp trên DB Fiddle (chọn PostgreSQL 16) hoặc mở một file SQLite bằng DB Browser for SQLite để gõ theo từng ví dụ. Giờ mình bắt tay vào bài tiếp theo để tự tay thiết kế bảng đầu tiên nhé: [Tạo bảng và kiểu dữ liệu trong SQL](/docs/sql/tao-bang-va-kieu-du-lieu).
