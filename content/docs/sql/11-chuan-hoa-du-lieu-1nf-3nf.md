---
title: "Chuẩn hóa dữ liệu (1NF, 2NF, 3NF) và khi nào nên phi chuẩn hóa"
description: "Hiểu trực quan 1NF, 2NF và 3NF qua ví dụ kho đồ và đơn hàng game, nhận diện các lỗi bất thường dữ liệu và biết khi nào cố tình phi chuẩn hóa để tăng tốc đọc."
section: "Thiết kế & Tối ưu"
order: 11
tags: ["normalization", "1nf", "2nf", "3nf", "denormalization", "database design", "sql"]
---

Khi mới làm dự án nhỏ hoặc prototype game trong vài ngày cuối tuần, nhiều người có thói quen nhét hết mọi thứ vào một hai bảng cho nhanh. Mới đầu chạy rất êm, nhưng chỉ cần vài tháng sau thêm tính năng đổi tên vật phẩm, cập nhật giá bán hoặc mở rộng bang hội, database bắt đầu phát sinh đủ thứ dữ liệu mâu thuẫn nhau.

**Chuẩn hóa dữ liệu (Normalization)** là bộ nguyên tắc giúp bạn tách bảng sao cho mỗi mẩu thông tin chỉ có **một nguồn sự thật duy nhất** (Single Source of Truth), giảm trùng lặp và triệt tiêu các lỗi cập nhật oái oăm.

## Chuyện gì xảy ra nếu không chuẩn hóa?

Hãy nhìn thử một bảng lưu lịch sử mua đồ trong shop game được thiết kế theo kiểu "tiện tay nhét chung":

| order_id | player_id | player_name | guild_id | guild_name | items_bought |
|---|---|---|---|---|---|
| 101 | 7 | MinhKiem | 3 | Rồng Lửa | Kiếm Sắt (500), Bình Máu (50) |
| 102 | 7 | MinhKiem | 3 | Rồng Lửa | Khiên Gỗ (300) |
| 103 | 9 | LinhPhap | 3 | Rồng Lửa | Bình Máu (50) |

Bảng này dính đủ 3 căn bệnh kinh điển (gọi là **Anomalies**):

1. **Lỗi cập nhật (Update Anomaly):** Bang hội `Rồng Lửa` đổi tên thành `Phượng Hoàng`. Bạn phải chạy `UPDATE` sửa hàng chục nghìn dòng cũ; nếu sót một dòng, dữ liệu lập tức tự mâu thuẫn.
2. **Lỗi chèn (Insert Anomaly):** Bạn muốn tạo sẵn một vật phẩm mới `"Cung Băng"` vào game nhưng chưa ai mua nó cả. Vì không có bảng vật phẩm riêng, bạn chẳng biết lưu `"Cung Băng"` vào đâu.
3. **Lỗi xóa (Delete Anomaly):** Nếu đơn hàng `102` bị xóa, thông tin duy nhất về vật phẩm `"Khiên Gỗ"` giá `300` cũng bay màu theo.

Bây giờ ta sẽ từng bước "dọn dẹp" thiết kế này qua 3 dạng chuẩn quan trọng nhất trong thực tế: **1NF, 2NF và 3NF**.

## Dạng chuẩn 1 (1NF): Mỗi ô chỉ chứa một giá trị nguyên tử

Một bảng đạt **1NF** khi:
- Mỗi ô (cell) chỉ chứa **một giá trị đơn lẻ** (atomic), không nhét danh sách cách nhau bằng dấu phẩy như `'Kiếm Sắt, Bình Máu'`.
- Không tạo các cột lặp kiểu `item_1`, `item_2`, `item_3` (vì người chơi mua 4 món là kẹt cứng).
- Có khóa chính (Primary Key) phân biệt rõ từng dòng.

Ta tách cột `items_bought` thành từng dòng riêng biệt theo từng món đồ trong đơn hàng:

