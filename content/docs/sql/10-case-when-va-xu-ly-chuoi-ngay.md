---
title: "CASE WHEN, xử lý NULL, chuỗi và ngày giờ trong SQL"
description: "Phân hạng người chơi và xoay bảng báo cáo với CASE WHEN, chống lỗi chia cho 0 bằng NULLIF, dùng COALESCE và các hàm ngày giờ DATE_TRUNC, INTERVAL trong PostgreSQL."
section: "Truy vấn nâng cao"
order: 10
tags: ["case when", "coalesce", "nullif", "date_trunc", "interval", "sql"]
---

Khi làm backend hay phân tích dữ liệu game, dữ liệu thô lưu trong bảng hiếm khi ở đúng định dạng mà màn hình UI hoặc bảng báo cáo cần. Điểm MMR là con số như `1840`, nhưng giao diện cần chữ `"Bạch Kim"`. Số trận đấu đôi khi bằng `0`, chia tỷ lệ thắng mà không cẩn thận là dính lỗi sập truy vấn. Thời gian lưu tới từng micro-giây, nhưng sếp chỉ muốn xem doanh thu gom theo từng ngày hoặc 7 ngày gần nhất.

Thay vì kéo hàng trăm nghìn dòng về code ứng dụng rồi chạy vòng lặp xử lý, SQL có sẵn bộ công cụ rất gọn để giải quyết ngay từ tầng database.

## Phân loại dữ liệu với `CASE WHEN`

`CASE WHEN` hoạt động y hệt chuỗi `if / else if / else` trong các ngôn ngữ lập trình. SQL kiểm tra từng điều kiện từ trên xuống dưới, hễ khớp nhánh nào đầu tiên thì trả về giá trị nhánh đó rồi dừng ngay.

Ví dụ chia bậc rank từ điểm MMR của người chơi:

```sql
SELECT
    username,
    mmr,
    CASE
        WHEN mmr >= 2400 THEN 'Cao Thủ'
        WHEN mmr >= 2000 THEN 'Kim Cương'
        WHEN mmr >= 1600 THEN 'Bạch Kim'
        WHEN mmr >= 1200 THEN 'Vàng'
        ELSE 'Đồng'
    END AS rank_tier
FROM players
ORDER BY mmr DESC;
```

Nếu bạn bỏ quên nhánh `ELSE` mà không có điều kiện nào khớp, SQL sẽ trả về `NULL`. Vì vậy trong đa số trường hợp, hãy luôn viết rõ `ELSE` để kết quả có giá trị dự phòng rõ ràng.

### Xoay bảng báo cáo (Pivot) chỉ trong một lần quét

Một chiêu rất thực chiến của `CASE WHEN` là lồng nó vào bên trong `SUM()` hoặc `COUNT()` để đếm nhiều điều kiện khác nhau trên cùng một dòng kết quả.

Giả sử bạn cần báo cáo tình trạng tài khoản theo từng máy chủ: bao nhiêu người đang hoạt động, bao nhiêu người bị khóa, và tổng lượng vàng đang lưu hành của người chơi VIP:

```sql
SELECT
    server_id,
    COUNT(*) AS total_players,
    SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_count,
    SUM(CASE WHEN status = 'banned' THEN 1 ELSE 0 END) AS banned_count,
    SUM(CASE WHEN is_vip THEN gold ELSE 0 END)         AS vip_gold
FROM players
GROUP BY server_id;
```

Trên PostgreSQL và SQLite 3.30+, bạn còn có một cú pháp đẹp và dễ đọc hơn nữa là mệnh đề `FILTER (WHERE ...)`:

```sql
SELECT
    server_id,
    COUNT(*)                                  AS total_players,
    COUNT(*) FILTER (WHERE status = 'active') AS active_count,
    COUNT(*) FILTER (WHERE status = 'banned') AS banned_count,
    COALESCE(SUM(gold) FILTER (WHERE is_vip), 0) AS vip_gold
FROM players
GROUP BY server_id;
```

Chỉ với một lần đọc bảng, bạn đã có đủ số liệu cho cả dashboard mà không phải bắn 3 câu `SELECT COUNT(*)` riêng lẻ.

## Bộ đôi trị `NULL` và chống chia cho 0: `COALESCE` và `NULLIF`

Trong SQL, `NULL` không phải số `0` cũng không phải chuỗi rỗng `''`, mà là "chưa biết / không có giá trị". Bất kỳ phép tính nào dính `NULL` (như `100 + NULL`) đều biến thành `NULL`.

### `COALESCE`: chọn giá trị đầu tiên khác `NULL`

`COALESCE(a, b, c, ...)` duyệt danh sách tham số từ trái sang phải và trả về giá trị đầu tiên không phải `NULL`:

```sql
SELECT
    id,
    COALESCE(display_name, username, 'Người chơi ẩn danh') AS shown_name,
    COALESCE(bonus_gold, 0) + base_gold                    AS total_gold
FROM players;
```

### `NULLIF`: cứu tinh cho phép chia

`NULLIF(a, b)` trả về `NULL` nếu `a = b`, ngược lại giữ nguyên `a`. Nghe có vẻ kỳ lạ, nhưng nó là cách gọn nhất trong SQL để **chống lỗi chia cho 0** (`ERROR: division by zero`).

Hãy xem công thức tính tỷ lệ thắng (`win_rate`) cho những tài khoản mới tạo chưa đánh trận nào (`total_matches = 0`):

```sql
SELECT
    username,
    wins,
    total_matches,
    COALESCE(
        ROUND(wins * 100.0 / NULLIF(total_matches, 0), 2),
        0
    ) AS win_rate_pct
FROM player_stats;
```

