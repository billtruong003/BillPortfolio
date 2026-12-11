---
title: "Index và đọc EXPLAIN ANALYZE để tối ưu truy vấn SQL"
description: "Hiểu cơ chế B-Tree Index, Composite Index với quy tắc cột bên trái (leftmost prefix), cách đọc EXPLAIN ANALYZE phân biệt Seq Scan và Index Scan, cùng cái giá của việc đánh quá nhiều Index."
section: "Thiết kế & Tối ưu"
order: 12
tags: ["index", "b-tree", "explain analyze", "composite index", "performance", "postgresql"]
---

Lúc mới làm dự án, bảng `players` chỉ có vài trăm dòng test nên câu `SELECT` nào chạy cũng mất chưa tới 1 mili-giây. Nhưng khi game lên sóng và bảng lịch sử đấu chạm mốc vài triệu dòng, bỗng dưng một màn hình mở hồ sơ người chơi quay vòng tròn 3 giây mới tải xong, còn CPU database thì nhảy vọt lên 100%.

90% các trường hợp chậm đột ngột kiểu này đến từ một lý do rất quen thuộc: **thiếu Index đúng chỗ** (hoặc viết câu SQL làm database không dùng được Index).

## B-Tree Index hoạt động như thế nào?

Nếu không có Index, mỗi khi bạn chạy:

```sql
SELECT id, username, mmr
FROM players
WHERE email = 'bill@example.com';
```

Database buộc phải thực hiện **Sequential Scan (Seq Scan)**, tức là đọc lần lượt từng dòng từ đầu bảng đến cuối bảng để kiểm tra xem dòng nào khớp email. Với 2 triệu người chơi, nó phải lật xem cả 2 triệu trang dữ liệu.

**B-Tree Index** (loại Index mặc định của PostgreSQL và SQLite) hoạt động giống hệt **mục lục tra cứu theo thứ tự bảng chữ cái ở cuối sách dày**. Các giá trị trong cột được sắp xếp sẵn thành một cấu trúc cây cân bằng nhiều nhánh, kèm con trỏ trỏ thẳng tới vị trí dòng dữ liệu thật trên đĩa.

Thay vì quét tuyến tính `O(N)`, database chỉ cần nhảy qua vài tầng cây theo độ phức tạp `O(log N)`: với 2 triệu dòng, B-Tree chỉ cần khoảng 3 đến 4 bước đọc trang là tìm ra đúng dòng cần lấy!

```sql
-- Tạo B-Tree Index thông thường
CREATE INDEX idx_players_server ON players (server_id);

-- Tạo Unique Index (vừa tìm nhanh vừa chống trùng dữ liệu)
CREATE UNIQUE INDEX idx_players_email ON players (email);
```

Lưu ý là mọi cột khai báo `PRIMARY KEY` hoặc `UNIQUE` đều đã được database tự động tạo Index ngầm cho bạn rồi, không cần tạo thêm trùng lặp.

## Composite Index và quy tắc cột bên trái (Leftmost Prefix)

Trong thực tế, câu truy vấn hiếm khi chỉ lọc 1 cột. Ví dụ màn hình bảng xếp hạng theo mùa thường chạy câu này liên tục:

```sql
SELECT player_id, mmr
FROM season_rankings
WHERE season_id = 5 AND region = 'VN'
ORDER BY mmr DESC
LIMIT 50;
```

Bạn có thể tạo một **Composite Index** (Index nhiều cột) gộp cả ba cột theo đúng thứ tự:

```sql
CREATE INDEX idx_rankings_season_region_mmr
ON season_rankings (season_id, region, mmr DESC);
```

Điểm quan trọng nhất cần khắc cốt ghi tâm với Composite Index là **quy tắc cột bên trái (Leftmost Prefix Rule)**. Hãy tưởng tượng cuốn danh bạ điện thoại được sắp xếp theo `(Tỉnh, Quận, Tên)`:
- Bạn tìm theo `Tỉnh` -> dùng được mục lục.
- Bạn tìm theo `Tỉnh` và `Quận` -> dùng được mục lục rất nhanh.
- Bạn chỉ tìm theo `Tên` mà **bỏ qua `Tỉnh`** -> mục lục vô tác dụng vì cùng một cái tên nằm rải rác khắp mọi tỉnh!