```sql
-- Đạt 1NF: mỗi dòng chỉ mô tả 1 vật phẩm trong 1 đơn hàng
CREATE TABLE order_lines_1nf (
    order_id    INT NOT NULL,
    item_id     INT NOT NULL,
    item_name   TEXT NOT NULL,
    item_price  INT NOT NULL,
    quantity    INT NOT NULL,
    player_id   INT NOT NULL,
    player_name TEXT NOT NULL,
    guild_id    INT,
    guild_name  TEXT,
    PRIMARY KEY (order_id, item_id)
);
```

Giờ bạn đã có thể lọc `WHERE item_id = 5` hoặc tính tổng số lượng bán ra dễ dàng. Nhưng vẫn còn thừa dữ liệu rất nhiều: mỗi lần cùng một đơn hàng mua 3 món thì `player_name`, `guild_name` lại bị lặp lại 3 lần.

## Dạng chuẩn 2 (2NF): Xóa bỏ phụ thuộc bộ phận

Một bảng đạt **2NF** khi nó đã đạt 1NF và **mọi cột không phải khóa đều phải phụ thuộc vào TOÀN BỘ khóa chính**, không chỉ phụ thuộc vào một phần của khóa chính ghép.

Nhìn bảng `order_lines_1nf` có khóa chính ghép là `(order_id, item_id)`:
- `quantity` phụ thuộc vào cả `order_id` lẫn `item_id` (đơn này mua món này mấy cái) -> Đúng chỗ.
- `item_name` và `item_price` chỉ phụ thuộc vào `item_id` (không liên quan gì tới `order_id`) -> **Vi phạm 2NF**.
- `player_id`, `player_name`, `guild_id`, `guild_name` chỉ phụ thuộc vào `order_id` (không liên quan tới `item_id`) -> **Vi phạm 2NF**.

Cách xử lý rất trực quan: tách những nhóm cột chỉ phụ thuộc một nửa khóa ra thành các bảng riêng!

```sql
CREATE TABLE items (
    id          INT PRIMARY KEY,
    name        TEXT NOT NULL,
    base_price  INT NOT NULL
);

CREATE TABLE orders_2nf (
    id          INT PRIMARY KEY,
    player_id   INT NOT NULL,
    player_name TEXT NOT NULL,
    guild_id    INT,
    guild_name  TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    order_id    INT NOT NULL REFERENCES orders_2nf(id),
    item_id     INT NOT NULL REFERENCES items(id),
    quantity    INT NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id, item_id)
);
```

## Dạng chuẩn 3 (3NF): Xóa bỏ phụ thuộc bắc cầu

Một bảng đạt **3NF** khi nó đã đạt 2NF và **không có cột thường nào phụ thuộc vào một cột thường khác** (phụ thuộc bắc cầu: `A -> B -> C`).

Nhìn kỹ bảng `orders_2nf` ở trên:
- `order_id -> player_id` (đơn hàng do người chơi nào mua).
- `player_id -> player_name, guild_id` (thông tin thuộc về người chơi, không thuộc về đơn hàng).
- `guild_id -> guild_name` (tên bang hội phụ thuộc vào `guild_id`, bắc cầu qua `player_id` rồi mới tới `order_id`).

Ta tách nốt `guilds` và `players` ra thành các thực thể độc lập:

