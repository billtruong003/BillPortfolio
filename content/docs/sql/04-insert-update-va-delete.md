---
title: "INSERT, UPDATE và DELETE an toàn trong SQL"
description: "Cách thêm, sửa, xóa dữ liệu trong SQL với INSERT, UPDATE, DELETE, tận dụng RETURNING và ON CONFLICT (Upsert), cùng quy tắc sống còn kiểm tra WHERE bằng SELECT trước khi sửa xóa."
section: "Truy vấn cơ bản"
order: 4
tags: ["sql", "INSERT", "UPDATE", "DELETE", "RETURNING", "upsert", "ON CONFLICT"]
---

Đọc dữ liệu bằng `SELECT` thì sai cú pháp hay sai điều kiện cùng lắm chỉ in ra nhầm kết quả rồi sửa lại. Còn một khi đã đụng tới `INSERT`, `UPDATE` và `DELETE`, bạn đang ghi trực tiếp lên dữ liệu thật của người dùng. Một giây quên mệnh đề `WHERE` trong câu `DELETE` là câu chuyện kinh điển khiến bao anh em dev lạnh sống lưng.

Bài này mình không chỉ hướng dẫn cú pháp thêm, sửa, xóa mà còn chia sẻ những tính năng cực tiện của PostgreSQL/SQLite (`RETURNING`, `ON CONFLICT`) và thói quen tự vệ bắt buộc phải rèn từ ngày đầu.

## `INSERT`: thêm một hoặc nhiều dòng dữ liệu

Cách viết chuẩn và an toàn nhất là luôn liệt kê rõ tên các cột muốn chèn, ngay cả khi bạn chèn gần đủ mọi cột của bảng:

```sql
INSERT INTO players (username, region, level, score)
VALUES ('bill_dev', 'VN', 42, 12500);
```

Vì sao không nên bỏ qua danh sách cột (`INSERT INTO players VALUES (...)`)? Bởi chỉ cần sau này bảng được thêm một cột mới ở giữa hoặc đổi thứ tự cột, câu lệnh bỏ danh sách cột sẽ gãy ngay lập tức hoặc nhét nhầm giá trị sang cột khác.

Khi cần nạp nhiều dòng một lúc (ví dụ nạp danh sách vật phẩm khởi đầu cho game), bạn gom chung trong một câu `INSERT` duy nhất để giảm số lần giao tiếp tới database:

```sql
INSERT INTO items (name, price_gold, is_tradable)
VALUES
    ('Bình máu nhỏ', 50, TRUE),
    ('Kiếm gỗ tập sự', 120, TRUE),
    ('Huy hiệu tân thủ', 0, FALSE);
```

### Tận dụng `RETURNING` để đỡ tốn thêm một câu `SELECT`

Sau khi thêm một người chơi mới, ứng dụng thường cần biết ngay cái `id` tự tăng mà database vừa cấp để trả về cho frontend. Thay vì gọi `INSERT` xong lại chạy thêm một câu `SELECT`, PostgreSQL (và SQLite từ bản 3.35+) hỗ trợ **`RETURNING`**:

```sql
INSERT INTO players (username, region)
VALUES ('nam_knight', 'VN')
RETURNING id, username, created_at;
```

Database vừa chèn dòng mới vừa trả thẳng `id`, `username`, `created_at` về trong đúng một chuyến đi mạng. `RETURNING` dùng được cho cả `UPDATE` và `DELETE` nữa nhé!

## `ON CONFLICT` (Upsert): chưa có thì thêm, có rồi thì cập nhật

Một tình huống gặp như cơm bữa trong làm game: người chơi nhặt được 5 bình máu. Nếu trong túi đồ (`inventory`) của họ chưa có món này thì ta `INSERT` dòng mới với số lượng 5; còn nếu đã có sẵn 3 bình rồi thì ta `UPDATE` cộng dồn thành 8.

Thay vì viết hai câu lệnh rời rạc dễ dính lỗi tranh chấp đồng thời (race condition), SQL hỗ trợ **Upsert** bằng `ON CONFLICT`:

```sql
-- Giả sử bảng inventory có ràng buộc duy nhất trên cặp (player_id, item_id)
INSERT INTO inventory (player_id, item_id, quantity)
VALUES (1, 101, 5)
ON CONFLICT (player_id, item_id)
DO UPDATE SET
    quantity = inventory.quantity + EXCLUDED.quantity
RETURNING player_id, item_id, quantity;
```

Từ khóa `EXCLUDED` đại diện cho dòng dữ liệu bạn vừa định chèn vào (`quantity = 5`), còn `inventory.quantity` là số lượng đang có sẵn trong bảng. Chỉ trong một câu lệnh duy nhất, thao tác cộng dồn trở nên gọn gàng và an toàn tuyệt đối khi nhiều yêu cầu đổ vào cùng lúc.

