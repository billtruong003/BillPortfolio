---
title: "Transaction, ACID và chống dupe vật phẩm với FOR UPDATE"
description: "Hiểu cơ chế Transaction (BEGIN, COMMIT, ROLLBACK), 4 tính chất ACID trong database và cách dùng SELECT ... FOR UPDATE để chống lỗi nhân bản vàng/vật phẩm (dupe bug) trong game."
section: "Thiết kế & Tối ưu"
order: 13
tags: ["transaction", "acid", "for update", "concurrency", "lock", "postgresql", "sql"]
---

Nếu từng chơi game online, chắc bạn không lạ gì những vụ "sập kinh tế server" chỉ sau một đêm vì người chơi tìm ra **dupe bug** (lỗi nhân bản vàng hoặc vật phẩm hiếm). Thú vị ở chỗ, phần lớn lỗi nhân bản trong game và lỗi trừ tiền sai trong app thanh toán đều không đến từ phép toán cộng trừ bị viết nhầm, mà đến từ việc **thiếu Transaction** hoặc **không khóa dòng dữ liệu khi có nhiều request chạy song song**.

## Chuyện gì xảy ra khi không có Transaction?

Giả sử người chơi A (`id = 1`, đang có `1000` vàng) chuyển `500` vàng cho người chơi B (`id = 2`, đang có `200` vàng). Code backend thực hiện hai câu SQL rời rạc:

```sql
UPDATE players SET gold = gold - 500 WHERE id = 1;
-- Giả sử ngay khoảnh khắc này server mất điện, rớt mạng, hoặc câu lệnh dưới gặp lỗi!
UPDATE players SET gold = gold + 500 WHERE id = 2;
```

Hậu quả: A bị trừ mất 500 vàng, còn B chẳng nhận được đồng nào. Tiền bốc hơi khỏi hệ thống!

**Transaction** (giao dịch) gom một chuỗi nhiều câu SQL thành **một khối thống nhất không thể tách rời**: hoặc tất cả cùng thành công, hoặc nếu có bất kỳ trục trặc nào ở giữa thì toàn bộ được hoàn tác như chưa từng xảy ra.

## `BEGIN`, `COMMIT` và `ROLLBACK`

Cách mở, chốt và hủy một Transaction trong PostgreSQL rất trực diện:

```sql
BEGIN;

UPDATE players SET gold = gold - 500 WHERE id = 1;
UPDATE players SET gold = gold + 500 WHERE id = 2;

INSERT INTO transfer_logs (from_player_id, to_player_id, amount)
VALUES (1, 2, 500);

COMMIT;
```

- **`BEGIN;`**: đánh dấu bắt đầu phiên giao dịch. Các thay đổi bên trong tạm thời chỉ có kết nối hiện tại nhìn thấy, chưa chốt hẳn ra ngoài.
- **`COMMIT;`**: xác nhận toàn bộ thay đổi là hợp lệ và ghi vĩnh viễn xuống database.
- **`ROLLBACK;`**: nếu logic kiểm tra phát hiện lỗi (ví dụ số dư không đủ, vật phẩm bị khóa giao dịch) hoặc kết nối bị đứt giữa chừng trước khi `COMMIT`, toàn bộ các lệnh `UPDATE`/`INSERT` trước đó bị hủy sạch, dữ liệu quay về trạng thái ban đầu.

Trong trường hợp Transaction dài và bạn chỉ muốn hoàn tác một bước phụ mà không hủy cả giao dịch lớn, SQL còn hỗ trợ `SAVEPOINT step_name;` và `ROLLBACK TO SAVEPOINT step_name;`.

## 4 tính chất ACID giải thích dễ hiểu

Mỗi khi nhắc tới Transaction trong cơ sở dữ liệu quan hệ, cụm từ **ACID** luôn đi kèm. Thay vì học thuộc lòng định nghĩa sách giáo khoa, bạn cứ gắn nó với chính ví dụ chuyển vàng ở trên:

1. **A - Atomicity (Tính nguyên tử):** "Tất cả hoặc không gì cả." Không bao giờ có chuyện trừ vàng của A thành công mà cộng vàng cho B bị bỏ dở.
2. **C - Consistency (Tính nhất quán):** Mọi ràng buộc dữ liệu (`CHECK (gold >= 0)`, `FOREIGN KEY`, `UNIQUE`) phải luôn đúng trước và sau khi Transaction kết thúc. Nếu lệnh trừ vàng làm số dư tụt xuống `-100` và vi phạm `CHECK (gold >= 0)`, database sẽ từ chối và buộc Transaction thất bại.
3. **I - Isolation (Tính cô lập):** Nhiều người chơi giao dịch cùng một tích tắc không được làm nhiễu dữ liệu của nhau. Transaction B không thể đọc thấy số dư "nửa vời" của Transaction A khi A chưa `COMMIT`.
4. **D - Durability (Tính bền vững):** Một khi database đã báo `COMMIT` thành công, dữ liệu đó được đảm bảo an toàn ngay cả khi 1 giây sau trung tâm dữ liệu mất điện đột ngột (PostgreSQL làm được điều này nhờ ghi nhật ký **WAL - Write-Ahead Log** xuống ổ đĩa trước).

## Cơn ác mộng Race Condition và Dupe Bug

Có `BEGIN ... COMMIT` rồi liệu đã miễn nhiễm với dupe bug chưa? **Chưa đâu!**

Hãy xem kịch bản kinh điển khi một người chơi tinh quái dùng tool gửi **2 request chuyển 800 vàng cùng lúc** trong khi tài khoản chỉ có `1000` vàng (mức cô lập mặc định `READ COMMITTED` của PostgreSQL):

