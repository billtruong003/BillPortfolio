---
title: "SELECT, WHERE và ORDER BY: lọc và sắp xếp dữ liệu"
description: "Làm chủ câu lệnh truy vấn cơ bản trong SQL: SELECT, WHERE, AND/OR, IN, BETWEEN, LIKE/ILIKE, xử lý IS NULL tránh lỗi = NULL kinh điển, ORDER BY và phân trang LIMIT/OFFSET."
section: "Truy vấn cơ bản"
order: 3
tags: ["sql", "SELECT", "WHERE", "ORDER BY", "IS NULL", "LIKE", "LIMIT"]
---

Trong công việc hàng ngày của một lập trình viên backend hay data, phải tới 70% câu lệnh SQL bạn gõ ra bắt đầu bằng từ khóa `SELECT`. Lấy danh sách người chơi theo khu vực, tìm vật phẩm trong shop theo từ khóa, hay dựng trang 2 của bảng xếp hạng đều xoay quanh bộ ba `SELECT`, `WHERE` và `ORDER BY`.

Để dễ theo dõi, xuyên suốt bài này ta dùng chung một bảng `players` với vài dòng dữ liệu mẫu:

| id | username | guild_name | level | score | region |
|---|---|---|---|---|---|
| 1 | bill_dev | NightOwls | 42 | 12500 | VN |
| 2 | mira_mage | StarLight | 55 | 18900 | SG |
| 3 | aki_tank | NightOwls | 38 | 9400 | VN |
| 4 | kaito_99 | NULL | 60 | 21000 | JP |
| 5 | linh_archer | StarLight | 42 | 15300 | VN |

## `SELECT`: chọn đúng cột mình cần

Cú pháp quen thuộc nhất để xem toàn bộ bảng là `SELECT * FROM players;`. Lúc đang ngồi mò dữ liệu trong lúc debug thì gõ dấu `*` rất nhanh, nhưng khi đưa vào code ứng dụng thật, anh em nên **liệt kê rõ tên từng cột cần dùng**:

```sql
SELECT username, level, score
FROM players;
```

Lý do rất thực tế: nếu sau này bảng `players` có thêm cột `avatar_blob` hay `raw_save_json` nặng vài trăm KB, `SELECT *` sẽ âm thầm kéo toàn bộ cục dữ liệu thừa đó qua mạng làm chậm API đáng kể.

Nếu muốn đổi tên cột hiển thị cho gọn gàng hơn (nhất là lúc làm biểu thức tính toán), ta dùng từ khóa `AS`:

```sql
SELECT
    username AS ten_nhan_vat,
    score * 2 AS diem_su_kien_x2
FROM players;
```

## `WHERE`: lọc dòng với `AND`, `OR`, `IN`, `BETWEEN`

Mệnh đề `WHERE` đóng vai trò như một màng lọc giữ lại những dòng thỏa mãn điều kiện.

### Kết hợp điều kiện bằng `AND` và `OR`

Một cái bẫy nhỏ nhưng hay dính là thứ tự ưu tiên: trong SQL, **`AND` luôn được tính trước `OR`** (giống nhân chia trước, cộng trừ sau). Vì vậy hễ trộn cả `AND` lẫn `OR`, anh em cứ bọc dấu ngoặc tròn cho rõ ý, đừng bắt đồng đội phải đoán:

```sql
-- Tìm người chơi ở VN hoặc SG, nhưng bắt buộc level phải từ 40 trở lên
SELECT username, region, level
FROM players
WHERE (region = 'VN' OR region = 'SG')
  AND level >= 40;
```

Nếu quên cặp ngoặc tròn quanh `region`, câu truy vấn sẽ biến thành: lấy tất cả người chơi ở `VN` (kể cả level 1), cộng thêm người ở `SG` có level >= 40. Sai hoàn toàn ý định ban đầu!

### Viết gọn nhiều giá trị bằng `IN` và khoảng giá trị bằng `BETWEEN`

Thay vì viết `region = 'VN' OR region = 'SG' OR region = 'TH'`, dùng `IN` sạch hơn hẳn:

```sql
SELECT username, level, score
FROM players
WHERE region IN ('VN', 'SG', 'TH')
  AND level BETWEEN 35 AND 55;
```

Lưu ý quan trọng với `BETWEEN`: khoảng này **bao gồm cả hai đầu mút**, tức `level BETWEEN 35 AND 55` tương đương `level >= 35 AND level <= 55`. (Riêng với cột ngày giờ `TIMESTAMPTZ`, mình khuyên dùng `created_at >= '2026-01-01' AND created_at < '2026-02-01'` thay vì `BETWEEN` để không bị trượt mất những bản ghi ở giây `23:59:59.500`).

## Tìm kiếm chuỗi với `LIKE` và `ILIKE`

Khi người dùng gõ vào ô tìm kiếm tên nhân vật hoặc tên món đồ, ta dùng `LIKE` kết hợp hai ký tự đại diện:

- `%`: khớp với 0, 1 hoặc nhiều ký tự bất kỳ.
- `_`: khớp với đúng 1 ký tự bất kỳ.

```sql
-- Tìm người chơi có tên bắt đầu bằng "mira" (phân biệt hoa thường)
SELECT username FROM players
WHERE username LIKE 'mira%';

-- Tìm người chơi có chứa chữ "dev" không phân biệt hoa thường (PostgreSQL)
SELECT username FROM players
WHERE username ILIKE '%DEV%';
```

