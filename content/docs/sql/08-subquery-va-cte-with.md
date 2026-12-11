---
title: "Subquery và CTE (WITH): viết truy vấn dài thật sạch và dễ đọc"
description: "Cách dùng Subquery trong WHERE và FROM, so sánh EXISTS với IN (kèm bẫy NOT IN dính NULL), và tách câu truy vấn phức tạp gọn gàng bằng CTE (WITH ... AS)."
section: "Truy vấn nâng cao"
order: 8
tags: ["sql", "subquery", "CTE", "WITH", "EXISTS", "IN", "truy vấn nâng cao"]
---

Có những bài toán không thể giải xong trong một câu `SELECT` phẳng duy nhất. Ví dụ: *"Tìm những người chơi có điểm cao hơn điểm trung bình của toàn server"*, hay *"Tính tổng vàng từng bang hội rồi lấy những bang có tổng vàng cao hơn mức trung bình giữa các bang"*.

Lúc này bạn cần lấy kết quả của một truy vấn làm đầu vào cho truy vấn khác. Trong SQL có hai công cụ chính cho việc đó: **Subquery** (truy vấn lồng nhau) và **CTE** (Common Table Expression với từ khóa `WITH`).

## Subquery trong `WHERE` và `FROM`

**Subquery** đơn giản là một câu `SELECT` nằm gọn trong cặp dấu ngoặc tròn bên trong một câu SQL lớn hơn.

### 1. Subquery trong `WHERE` (so sánh với một giá trị hoặc danh sách)

Bài toán: lấy danh sách người chơi có `score` cao hơn điểm trung bình toàn server:

```sql
SELECT username, score
FROM players
WHERE score > (
    SELECT AVG(score)
    FROM players
)
ORDER BY score DESC;
```

Ở đây câu truy vấn con `(SELECT AVG(score) FROM players)` trả về đúng một con số (gọi là **scalar subquery**), sau đó câu `SELECT` bên ngoài dùng con số đó để lọc từng người chơi.

### 2. Subquery trong `FROM` (bảng tạm tức thời / Derived Table)

Bài toán: tính điểm trung bình của từng bang hội (`guild_name`), sau đó chỉ giữ những bang có điểm trung bình cao nhất hoặc lọc tiếp trên kết quả vừa gom:

```sql
SELECT
    guild_stats.guild_name,
    guild_stats.avg_score
FROM (
    SELECT
        guild_name,
        ROUND(AVG(score), 1) AS avg_score
    FROM players
    WHERE guild_name IS NOT NULL
    GROUP BY guild_name
) AS guild_stats
WHERE guild_stats.avg_score >= 15000
ORDER BY guild_stats.avg_score DESC;
```

Lưu ý nhỏ: trong PostgreSQL, mọi subquery đặt sau `FROM` **bắt buộc phải có bí danh** (`AS guild_stats`), nếu quên đặt tên máy sẽ báo lỗi cú pháp ngay.

## `EXISTS` vs `IN`: chọn cái nào cho nhanh và đỡ dính bẫy?

Giả sử bạn cần tìm tất cả người chơi **đã từng nạp ít nhất một giao dịch thành công** trong bảng `payments`. Có hai cách viết phổ biến:

**Cách 1: dùng `IN`**

```sql
SELECT p.id, p.username
FROM players AS p
WHERE p.id IN (
    SELECT pay.player_id
    FROM payments AS pay
    WHERE pay.status = 'SUCCESS'
);
```

**Cách 2: dùng `EXISTS`**

```sql
SELECT p.id, p.username
FROM players AS p
WHERE EXISTS (
    SELECT 1
    FROM payments AS pay
    WHERE pay.player_id = p.id
      AND pay.status = 'SUCCESS'
);
```

(Số `1` trong `SELECT 1` chỉ là giá trị tượng trưng, vì `EXISTS` không quan tâm truy vấn con trả ra cột gì, nó chỉ kiểm tra **có tồn tại ít nhất một dòng khớp hay không**).

Với PostgreSQL hiện đại, bộ tối ưu thường biến `IN` và `EXISTS` thành kế hoạch chạy khá giống nhau khi kiểm tra tồn tại dương tính. Tuy nhiên, có hai điểm khác biệt cực lớn khiến dev kinh nghiệm rất chuộng `EXISTS`:

1. **Dừng sớm (short-circuit):** với mỗi người chơi, chỉ cần chạm trúng đúng 1 dòng giao dịch thành công đầu tiên trong `payments` (đặc biệt khi có Index trên `player_id`), `EXISTS` trả về `TRUE` ngay lập tức mà không cần quét hết hàng nghìn giao dịch còn lại của người đó.
2. **Cái bẫy chí mạng của `NOT IN` khi dính `NULL`:**

Hãy thử tưởng tượng bạn muốn tìm những người chơi **chưa từng** có giao dịch nào. Nếu bạn viết `WHERE p.id NOT IN (SELECT player_id FROM payments)` và lỡ trong bảng `payments` có **dù chỉ một dòng bị `player_id IS NULL`**, toàn bộ câu truy vấn sẽ **trả về 0 dòng**! Lý do là `p.id NOT IN (1, 2, NULL)` được SQL mở rộng thành `p.id != 1 AND p.id != 2 AND p.id != NULL`, mà vế cuối luôn là `UNKNOWN` nên cả biểu thức không bao giờ `TRUE`.

