---
title: "GROUP BY và các hàm tổng hợp trong SQL"
description: "Cách dùng COUNT, SUM, AVG, MIN, MAX kết hợp GROUP BY để thống kê dữ liệu trong SQL, phân biệt rõ WHERE lọc trước khi gom và HAVING lọc sau khi gom."
section: "Truy vấn cơ bản"
order: 5
tags: ["sql", "GROUP BY", "HAVING", "COUNT", "SUM", "AVG", "thống kê"]
---

Sớm muộn gì sếp hay game designer cũng sẽ nhắn cho bạn mấy câu hỏi kiểu: *"Hôm nay server VN có bao nhiêu trận đấu?"*, *"Tổng lượng gem người chơi tiêu trong tuần này là bao nhiêu?"*, hay *"Bang hội nào đang có điểm trung bình cao nhất?"*. Nếu kéo hết hàng trăm nghìn dòng về code backend rồi chạy vòng lặp cộng dồn thì vừa chậm vừa tốn RAM. SQL sinh ra bộ hàm tổng hợp (Aggregate Functions) và `GROUP BY` để giải quyết gọn chuyện này ngay tại tầng database.

Mình dùng bảng `match_logs` lưu lịch sử các trận đấu để minh họa xuyên suốt bài:

| id | player_id | region | hero_class | score | gold_earned |
|---|---|---|---|---|---|
| 1 | 101 | VN | Mage | 1800 | 120 |
| 2 | 102 | VN | Warrior | 2400 | 150 |
| 3 | 101 | VN | Mage | 2100 | NULL |
| 4 | 103 | SG | Archer | 3200 | 260 |
| 5 | 104 | SG | Mage | 1500 | 90 |
| 6 | 105 | JP | Warrior | 2900 | 210 |

## Năm hàm tổng hợp trụ cột: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`

Hàm tổng hợp nhận vào nhiều dòng và nén lại thành **một con số duy nhất**:

```sql
SELECT
    COUNT(*) AS tong_so_tran,
    COUNT(gold_earned) AS tran_co_thuong_vang,
    SUM(gold_earned) AS tong_vang,
    ROUND(AVG(score), 1) AS diem_trung_binh,
    MIN(score) AS diem_thap_nhat,
    MAX(score) AS diem_cao_nhat
FROM match_logs;
```

Để ý kỹ hai dòng đầu tiên ở trên nhé, đây là chi tiết cực hay bị hỏi khi phỏng vấn:

- **`COUNT(*)`** đếm **tất cả các dòng**, kể cả những dòng có cột bị `NULL`. Với bảng mẫu trên, `COUNT(*)` trả về `6`.
- **`COUNT(gold_earned)`** chỉ đếm những dòng mà `gold_earned` **không bị `NULL`**. Trận số 3 có `gold_earned` là `NULL` nên bị bỏ qua, kết quả chỉ là `5`.
- Tương tự, `SUM`, `AVG`, `MIN`, `MAX` đều **tự động bỏ qua giá trị `NULL`**. Nếu muốn tính trung bình mà coi `NULL` là `0`, bạn cần bọc thêm `COALESCE(gold_earned, 0)` bên trong: `AVG(COALESCE(gold_earned, 0))`.

Để đếm số lượng giá trị **không trùng nhau** (ví dụ có bao nhiêu người chơi riêng biệt đã tham gia đấu hôm nay), bạn kết hợp thêm `DISTINCT`:

```sql
SELECT COUNT(DISTINCT player_id) AS so_nguoi_choi_tham_gia
FROM match_logs;
-- Kết quả: 5 (vì player_id 101 chơi 2 trận chỉ được tính 1 lần)
```

## Gom nhóm dữ liệu bằng `GROUP BY`

Khi không có `GROUP BY`, các hàm tổng hợp tính trên cả bảng. Còn khi muốn tách thống kê theo từng khu vực (`region`) hoặc từng hệ nhân vật (`hero_class`), ta chỉ cần đặt cột phân loại vào sau `GROUP BY`:

```sql
SELECT
    region,
    COUNT(*) AS so_tran,
    SUM(gold_earned) AS tong_vang,
    MAX(score) AS ky_luc_diem
FROM match_logs
GROUP BY region
ORDER BY tong_vang DESC;
```

Hãy hình dung SQL thực hiện thao tác này giống như bạn chia một chồng bài thành 3 xấp riêng biệt (`VN`, `SG`, `JP`), rồi tính `COUNT`, `SUM`, `MAX` trên từng xấp một:

| region | so_tran | tong_vang | ky_luc_diem |
|---|---|---|---|
| SG | 2 | 350 | 3200 |
| VN | 3 | 270 | 2400 |
| JP | 1 | 210 | 2900 |

Bạn cũng có thể gom theo nhiều cột cùng lúc (ví dụ thống kê theo từng cặp `region` và `hero_class`):

```sql
SELECT
    region,
    hero_class,
    COUNT(*) AS so_tran,
    ROUND(AVG(score), 0) AS diem_tb
FROM match_logs
GROUP BY region, hero_class
ORDER BY region, diem_tb DESC;
```