Bảng dưới đây tóm tắt các truy vấn dùng được hay không dùng được Index `(season_id, region, mmr DESC)`:

| Điều kiện truy vấn | Có dùng Index hiệu quả không? | Giải thích |
|---|---|---|
| `WHERE season_id = 5` | Có | Khớp cột đầu tiên bên trái |
| `WHERE season_id = 5 AND region = 'VN'` | Có | Khớp 2 cột đầu liên tiếp |
| `WHERE season_id = 5 AND region = 'VN' ORDER BY mmr DESC` | Rất tốt | Lọc nhanh và kết quả đã sắp sẵn theo `mmr DESC` |
| `WHERE region = 'VN' AND mmr > 2000` | Không (hoặc rất kém) | Thiếu cột dẫn đầu `season_id` |
| `WHERE mmr > 2000` | Không | Thiếu cả hai cột bên trái |

> **Quy tắc đặt thứ tự cột khi tạo Composite Index (Equality -> Sort/Range):** Luôn đặt các cột so sánh bằng (`=`, `IN`) lên trước, rồi mới tới các cột so sánh khoảng (`>`, `<`, `BETWEEN`) hoặc sắp xếp (`ORDER BY`).

## Tự tay kiểm chứng bằng `EXPLAIN ANALYZE`

Đừng bao giờ đoán mò rằng "chắc database có dùng Index". Trong PostgreSQL, cứ đặt `EXPLAIN (ANALYZE, BUFFERS)` ngay trước câu `SELECT` để xem kế hoạch thực thi thật sự (lưu ý: `ANALYZE` sẽ **thực sự chạy** câu lệnh đó, nên nếu thử với `DELETE` hoặc `UPDATE` hãy bọc trong `BEGIN; ... ROLLBACK;`).

### Trước khi đánh Index

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, username, mmr
FROM players
WHERE server_id = 'VN' AND mmr >= 2400;
```

Đầu ra từ PostgreSQL trông sẽ gần giống như sau:

```text
Seq Scan on players  (cost=0.00..21450.00 rows=412 width=36)
                     (actual time=0.842..142.310 rows=398 loops=1)
  Filter: ((server_id = 'VN') AND (mmr >= 2400))
  Rows Removed by Filter: 999602
  Buffers: shared hit=11450
Execution Time: 142.485 ms
```

Những con số đáng chú ý nhất trong output trên:
- **`Seq Scan on players`**: PostgreSQL đang đọc toàn bộ bảng.
- **`Rows Removed by Filter: 999602`**: đọc gần 1 triệu dòng rồi vứt đi, chỉ giữ lại 398 dòng.
- **`Buffers: shared hit=11450`**: phải đọc 11.450 trang bộ nhớ (mỗi trang 8 KB, tức gần 90 MB dữ liệu).
- **`Execution Time: 142.485 ms`**: chạy tốn 142 ms cho một câu truy vấn đơn giản.

### Sau khi tạo Composite Index `(server_id, mmr)`

```sql
CREATE INDEX idx_players_server_mmr ON players (server_id, mmr);
```

Chạy lại `EXPLAIN (ANALYZE, BUFFERS)`:

```text
Index Scan using idx_players_server_mmr on players
    (cost=0.42..18.75 rows=412 width=36)
    (actual time=0.031..0.415 rows=398 loops=1)
  Index Cond: ((server_id = 'VN') AND (mmr >= 2400))
  Buffers: shared hit=12