```text
Thời điểm | Request 1 (chuyển 800 vàng)           | Request 2 (chuyển 800 vàng)
----------+---------------------------------------+---------------------------------------
t1        | BEGIN;                                | BEGIN;
t2        | SELECT gold FROM players WHERE id=1;  |
          | -> Thấy 1000 >= 800 (Hợp lệ!)         |
t3        |                                       | SELECT gold FROM players WHERE id=1;
          |                                       | -> Cũng thấy 1000 >= 800 (Hợp lệ!)
t4        | UPDATE players SET gold=200 WHERE id=1|
t5        | UPDATE players SET gold=gold+800 id=2 |
t6        | COMMIT;                               |
t7        |                                       | UPDATE players SET gold=200 WHERE id=1
t8        |                                       | UPDATE players SET gold=gold+800 id=2
t9        |                                       | COMMIT;
```

Nhìn kết quả sau `t9` mà rùng mình: A từ `1000` vàng chỉ mất `800` vàng (còn `200`), nhưng B lại nhận được tới **`1600` vàng**! Tổng lượng tiền trong game tự nhiên tăng thêm 800 vàng từ không khí. Đây chính là lỗi **Lost Update / Race Condition** sinh ra dupe bug.

## Chặn đứng dupe bug bằng `SELECT ... FOR UPDATE`

Để hai request không đọc cùng một số dư cũ rồi đè lên nhau, ta cần **khóa dòng (Row-Level Lock)** ngay lúc đọc bằng cú pháp `SELECT ... FOR UPDATE`:

```sql
BEGIN;

-- Khóa độc quyền dòng của người gửi cho tới khi COMMIT hoặc ROLLBACK
SELECT gold
FROM players
WHERE id = 1
FOR UPDATE;

-- Tại bước này trong code backend kiểm tra: nếu gold < 800 thì ROLLBACK ngay!
-- Nếu đủ tiền mới đi tiếp:
UPDATE players SET gold = gold - 800 WHERE id = 1;
UPDATE players SET gold = gold + 800 WHERE id = 2;

COMMIT;
```

Chuyện gì xảy ra khi 2 request ập tới cùng lúc lần này?

1. Request 1 chạy `SELECT ... FOR UPDATE` trên `id = 1` trước và **giữ khóa** dòng đó.
2. Request 2 cũng chạy `SELECT ... FOR UPDATE` trên `id = 1`, nhưng thấy dòng đang bị khóa nên **phải đứng xếp hàng chờ**.
3. Request 1 trừ còn `200` vàng, cộng cho B rồi `COMMIT` -> **nhả khóa**.
4. Lúc này Request 2 mới được đọc dòng mới nhất: `gold` giờ chỉ còn `200 < 800` -> báo lỗi "Không đủ vàng" và `ROLLBACK` sạch sẽ!

### Cách viết gọn hơn nữa cho bài toán trừ số dư đơn giản

Nếu nghiệp vụ chỉ cần trừ tiền và không cần nhiều bước kiểm tra phức tạp ở giữa, bạn có thể đẩy luôn điều kiện kiểm tra vào chính câu `UPDATE` (Atomic Conditional Update):

```sql
BEGIN;

UPDATE players
SET gold = gold - 800
WHERE id = 1 AND gold >= 800
RETURNING gold;
-- Nếu trả về 0 dòng -> không đủ tiền -> ROLLBACK ngay!

UPDATE players
SET gold = gold + 800
WHERE id = 2;

COMMIT;
```

Câu `UPDATE` tự bản thân nó đã lấy khóa dòng trên `id = 1`, và trên PostgreSQL nó luôn đánh giá lại mệnh đề `WHERE gold >= 800` trên phiên bản dữ liệu mới nhất sau khi chờ khóa mở. Kết hợp thêm ràng buộc `CHECK (gold >= 0)` ngay trong schema bảng `players` sẽ tạo thành hai lớp giáp bảo vệ cực kỳ chắc chắn.

## Hai lưu ý sống còn khi dùng Lock và Transaction

### 1. Phòng tránh Deadlock bằng thứ tự khóa cố định

Giả sử A chuyển tiền cho B đúng lúc B cũng đang chuyển tiền cho A:
- Transaction 1 khóa A, rồi chờ khóa B.
- Transaction 2 khóa B, rồi chờ khóa A.

Cả hai đứng nhìn nhau mãi mãi, gọi là **Deadlock** (PostgreSQL sẽ phát hiện sau khoảng 1 giây và chủ động hủy một trong hai Transaction). Cách phòng cực kỳ đơn giản: **luôn khóa các dòng theo một thứ tự cố định**, ví dụ theo `id` tăng dần:

```sql
-- Luôn khóa cả 2 người chơi theo thứ tự id tăng dần trước khi giao dịch
SELECT id, gold
FROM players
WHERE id IN (1, 2)
ORDER BY id ASC
FOR UPDATE;
```

Vì cả hai Transaction đều xin khóa `id = 1` trước rồi mới tới `id = 2`, vòng tròn chờ nhau không bao giờ có thể hình thành.

### 2. Giữ Transaction ngắn hết mức có thể

> **Nguyên tắc vàng trên Production:** Tuyệt đối không bao giờ gọi HTTP API bên ngoài (như gửi email, gọi cổng thanh toán, gọi webhook Discord) ở giữa lúc đang mở `BEGIN ... FOR UPDATE`. Nếu API ngoài chậm 10 giây, bạn đang giữ khóa dòng database suốt 10 giây, khiến hàng trăm request khác tắc nghẽn dây chuyền và cạn sạch connection pool.

Hãy chuẩn bị đủ dữ liệu đầu vào trước, mở Transaction thật nhanh để kiểm tra và ghi database, `COMMIT` xong xuôi rồi mới gửi thông báo hay gọi dịch vụ bên ngoài.