```sql
CREATE TABLE guilds (
    id          INT PRIMARY KEY,
    name        TEXT NOT NULL UNIQUE
);

CREATE TABLE players (
    id          INT PRIMARY KEY,
    username    TEXT NOT NULL UNIQUE,
    guild_id    INT REFERENCES guilds(id)
);

CREATE TABLE orders (
    id          INT PRIMARY KEY,
    player_id   INT NOT NULL REFERENCES players(id),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Sơ đồ quan hệ lúc này cực kỳ gọn gàng:
- Muốn đổi tên bang hội? Sửa đúng **1 dòng** ở bảng `guilds`.
- Muốn thêm vật phẩm mới vào game? Thêm vào bảng `items`, không cần ai mua trước.
- Muốn sửa tên nhân vật? Sửa đúng **1 dòng** ở bảng `players`.

> **Mẹo nhớ nhanh 3NF:** "Mọi cột thường chỉ phụ thuộc vào khóa (1NF), toàn bộ khóa (2NF), và không gì ngoài khóa (3NF)."

## Khi nào nên cố tình phi chuẩn hóa (Denormalization)?

Đừng bao giờ coi 3NF là giáo điều cứng nhắc. Trong các hệ thống thực tế có lượng đọc lớn (read-heavy), việc phải `JOIN` 5 đến 6 bảng liên tục chỉ để hiển thị một màn hình danh sách có thể làm database thở không nổi. Lúc này, kỹ sư backend sẽ **chủ động phi chuẩn hóa** ở những điểm chiến lược:

### 1. Lưu ảnh chụp lịch sử (Snapshot) cho nghiệp vụ tài chính

Ở bảng `order_items` phía trên, nếu bạn chỉ lưu `item_id` mà không lưu `unit_price` tại thời điểm mua, chuyện gì xảy ra khi tuần sau nhà phát hành tăng giá `"Kiếm Sắt"` từ `500` lên `800` vàng? Toàn bộ báo cáo doanh thu tháng trước bỗng dưng bị phình to sai sự thật!

Trong trường hợp này, lưu thêm cột `unit_price` vào `order_items` là **bắt buộc**, dù về mặt lý thuyết nó trông giống dữ liệu lặp lại từ bảng `items`.

```sql
CREATE TABLE order_items (
    order_id    INT NOT NULL REFERENCES orders(id),
    item_id     INT NOT NULL REFERENCES items(id),
    quantity    INT NOT NULL CHECK (quantity > 0),
    unit_price  INT NOT NULL CHECK (unit_price >= 0), -- Giá chốt tại lúc mua
    PRIMARY KEY (order_id, item_id)
);
```

### 2. Lưu sẵn bộ đếm tổng hợp (Cached Counters)

Giả sử màn hình danh sách bang hội cần hiển thị `member_count` của 50 bang hội cùng lúc. Thay vì mỗi lần tải trang đều chạy `SELECT guild_id, COUNT(*) FROM players GROUP BY guild_id` trên bảng vài triệu người chơi, bạn có thể lưu thẳng cột `member_count` trong bảng `guilds` và cập nhật nó trong cùng [Transaction](/docs/sql/transaction-va-acid) mỗi khi có người vào hoặc rời bang.

### 3. Bảng tổng hợp cho báo cáo và bảng xếp hạng

Thay vì tính lại điểm tổng hợp từ hàng chục triệu dòng lịch sử đấu mỗi lần người chơi bấm mở Bảng Xếp Hạng, bạn có thể tạo bảng `leaderboard_snapshots` hoặc `Materialized View` được làm mới định kỳ mỗi 5 phút.

| Tiêu chí | Chuẩn hóa (3NF) | Phi chuẩn hóa có chủ đích |
|---|---|---|
| Tốc độ ghi (`INSERT`/`UPDATE`) | Nhanh, sửa 1 chỗ là xong | Chậm hơn, phải đồng bộ nhiều chỗ |
| Tốc độ đọc (`SELECT`) | Cần `JOIN` nhiều bảng hơn | Rất nhanh, ít hoặc không cần `JOIN` |
| Rủi ro lệch dữ liệu | Rất thấp | Có, nếu quên cập nhật cột bản sao |
| Khi nào dùng | Mặc định cho mọi bảng nghiệp vụ cốt lõi | Chỉ khi đo đạc thấy đọc chậm hoặc cần snapshot lịch sử |

Nguyên tắc vàng khi thiết kế database là: **luôn chuẩn hóa tới 3NF trước** để nền móng sạch sẽ, không phát sinh rác dữ liệu. Chỉ phi chuẩn hóa sau khi đã có bằng chứng đo đạc hiệu năng rõ ràng (như chúng ta sẽ xem ở bài [Index và EXPLAIN ANALYZE](/docs/sql/index-va-explain-analyze)).