Luồng chạy ở đây cực kỳ thông minh:
1. Nếu `total_matches = 0`, `NULLIF(0, 0)` biến mẫu số thành `NULL`.
2. Phép chia cho `NULL` không gây crash mà chỉ trả về `NULL`.
3. `COALESCE(..., 0)` ở ngoài cùng biến kết quả `NULL` đó thành `0`.
4. Nhân `wins * 100.0` (có `.0`) để tránh phép chia nguyên (integer division) trong PostgreSQL và SQLite làm mất phần thập phân.

## Xử lý chuỗi cơ bản

Khi làm chức năng đăng ký tài khoản hoặc chuẩn hóa dữ liệu tìm kiếm, vài hàm chuỗi dưới đây sẽ xuất hiện liên tục:

```sql
SELECT
    LOWER(TRIM(email))                        AS normalized_email,
    UPPER(server_code)                        AS server_code,
    username || ' [Lv.' || level || ']'       AS chat_label,
    REPLACE(bio, 'badword', '***')            AS clean_bio,
    LENGTH(username)                          AS name_length
FROM players;
```

Một điểm cộng của toán tử nối chuỗi chuẩn SQL là `||` (chạy được trên cả PostgreSQL lẫn SQLite). Tuy nhiên, nếu một vế của `||` là `NULL`, cả chuỗi sẽ thành `NULL`. Khi có khả năng dính `NULL`, trong PostgreSQL bạn nên dùng `CONCAT(guild_tag, ' ', username)` vì `CONCAT` tự động bỏ qua `NULL` như chuỗi rỗng.

## Ngày giờ thực chiến với `DATE_TRUNC` và `INTERVAL`

Hầu hết các hệ thống backend hiện đại dùng PostgreSQL đều lưu mốc thời gian bằng kiểu `TIMESTAMPTZ` (timestamp with time zone) và luôn thống nhất lưu theo múi giờ **UTC**, sau đó mới chuyển sang giờ địa phương (ví dụ `Asia/Ho_Chi_Minh`) lúc hiển thị.

> **Kinh nghiệm xương máu:** Đừng bao giờ lưu thời gian dưới dạng chuỗi text kiểu `'10/04/2026'` hoặc dùng `TIMESTAMP` không kèm timezone cho ứng dụng đa khu vực. Lúc đổi múi giờ hoặc so sánh khoảng thời gian sẽ phát sinh những bug lệch ngày cực kỳ khó tìm.

### Gom nhóm theo ngày, tuần, tháng với `DATE_TRUNC`

`DATE_TRUNC('đơn_vị', timestamp)` cắt gọn phần lẻ phía sau của mốc thời gian (ví dụ cắt giờ, phút, giây về `00:00:00`), giúp bạn `GROUP BY` theo ngày, tuần hoặc tháng cực kỳ nhẹ nhàng:

```sql
SELECT
    DATE_TRUNC('day', created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') AS report_day,
    COUNT(DISTINCT player_id)                                     AS dau,
    SUM(amount_vnd)                                               AS daily_revenue
FROM payment_orders
WHERE status = 'paid'
  AND created_at >= NOW() - INTERVAL '30 days'
GROUP BY 1
ORDER BY report_day DESC;
```

### Cộng trừ thời gian bằng `INTERVAL`

`INTERVAL` giúp biểu thức thời gian đọc lên tự nhiên như tiếng Anh: `INTERVAL '7 days'`, `INTERVAL '24 hours'`, `INTERVAL '15 minutes'`, `INTERVAL '1 month'`.

Ví dụ tìm những vật phẩm buff sắp hết hạn trong vòng 2 giờ tới hoặc kiểm tra người chơi đã đăng nhập trong 7 ngày gần nhất:

```sql
-- Vật phẩm tăng kinh nghiệm sắp hết hạn trong 2 tiếng tới
SELECT player_id, item_code, expires_at
FROM active_buffs
WHERE expires_at > NOW()
  AND expires_at <= NOW() + INTERVAL '2 hours';

-- Tính số ngày kể từ lần cuối người chơi vào game
SELECT
    username,
    EXTRACT(DAY FROM (NOW() - last_login_at)) AS days_inactive
FROM players
WHERE last_login_at < NOW() - INTERVAL '14 days';
```

### Nếu bạn đang dùng SQLite thì sao?

SQLite không có kiểu `TIMESTAMP` riêng cũng không có hàm `DATE_TRUNC` hay từ khóa `INTERVAL`. Thay vào đó, SQLite lưu ngày giờ bằng chuỗi ISO-8601 (`'2026-04-10 14:30:00'`) hoặc Unix epoch (số nguyên giây), và dùng bộ hàm `datetime()` / `strftime()`:

```sql
-- Tương đương gom theo ngày và lọc 7 ngày gần nhất trong SQLite
SELECT
    strftime('%Y-%m-%d', created_at) AS report_day,
    COUNT(*)                         AS total_orders
FROM payment_orders
WHERE created_at >= datetime('now', '-7 days')
GROUP BY report_day
ORDER BY report_day DESC;
```

Nắm chắc `CASE WHEN`, `COALESCE`, `NULLIF` cùng bộ hàm ngày giờ là bạn đã đủ sức tự viết gần như mọi báo cáo vận hành cho game và ứng dụng web mà không cần kéo cả bảng dữ liệu nặng nề lên RAM server. Ở bài tiếp theo trong phần thiết kế, chúng ta sẽ quay về gốc rễ: tổ chức các bảng như thế nào cho sạch và không bị rối dữ liệu về lâu dài.