Nếu gặp trùng mà bạn chỉ muốn bỏ qua không báo lỗi (ví dụ nhập danh sách thành tựu đã mở khóa), dùng `DO NOTHING`:

```sql
INSERT INTO player_achievements (player_id, achievement_code)
VALUES (1, 'FIRST_BOSS_KILL')
ON CONFLICT (player_id, achievement_code) DO NOTHING;
```

## `UPDATE`: cập nhật bản ghi hiện có

Cú pháp `UPDATE` gồm tên bảng, danh sách cột muốn đổi sau `SET`, và điều kiện lọc sau `WHERE`:

```sql
UPDATE players
SET
    level = level + 1,
    score = score + 500
WHERE id = 1
RETURNING id, username, level, score;
```

Chú ý là bạn hoàn toàn có thể tính giá trị mới dựa trên chính giá trị cũ của cột (`level = level + 1`). Cách làm này tốt hơn rất nhiều so với việc đọc `level = 42` lên code C#/Node.js, cộng 1 thành `43` rồi ghi đè `SET level = 43`, vì nó tránh được tình trạng hai trận đấu kết thúc cùng lúc ghi đè mất điểm của nhau.

## `DELETE`: xóa dòng dữ liệu

Cú pháp xóa dòng cũng đơn giản không kém:

```sql
DELETE FROM players
WHERE is_banned = TRUE
  AND last_login_at < NOW() - INTERVAL '180 days'
RETURNING id, username;
```

Nếu bạn cần làm trống toàn bộ một bảng tạm (như bảng log nháp trên môi trường dev), `TRUNCATE TABLE temp_logs;` sẽ nhanh hơn `DELETE FROM temp_logs;` rất nhiều vì nó dọn nguyên trang lưu trữ thay vì duyệt xóa từng dòng một. Nhưng nhớ là `TRUNCATE` không có `WHERE` đâu nhé, quét phát là bay trắng cả bảng.

## Quy tắc sống còn: luôn chạy `SELECT` kiểm tra `WHERE` trước!

Cả `UPDATE` lẫn `DELETE` đều có chung một cái bẫy chết người: **nếu bạn quên mệnh đề `WHERE` (hoặc viết sai điều kiện `WHERE`), database sẽ vui vẻ áp dụng lệnh đó lên toàn bộ bảng mà không hỏi lại một câu nào**.

```sql
-- Ác mộng kinh điển: quên WHERE, toàn bộ người chơi biến thành level 1!
UPDATE players
SET level = 1;
```

Để biến việc "xóa nhầm dữ liệu thật" thành chuyện gần như không thể xảy ra, mình luôn ép bản thân tuân thủ quy trình 3 bước khi chạy tay trên database:

1. **Viết `SELECT` trước với đúng mệnh đề `WHERE` dự định dùng**, kiểm tra số lượng dòng trả về và ngó kỹ xem có đúng mấy bản ghi mình muốn đụng tới không:

```sql
SELECT id, username, score
FROM players
WHERE region = 'VN' AND score < 100;
```

2. **Chỉ thay phần đầu `SELECT ...` bằng `UPDATE ... SET ...` hoặc `DELETE`**, giữ nguyên y xì phần `FROM` và `WHERE` vừa kiểm chứng.
3. **Bọc trong `BEGIN` ... `ROLLBACK` / `COMMIT`** khi thao tác trên dữ liệu quan trọng:

```sql
BEGIN;

DELETE FROM players
WHERE region = 'VN' AND score < 100
RETURNING id, username;

-- Kiểm tra kỹ danh sách dòng vừa xóa hiện ra trên màn hình:
-- Nếu thấy sai -> chạy: ROLLBACK;
-- Nếu chắc chắn đúng 100% -> chạy: COMMIT;
```

> **Ghi nhớ thêm về "Xóa mềm" (Soft Delete):** trong các hệ thống thật, dữ liệu nhạy cảm như tài khoản người chơi, đơn hàng hay lịch sử nạp gem rất ít khi bị xóa cứng bằng `DELETE`. Thay vào đó, người ta thường thêm cột `deleted_at TIMESTAMPTZ` và chạy `UPDATE players SET deleted_at = NOW() WHERE id = 1;`. Lỡ có khiếu nại hoặc cần khôi phục tài khoản thì mọi dữ liệu vẫn còn nguyên vẹn.

Thế là anh em đã nắm trọn bộ tứ CRUD (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) rồi đó. Bước tiếp theo, ta sẽ học cách biến hàng nghìn dòng dữ liệu thô thành những con số thống kê đắt giá như tổng doanh thu theo ngày hay điểm trung bình từng bang hội trong bài [GROUP BY và các hàm tổng hợp](/docs/sql/group-by-va-ham-tong-hop).