Ngược lại, **`NOT EXISTS` miễn nhiễm hoàn toàn với `NULL`**:

```sql
-- An toàn tuyệt đối với NULL và rõ ràng về ý định
SELECT p.id, p.username
FROM players AS p
WHERE NOT EXISTS (
    SELECT 1
    FROM payments AS pay
    WHERE pay.player_id = p.id
);
```

Quy tắc rút gọn cực dễ nhớ: danh sách hằng số ngắn (`WHERE region IN ('VN', 'SG')`) thì cứ dùng `IN`; còn khi kiểm tra tồn tại hoặc không tồn tại dựa trên một bảng khác (nhất là phủ định), hãy ưu tiên **`EXISTS` / `NOT EXISTS`**.

## CTE (`WITH ... AS (...)`): biến câu truy vấn rối mù thành từng bước sạch sẽ

Khi câu truy vấn cần qua 2 đến 3 bước trung gian, viết Subquery lồng nhau bên trong `FROM (SELECT ... FROM (SELECT ...))` sẽ rất nhanh trở thành một "mê cung dấu ngoặc": muốn hiểu câu lệnh đang làm gì, bạn phải đọc từ trong ruột đọc ngược ra ngoài.

**CTE (Common Table Expression)** dùng từ khóa `WITH` giải quyết triệt để chuyện đó. Nó cho phép bạn đặt tên cho từng bước trung gian ở đầu câu truy vấn, rồi đọc xuôi từ trên xuống dưới hệt như viết các biến trung gian trong C# hay Python.

Xem thử một bài toán báo cáo game thực tế:
- Bước 1: Tính tổng điểm và số trận của từng người chơi trong tháng hiện tại.
- Bước 2: Tính điểm trung bình của các người chơi hoạt động đó.
- Bước 3: Lấy ra danh sách những người chơi có tổng điểm vượt mức trung bình, kèm mức chênh lệch.

Viết bằng CTE đọc mượt như đọc tài liệu:

```sql
WITH monthly_player_scores AS (
    SELECT
        p.id AS player_id,
        p.username,
        p.region,
        COUNT(s.id) AS matches_played,
        SUM(s.points) AS total_points
    FROM players AS p
    INNER JOIN scores AS s ON p.id = s.player_id
    WHERE s.played_at >= DATE_TRUNC('month', NOW())
    GROUP BY p.id, p.username, p.region
),
server_average AS (
    SELECT AVG(total_points) AS avg_total_points
    FROM monthly_player_scores
)
SELECT
    m.username,
    m.region,
    m.matches_played,
    m.total_points,
    ROUND(m.total_points - a.avg_total_points, 1) AS tren_trung_binh
FROM monthly_player_scores AS m
CROSS JOIN server_average AS a
WHERE m.total_points > a.avg_total_points
ORDER BY m.total_points DESC;
```

Nhìn cấu trúc của CTE mà xem:
- Chỉ gõ từ khóa `WITH` **một lần ở đầu**, các CTE tiếp theo ngăn cách nhau bằng dấu phẩy `,`.
- CTE phía sau (`server_average`) có thể gọi lại CTE phía trước (`monthly_player_scores`) một cách hoàn toàn tự nhiên.
- Nếu cùng một tập kết quả trung gian cần dùng lại nhiều lần trong câu `SELECT` cuối, bạn chỉ cần định nghĩa nó một lần trong `WITH` thay vì copy-paste Subquery ở nhiều chỗ.
- Lúc debug câu lệnh dài, bạn chỉ cần đổi tạm phần `SELECT` cuối thành `SELECT * FROM monthly_player_scores LIMIT 10;` để kiểm tra riêng từng bước giống như đặt breakpoint vậy!

> **Một lưu ý nhỏ về hiệu năng CTE trên PostgreSQL:** trước PostgreSQL 12, CTE từng bị mặc định vật chất hóa (materialized) gây cản trở bộ tối ưu đẩy điều kiện `WHERE` xuống sâu. Từ PostgreSQL 12 trở đi, bộ tối ưu tự động xử lý thông minh (inline CTE khi có lợi), nên bạn cứ thoải mái dùng CTE để giữ code SQL sạch sẽ mà không lo bị chậm oan nữa. (Nếu thật sự cần ép tính một lần, PostgreSQL còn có hẳn cú pháp `WITH ... AS MATERIALIZED (...)`).

## Khi nào cần đi xa hơn CTE?

CTE giúp bạn gom nhóm và chia nhỏ bước tính toán rất gọn. Nhưng thử nghĩ tới một câu hỏi hóc búa hơn: *"Lấy Top 3 người chơi điểm cao nhất **trong mỗi khu vực** (`VN`, `SG`, `JP`)"*, hoặc *"Tính tổng điểm tích lũy theo từng ngày mà vẫn giữ nguyên từng dòng giao dịch chi tiết"*?

Nếu chỉ dùng `GROUP BY` và CTE thông thường, viết cho bài toán đó sẽ khá vòng vo. Công cụ sinh ra để giải những bài xếp hạng theo từng phân vùng chỉ trong vài dòng ngắn ngủi chính là **Window Functions** (`ROW_NUMBER()`, `RANK()`, `SUM() OVER (...)`). Anh em sang ngay bài tiếp theo để mở khóa vũ khí cực mạnh này nhé: [Window Functions trong SQL](/docs/sql/window-functions).