Điểm cần nhớ giữa hai hệ quản trị:
- Trong **PostgreSQL**, `LIKE` **phân biệt chữ hoa và chữ thường**, còn **`ILIKE`** là phiên bản không phân biệt hoa thường.
- Trong **SQLite**, `LIKE` mặc định không phân biệt hoa thường với ký tự ASCII, và SQLite không có từ khóa `ILIKE`.

## Lỗi `= NULL` kinh điển và cách dùng `IS NULL`

Đây là lỗi gần như 100% người mới học SQL đều từng vướng ít nhất một lần. Giả sử bạn muốn tìm những người chơi chưa gia nhập bang hội (`guild_name` đang là `NULL`), nhiều bạn sẽ gõ ngay:

```sql
-- SAI! Câu này luôn trả về 0 dòng!
SELECT username FROM players
WHERE guild_name = NULL;
```

Tại sao có dòng `kaito_99` rõ ràng cột `guild_name` là `NULL` mà lại không ra? Bởi vì trong SQL, `NULL` không phải là một giá trị cụ thể như số `0` hay chuỗi rỗng `''`; `NULL` có nghĩa là **"chưa biết / không có giá trị"**. Khi bạn hỏi `NULL = NULL`, cơ sở dữ liệu trả lời là `UNKNOWN` (không biết hai thứ không xác định có bằng nhau hay không), chứ không phải `TRUE`. Tương tự, `guild_name != NULL` cũng trả về rỗng luôn!

Cách đúng duy nhất để kiểm tra giá trị rỗng là dùng **`IS NULL`** hoặc **`IS NOT NULL`**:

```sql
-- ĐÚNG: tìm người chơi chưa có bang hội
SELECT username FROM players
WHERE guild_name IS NULL;

-- Tìm người chơi đã gia nhập bang hội
SELECT username, guild_name FROM players
WHERE guild_name IS NOT NULL;
```

> **Mẹo kiểm tra nhanh:** hễ viết điều kiện liên quan tới cột có thể bị `NULL`, hãy tự nhắc trong đầu: *không bao giờ đặt dấu `=` hay `!=` cạnh chữ `NULL`*.

## `ORDER BY`, `LIMIT` và `OFFSET`: dựng bảng xếp hạng và phân trang

Sau khi lọc xong dữ liệu bằng `WHERE`, ta sắp xếp kết quả bằng `ORDER BY`:
- `ASC`: tăng dần (mặc định nếu không ghi).
- `DESC`: giảm dần.

Anh em có thể sắp xếp theo nhiều cột cùng lúc. Ví dụ bảng xếp hạng ưu tiên `level` cao trước, nếu bằng `level` thì ai có `score` cao hơn đứng trên:

```sql
SELECT username, level, score
FROM players
ORDER BY level DESC, score DESC;
```

Trong bảng mẫu ở trên, cả `bill_dev` và `linh_archer` đều là level 42, nhưng nhờ tiêu chí phụ `score DESC`, `linh_archer` (15300) sẽ đứng trên `bill_dev` (12500).

Để lấy Top N hoặc làm phân trang cho giao diện web/game, ta gắn thêm `LIMIT` (số dòng muốn lấy) và `OFFSET` (bỏ qua bao nhiêu dòng đầu):

```sql
-- Trang 1 (Top 1 đến Top 10)
SELECT username, score
FROM players
ORDER BY score DESC
LIMIT 10 OFFSET 0;

-- Trang 2 (Top 11 đến Top 20)
SELECT username, score
FROM players
ORDER BY score DESC
LIMIT 10 OFFSET 10;
```

Một lưu ý nhỏ khi làm phân trang: **luôn luôn có `ORDER BY` đi kèm `LIMIT`/`OFFSET`** (tốt nhất cột cuối cùng trong `ORDER BY` là cột duy nhất như `id`). Nếu thiếu `ORDER BY`, database không cam kết thứ tự trả về cố định, khiến trang 1 và trang 2 có thể bị lặp dòng hoặc sót dòng rất khó chịu. (Khi bảng có hàng triệu dòng, `OFFSET` quá lớn như `OFFSET 500000` cũng sẽ chậm dần, lúc đó backend sẽ chuyển sang kỹ thuật keyset pagination lọc theo `WHERE score < ...`, mình sẽ đề cập khi tới phần tối ưu hiệu năng).

## Tóm tắt thứ tự viết một câu truy vấn chuẩn

Khi gõ câu `SELECT`, anh em luôn giữ đúng trật tự khung này:

```sql
SELECT <các cột>
FROM <tên bảng>
WHERE <điều kiện lọc>
ORDER BY <cột sắp xếp>
LIMIT <số dòng> OFFSET <vị trí bắt đầu>;
```

Đọc và lọc dữ liệu đã thông suốt rồi. Sang bài tiếp theo, mình sẽ học cách thay đổi dữ liệu trong bảng với `INSERT`, `UPDATE`, `DELETE`, kèm một quy tắc "cứu mạng" giúp anh em không bao giờ xóa nhầm sạch bảng trên production: [INSERT, UPDATE và DELETE an toàn trong SQL](/docs/sql/insert-update-va-delete).