Execution Time: 0.462 ms
```

Từ **142.4 ms tụt xuống còn 0.46 ms** (nhanh hơn 300 lần), số trang bộ nhớ phải đọc giảm từ `11.450` xuống chỉ còn `12` trang!

Ngoài `Seq Scan` và `Index Scan`, bạn cũng sẽ hay gặp hai thuật ngữ đẹp nữa:
- **`Index Only Scan`**: mọi cột trong `SELECT` đều đã nằm sẵn trong Index nên PostgreSQL không cần quay về bảng gốc đọc thêm nữa (nhanh kịch trần).
- **`Bitmap Index Scan` + `Bitmap Heap Scan`**: khi số dòng khớp điều kiện hơi nhiều (ví dụ vài phần trăm bảng), database quét Index gom danh sách trang trước rồi đọc bảng theo thứ tự đĩa cho tối ưu I/O.

## Những thói quen vô tình làm "vô hiệu hóa" Index

Có Index sẵn rồi nhưng đôi khi `EXPLAIN ANALYZE` vẫn báo `Seq Scan`. Thường thủ phạm là một trong các lỗi sau:

1. **Bọc hàm lên cột đang có Index:**

```sql
-- XẤU: bọc EXTRACT lên created_at làm database không dùng được B-Tree Index
SELECT * FROM orders WHERE EXTRACT(YEAR FROM created_at) = 2026;

-- TỐT: giữ nguyên cột trần, chuyển điều kiện sang khoảng thời gian
SELECT * FROM orders
WHERE created_at >= '2026-01-01' AND created_at < '2027-01-01';
```

2. **Dùng `LIKE` với dấu `%` ở đầu chuỗi:**
   - `WHERE username LIKE 'minh%'` -> dùng được B-Tree Index (tìm theo tiền tố).
   - `WHERE username LIKE '%minh%'` -> không dùng được B-Tree Index thông thường (nếu cần tìm kiếm toàn văn, hãy dùng PostgreSQL Trigram Index `pg_trgm` hoặc Full-Text Search).

3. **Ép kiểu ngầm (Implicit Type Cast):**
   Nếu cột `phone` lưu kiểu `TEXT` nhưng bạn lại viết `WHERE phone = 912345678` (số nguyên), database phải ép kiểu cả cột `phone` sang số ở từng dòng nên mất luôn Index.

## Cái giá của Index: Khi nào KHÔNG nên đánh Index?

Nếu Index thần kỳ như vậy, tại sao ta không tạo Index cho tất cả mọi cột trong mọi bảng?

Vì **Index không hề miễn phí**:

- **Làm chậm `INSERT`, `UPDATE`, `DELETE`:** Mỗi khi bạn thêm một dòng mới hoặc sửa giá trị một cột có Index, database không chỉ ghi vào bảng chính mà còn phải **cập nhật lại toàn bộ các cây B-Tree Index** gắn trên bảng đó. Một bảng ghi nhật ký (log) nhận 5.000 `INSERT` mỗi giây mà gắn 10 cái Index sẽ chậm thấy rõ.
- **Tốn dung lượng đĩa và RAM:** Index chiếm chỗ thật trên ổ cứng và cạnh tranh bộ nhớ đệm (shared buffers) với dữ liệu chính.
- **Không có ích trên bảng quá nhỏ hoặc cột quá ít giá trị phân biệt:** Bảng cấu hình chỉ có 50 dòng thì `Seq Scan` còn nhanh hơn cả đi đọc cây Index. Tương tự, một cột boolean `is_deleted` có 99% là `false` thì đánh Index bình thường sẽ rất lãng phí.

> **Mẹo cực hay của PostgreSQL (Partial Index):** Nếu bảng `orders` có 5 triệu đơn, nhưng 99% đã hoàn tất và bạn chỉ hay truy vấn 500 đơn đang chờ xử lý (`status = 'pending'`), hãy tạo **Partial Index** chỉ đánh mục lục cho đúng nhóm nhỏ đó:
>
> ```sql
> CREATE INDEX idx_orders_pending
> ON orders (created_at)
> WHERE status = 'pending';
> ```
>
> Index này siêu nhỏ, gần như không tốn chi phí ghi cho 99% đơn đã xong, nhưng tìm đơn `pending` lại nhanh như chớp.

Tối ưu truy vấn là câu chuyện của đo đạc chứ không phải phỏng đoán. Trước khi thêm bất kỳ Index nào, hãy chạy `EXPLAIN ANALYZE` trên dữ liệu đủ lớn, kiểm tra tốc độ cải thiện và cân nhắc tần suất ghi của bảng đó nhé.