> **Quy tắc vàng của `GROUP BY`:** mọi cột xuất hiện trong `SELECT` **bắt buộc** phải nằm trong một hàm tổng hợp (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`...) hoặc phải được liệt kê trong `GROUP BY`. Nếu bạn viết `SELECT region, player_id, COUNT(*) FROM match_logs GROUP BY region`, PostgreSQL sẽ báo lỗi ngay lập tức vì trong cùng một nhóm `VN` có nhiều `player_id` khác nhau, nó không biết lấy ai để hiển thị.

## Phân biệt `WHERE` và `HAVING`: lọc trước khi gom vs lọc sau khi gom

Đây là điểm mà rất nhiều bạn mới viết SQL hay nhầm lẫn và gặp lỗi `aggregate functions are not allowed in WHERE`.

Khác biệt cốt lõi chỉ nằm ở **thời điểm lọc**:

- **`WHERE`** chạy **trước `GROUP BY`**: lọc từng dòng thô ban đầu. Vì lúc này chưa gom nhóm nên bạn **không được** dùng `COUNT`, `SUM`, `AVG` bên trong `WHERE`.
- **`HAVING`** chạy **sau `GROUP BY`**: lọc trên **các nhóm đã được gom xong**. Nhờ vậy bạn thoải mái viết điều kiện theo kết quả của hàm tổng hợp.

Xem ví dụ kết hợp cả hai sẽ sáng rõ ngay lập tức. Bài toán: *tìm những khu vực có tổng điểm trung bình các trận hợp lệ (`score >= 1500`) đạt từ 2000 điểm trở lên, và khu vực đó phải có ít nhất 2 trận đấu*.

```sql
SELECT
    region,
    COUNT(*) AS so_tran_hop_le,
    ROUND(AVG(score), 1) AS diem_trung_binh
FROM match_logs
WHERE score >= 1500            -- Bước 1: loại các trận dưới 1500 điểm trước khi gom
GROUP BY region                -- Bước 2: gom các trận còn lại theo từng region
HAVING COUNT(*) >= 2           -- Bước 3: chỉ giữ những region có từ 2 trận trở lên
   AND AVG(score) >= 2000
ORDER BY diem_trung_binh DESC;
```

Nhìn theo đường đi của dữ liệu (thứ tự thực thi bên trong SQL), mọi thứ khớp nhau hoàn hảo:

1. `FROM` lấy dữ liệu từ bảng `match_logs`.
2. `WHERE` lọc bớt những dòng không đạt điều kiện ngay từ đầu (càng lọc sớm ở `WHERE` thì bước gom nhóm sau càng nhẹ và nhanh).
3. `GROUP BY` chia các dòng còn sống thành từng nhóm.
4. `HAVING` lọc tiếp các nhóm dựa trên số liệu tổng hợp (`COUNT`, `AVG`, `SUM`...).
5. `SELECT` chọn cột và tính toán kết quả cuối.
6. `ORDER BY` và `LIMIT` sắp xếp rồi cắt số dòng cần lấy.

### Mẹo hiệu năng nhỏ: đẩy điều kiện về `WHERE` bất cứ khi nào có thể

Giả sử bạn chỉ muốn thống kê hai khu vực `VN` và `SG`. Về mặt cú pháp, viết `HAVING region IN ('VN', 'SG')` vẫn chạy ra đúng kết quả, nhưng database phải mất công gom nhóm cả `JP`, `US`, `EU` rồi cuối cùng mới vứt đi. Đặt `WHERE region IN ('VN', 'SG')` ngay từ đầu giúp giảm lượng dữ liệu phải gom đi rất nhiều. Cứ nhớ gọn: **lọc theo cột gốc thì dùng `WHERE`, lọc theo kết quả tổng hợp (`COUNT`, `SUM`, `AVG`...) thì dùng `HAVING`**.

## Thử sức nhanh với một câu nhỏ

Với bảng `match_logs` ở đầu bài, nếu muốn tìm **những người chơi (`player_id`) đã chơi ít nhất 2 trận và có tổng vàng kiếm được lớn hơn 100**, câu truy vấn sẽ viết như thế nào?

<details>
<summary>Xem đáp án gợi ý</summary>

```sql
SELECT
    player_id,
    COUNT(*) AS so_tran,
    SUM(gold_earned) AS tong_vang
FROM match_logs
GROUP BY player_id
HAVING COUNT(*) >= 2
   AND SUM(gold_earned) > 100;
```

Trong bảng mẫu, `player_id = 101` có 2 trận với `gold_earned` là `120` và `NULL`. Vì `SUM` bỏ qua `NULL`, tổng vàng bằng `120 > 100`, nên `player_id = 101` sẽ được trả về.

</details>

Đến đây anh em đã xoay xở rất mượt trên một bảng đơn lẻ rồi. Nhưng sức mạnh thật sự của cơ sở dữ liệu quan hệ chỉ bùng nổ khi ta ghép nhiều bảng lại với nhau. Hẹn anh em ở bài tiếp theo: [JOIN: kết hợp nhiều bảng trong SQL](/docs/sql/join-ket-hop-nhieu-bang).
