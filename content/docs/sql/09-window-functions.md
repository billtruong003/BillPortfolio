---
title: "Window Functions trong SQL: xếp hạng và tính tích lũy"
description: "Làm chủ Window Functions trong PostgreSQL và SQLite với OVER, PARTITION BY, ROW_NUMBER, RANK, DENSE_RANK, LAG, LEAD và tổng tích lũy cho bảng xếp hạng game."
section: "Truy vấn nâng cao"
order: 9
tags: ["window functions", "over", "partition by", "rank", "lag", "sql"]
---

Trước đây khi dùng `GROUP BY`, chắc bạn từng gặp một tình huống khá khó chịu: bạn muốn tính điểm trung bình của từng máy chủ, nhưng lại vẫn muốn giữ nguyên từng dòng thông tin của mỗi người chơi để hiển thị lên màn hình. Hễ thêm `GROUP BY server_id`, toàn bộ các dòng bị gom lại thành một dòng duy nhất cho mỗi máy chủ, mất sạch chi tiết từng nhân vật.

**Window Functions** (hàm cửa sổ) sinh ra để giải quyết đúng bài toán đó. Nó tính toán trên một tập hợp các dòng có liên quan (gọi là một "cửa sổ") nhưng **không gộp dòng lại**. Số dòng trả về vẫn giữ nguyên, chỉ có thêm cột kết quả tính toán đi kèm.

## Cấu trúc cốt lõi của `OVER (...)`

Điểm nhận diện của mọi Window Function là mệnh đề `OVER (...)`. Bên trong cặp ngoặc tròn này thường có hai thành phần chính:

- `PARTITION BY`: chia bảng thành từng nhóm nhỏ độc lập (giống `GROUP BY`, nhưng không thu gọn dòng). Nếu bỏ trống, cả bảng được coi là một cửa sổ duy nhất.
- `ORDER BY`: sắp xếp thứ tự các dòng bên trong từng cửa sổ đó.

Giả sử chúng ta có bảng điểm xếp hạng của một tựa game đối kháng:

```sql
CREATE TABLE match_scores (
    id          INT PRIMARY KEY,
    player_name TEXT NOT NULL,
    server_id   TEXT NOT NULL,
    score       INT NOT NULL,
    played_at   TIMESTAMP NOT NULL
);

INSERT INTO match_scores VALUES
(1, 'MinhKiem',  'VN', 2450, '2026-04-01 19:00:00'),
(2, 'LinhPhap',  'VN', 2450, '2026-04-01 19:15:00'),
(3, 'BaoTank',   'VN', 2100, '2026-04-01 19:30:00'),
(4, 'KhaiSat',   'VN', 1980, '2026-04-01 20:00:00'),
(5, 'SoraBlade', 'JP', 2600, '2026-04-01 18:45:00'),
(6, 'KenjiRun',  'JP', 2300, '2026-04-01 19:10:00');
```

## Xếp hạng chuẩn chỉnh: `ROW_NUMBER`, `RANK` và `DENSE_RANK`

Làm bảng xếp hạng (leaderboard) là kịch bản kinh điển nhất của Window Functions. SQL cung cấp ba hàm đánh số thứ hạng rất dễ nhầm nhau khi có hai người chơi **bằng điểm**:

```sql
SELECT
    server_id,
    player_name,
    score,
    ROW_NUMBER() OVER (PARTITION BY server_id ORDER BY score DESC) AS row_num,
    RANK()       OVER (PARTITION BY server_id ORDER BY score DESC) AS rank_pos,
    DENSE_RANK() OVER (PARTITION BY server_id ORDER BY score DESC) AS dense_pos
FROM match_scores
WHERE server_id = 'VN';
```

Kết quả trả về cho máy chủ `VN`:

| player_name | score | row_num | rank_pos | dense_pos |
|---|---|---|---|---|
| MinhKiem | 2450 | 1 | 1 | 1 |
| LinhPhap | 2450 | 2 | 1 | 1 |
| BaoTank | 2100 | 3 | 3 | 2 |
| KhaiSat | 1980 | 4 | 4 | 3 |

Nhìn bảng trên là thấy ngay sự khác biệt giữa ba hàm:

- **`ROW_NUMBER()`**: đánh số liên tục `1, 2, 3, 4` bất chấp điểm có bằng nhau hay không. Rất tiện khi bạn cần phân trang (pagination) hoặc chỉ lấy đúng 1 bản ghi duy nhất cho mỗi nhóm. Nếu muốn thứ tự khi đồng điểm luôn ổn định, hãy thêm tiêu chí phụ như `ORDER BY score DESC, played_at ASC` (ai đạt điểm trước đứng trên).
- **`RANK()`**: đồng hạng thì cùng số, nhưng **nhảy cóc** vị trí kế tiếp (`1, 1, 3, 4`), đúng kiểu trao huy chương Olympic.
- **`DENSE_RANK()`**: đồng hạng cùng số và **không nhảy cóc** (`1, 1, 2, 3`). Rất hợp khi trao thưởng kiểu "Top 3 mức điểm cao nhất của mùa".

### Lấy Top N mỗi nhóm với CTE

Một lỗi rất nhiều người mới gặp là viết thẳng `WHERE ROW_NUMBER() OVER (...) <= 3`. Database sẽ báo lỗi ngay vì mệnh đề `WHERE` luôn chạy **trước** khi Window Function được tính.

Cách làm chuẩn và sạch nhất là gói truy vấn tính hạng vào một CTE (`WITH`), rồi lọc ở truy vấn ngoài:

```sql
WITH ranked_players AS (
    SELECT
        server_id,
        player_name,
        score,
        DENSE_RANK() OVER (
            PARTITION BY server_id
            ORDER BY score DESC, played_at ASC
        ) AS server_rank
    FROM match_scores
)
SELECT server_id, server_rank, player_name, score
FROM ranked_players
WHERE server_rank <= 2
ORDER BY server_id, server_rank;
```

## So sánh dòng trước và dòng sau với `LAG()` và `LEAD()`

Khi làm hệ thống thống kê lịch sử đấu hoặc theo dõi doanh thu nạp thẻ theo ngày, bạn sẽ thường xuyên cần so sánh dòng hiện tại với dòng liền trước hoặc liền sau nó mà không phải tự `JOIN` bảng với chính nó (vừa dài vừa chậm).

- `LAG(col, offset, default)`: nhìn **lùi** về dòng trước đó `offset` bước (mặc định là `1`).
- `LEAD(col, offset, default)`: nhìn **tới** dòng phía sau `offset` bước.

Ví dụ: tính lượng điểm MMR thay đổi của mỗi người chơi sau từng trận đấu:

```sql
SELECT
    player_id,
    played_at,
    mmr_after,
    LAG(mmr_after) OVER (
        PARTITION BY player_id
        ORDER BY played_at ASC
    ) AS prev_mmr,
    mmr_after - COALESCE(
        LAG(mmr_after) OVER (
            PARTITION BY player_id
            ORDER BY played_at ASC
        ),
        mmr_after
    ) AS mmr_change
FROM player_mmr_logs
ORDER BY player_id, played_at;
```

Ở trận đầu tiên của người chơi, không có dòng phía trước nên `LAG()` trả về `NULL`. Nhờ bọc thêm `COALESCE`, độ chênh lệch của trận đầu được hiển thị gọn gàng là `0` thay vì `NULL`.

Tương tự, `LEAD(played_at)` rất hữu ích khi bạn muốn đo khoảng thời gian nghỉ giữa hai lần đăng nhập liên tiếp của người chơi để phát hiện hành vi bỏ game (churn).

## Tổng tích lũy và trung bình trượt với `SUM() OVER (...)`

Các hàm tổng hợp quen thuộc như `SUM()`, `AVG()`, `COUNT()`, `MIN()`, `MAX()` đều có thể biến thành Window Function chỉ bằng cách gắn thêm `OVER (...)` phía sau.

Ví dụ kinh điển là tính **tổng vàng tích lũy** (running total) theo thời gian của từng nhân vật từ bảng nhật ký biến động số dư:

```sql
SELECT
    player_id,
    created_at,
    gold_delta,
    SUM(gold_delta) OVER (
        PARTITION BY player_id
        ORDER BY created_at ASC, id ASC
    ) AS running_balance
FROM gold_ledger
ORDER BY player_id, created_at, id;
```

> **Lưu ý nhỏ về khung cửa sổ (Window Frame):** Khi có `ORDER BY` bên trong `SUM() OVER (...)`, SQL mặc định cộng dồn từ dòng đầu tiên của partition tới dòng hiện tại. Nếu có nhiều giao dịch cùng mốc `created_at` chính xác tới từng giây, mặc định `RANGE BETWEEN` sẽ gộp cả nhóm cùng thời điểm đó lại một lượt. Thêm khóa phụ duy nhất như `id ASC` hoặc chỉ định rõ `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` sẽ giúp số dư cộng dồn từng dòng một cách dứt khoát.

Bạn cũng có thể tính **trung bình sát thương 3 trận gần nhất** (moving average) bằng cách giới hạn khung cửa sổ bằng `ROWS BETWEEN`:

```sql
SELECT
    player_id,
    match_id,
    damage_dealt,
    ROUND(
        AVG(damage_dealt) OVER (
            PARTITION BY player_id
            ORDER BY match_id ASC
            ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
        ),
        1
    ) AS avg_last_3_matches
FROM match_participants;
```

## Tận dụng mệnh đề `WINDOW` cho câu SQL bớt lặp

Nếu trong cùng một câu `SELECT` bạn phải viết lại cùng một cụm `OVER (PARTITION BY player_id ORDER BY played_at)` ba bốn lần, PostgreSQL và SQLite bản mới đều cho phép đặt tên cửa sổ bằng mệnh đề `WINDOW` ở cuối câu truy vấn:

```sql
SELECT
    player_id,
    played_at,
    score,
    ROW_NUMBER() OVER player_timeline AS match_no,
    LAG(score)   OVER player_timeline AS prev_score,
    SUM(score)   OVER player_timeline AS cumulative_score
FROM match_scores
WINDOW player_timeline AS (
    PARTITION BY player_id
    ORDER BY played_at ASC
);
```

Viết thế này vừa ngắn gọn, vừa tránh cảnh sửa tiêu chí sắp xếp ở một cột rồi quên sửa ở các cột còn lại.

## Thực hành nhanh

Cho bảng `daily_revenue(day DATE, region TEXT, amount INT)`. Hãy viết câu SQL trả về từng ngày của từng khu vực gồm: doanh thu ngày đó, doanh thu ngày liền trước cùng khu vực (`prev_day_amount`), và tổng doanh thu cộng dồn từ đầu tháng tới ngày đó (`running_total`).

<details>
<summary>Xem đáp án gợi ý</summary>

```sql
SELECT
    region,
    day,
    amount,
    LAG(amount, 1, 0) OVER w AS prev_day_amount,
    SUM(amount)       OVER (
        PARTITION BY region
        ORDER BY day ASC
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total
FROM daily_revenue
WINDOW w AS (PARTITION BY region ORDER BY day ASC)
ORDER BY region, day;
```

</details>
