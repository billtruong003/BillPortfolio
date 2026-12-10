---
title: "Tạo bảng và chọn kiểu dữ liệu chuẩn trong SQL"
description: "Cách dùng CREATE TABLE trong PostgreSQL và SQLite, chọn đúng INT, BIGINT, TEXT, VARCHAR, NUMERIC cho tiền tệ và gem, BOOLEAN và TIMESTAMPTZ."
section: "Nền tảng"
order: 2
tags: ["sql", "CREATE TABLE", "kiểu dữ liệu", "NUMERIC", "TIMESTAMPTZ", "postgresql"]
---

Bước đầu tiên trước khi lưu được bất kỳ dòng dữ liệu nào vào database là dựng khung bảng bằng câu lệnh `CREATE TABLE`. Nghe thì có vẻ chỉ là khai báo mấy cái tên cột, nhưng chọn sai kiểu dữ liệu ngay từ ngày đầu thường để lại hậu quả cực kỳ khó chịu về sau: tiền trong ví lệch vài xu, giờ sự kiện bị sai lệch theo múi giờ máy chủ, hay mã đơn hàng tràn số giữa lúc game đang đông người chơi.

Bài này mình sẽ đi thẳng vào những kiểu dữ liệu anh em sẽ dùng tới 95% thời gian khi thiết kế bảng cho backend và game.

## Cú pháp `CREATE TABLE` qua ví dụ thực tế

Giả sử ta đang dựng một bảng `players` để lưu hồ sơ người chơi cho game online, gồm mã định danh, tên đăng nhập, điểm kinh nghiệm, số dư kim cương (gem), trạng thái kích hoạt và thời điểm tạo tài khoản:

```sql
CREATE TABLE players (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username    VARCHAR(32) NOT NULL,
    bio         TEXT,
    exp_points  BIGINT NOT NULL DEFAULT 0,
    gem_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    is_banned   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Mỗi dòng bên trong cặp ngoặc tròn là một cột theo mẫu: `<tên_cột> <kiểu_dữ_liệu> [ràng_buộc]`. (Các ràng buộc như `PRIMARY KEY`, `NOT NULL`, `DEFAULT` mình sẽ đào kỹ hơn ở bài khóa và ràng buộc, hôm nay anh em cứ tập trung nắm vững từng kiểu dữ liệu trước).

> **Lưu ý nếu dùng SQLite:** SQLite quản lý kiểu dữ liệu thoáng hơn PostgreSQL rất nhiều (chỉ có 5 lớp lưu trữ gốc là `INTEGER`, `REAL`, `TEXT`, `BLOB`, `NULL`). Trong SQLite, dòng `id` tự tăng thường viết là `id INTEGER PRIMARY KEY AUTOINCREMENT`, còn `TIMESTAMPTZ` sẽ lưu dưới dạng chuỗi ISO-8601 (`TEXT`) hoặc số nguyên Unix timestamp (`INTEGER`).

## Nhóm số nguyên: `INT` hay `BIGINT`?

Số nguyên dùng cho những thứ đếm được và không có phần thập phân: ID bản ghi, cấp độ (`level`), số lượng vật phẩm trong túi đồ, điểm số trận đấu.

- **`SMALLINT` (2 byte):** từ `-32,768` đến `32,767`. Hợp với các giá trị nhỏ chắc chắn không lớn, như cấp độ nhân vật tối đa 999 hoặc mã khu vực.
- **`INT` / `INTEGER` (4 byte):** khoảng `-2.1` tỷ đến `+2.1` tỷ. Đủ dùng cho đa số bộ đếm như `hp`, `quantity`, `score`.
- **`BIGINT` (8 byte):** lên tới khoảng `9.2 × 10^18`.

Kinh nghiệm thực chiến của mình: với cột **khóa chính `id`** của các bảng sinh dữ liệu liên tục (như `match_logs`, `transactions`, `chat_messages`), anh em cứ mạnh dạn chọn **`BIGINT`** ngay từ đầu. Chênh lệch dung lượng trên ổ cứng hiện nay gần như không đáng kể, nhưng nó giúp bạn không bao giờ rơi vào cảnh nửa đêm server sập vì ID chạm trần 2.1 tỷ.

## Nhóm chuỗi văn bản: `TEXT` vs `VARCHAR(n)`

Đây là câu hỏi người mới hay phân vân nhất khi làm việc với PostgreSQL:

- **`VARCHAR(n)`:** chuỗi có độ dài thay đổi nhưng bị giới hạn tối đa `n` ký tự. Ví dụ `VARCHAR(32)` cho `username` sẽ báo lỗi ngay nếu có ai cố chèn tên dài 50 ký tự.
- **`TEXT`:** chuỗi không đặt giới hạn độ dài cứng (trong PostgreSQL chứa tối đa tới ~1 GB). Hợp với mô tả vật phẩm, nội dung bài viết, tiểu sử người chơi.

Một sự thật thú vị ít người để ý: **trong PostgreSQL, `TEXT` và `VARCHAR(n)` có tốc độ đọc ghi và cách lưu trữ bên dưới hoàn toàn giống nhau**. `VARCHAR(n)` thực chất chỉ là `TEXT` gắn thêm một bước kiểm tra độ dài. Nếu bạn không có lý do nghiệp vụ rõ ràng để ép độ dài (như mã quốc gia 2 ký tự `VN`, `SG` hay tên người dùng tối đa 32 ký tự), dùng thẳng `TEXT` vừa gọn vừa đỡ phải chạy `ALTER TABLE` nới giới hạn sau này.

## Nhóm số thập phân: vì sao tiền tệ và gem tuyệt đối KHÔNG dùng `FLOAT`?

Trong SQL có hai nhóm số thập phân:

1. **Số dấu phẩy động nhị phân (`REAL`, `DOUBLE PRECISION`, `FLOAT`):** tính toán rất nhanh, tốn ít bộ nhớ, nhưng lưu dưới dạng gần đúng theo chuẩn IEEE 754.
2. **Số thập phân chính xác (`NUMERIC(p, s)` hoặc `DECIMAL(p, s)`):** lưu chính xác từng chữ số thập phân, trong đó `p` là tổng số chữ số và `s` là số chữ số sau dấu phẩy. Ví dụ `NUMERIC(12, 2)` lưu được số có tối đa 12 chữ số với 2 số lẻ (tối đa `9,999,999,999.99`).

Hãy thử chạy một phép tính cực đơn giản trong PostgreSQL để thấy vì sao dùng `FLOAT` cho tiền là tự đào hố chôn mình:

```sql
SELECT
    (0.1::DOUBLE PRECISION + 0.2::DOUBLE PRECISION) AS dung_float,
    (0.1::NUMERIC + 0.2::NUMERIC) AS dung_numeric;
```

Kết quả trả ra:

| dung_float | dung_numeric |
|---|---|
| `0.30000000000000004` | `0.3` |

Tưởng tượng shop trong game bán một gói vật phẩm giá `0.3` USD, người chơi nạp hai lần `0.1` và `0.2`, xong backend đem đi so sánh `balance = 0.3` bằng `FLOAT`. Kết quả so sánh ra `FALSE` vì dư ra cái đuôi `0000000000000004`! Lỗi này lúc test nhanh rất dễ lọt, tới lúc chạy thật cộng dồn hàng nghìn giao dịch mới lộ ra thì đối soát kế toán đau đầu vô cùng.

Quy tắc nhớ nhanh:
- **Dùng `FLOAT` / `DOUBLE PRECISION`** cho tọa độ 3D trong game, tỉ lệ rơi đồ (`drop_rate`), chỉ số vật lý hoặc thống kê khoa học chấp nhận sai số siêu nhỏ.
- **Dùng `NUMERIC(p, s)`** (hoặc lưu đơn vị nhỏ nhất bằng **`BIGINT`**, ví dụ lưu 10000 xu/cent thay vì 100.00 đô) cho mọi thứ liên quan tới **tiền mặt, giá sản phẩm, hóa đơn, gem, thuế và chiết khấu**.

## `BOOLEAN`: đúng hoặc sai, đừng biến thành số `0` và `1`

Với các trạng thái bật/tắt như `is_banned`, `is_verified`, `has_claimed_reward`, PostgreSQL hỗ trợ kiểu `BOOLEAN` chuẩn với các giá trị `TRUE`, `FALSE` (và `NULL` nếu không gắn `NOT NULL`).

```sql
CREATE TABLE items (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        TEXT NOT NULL,
    price_gold  BIGINT NOT NULL,
    is_tradable BOOLEAN NOT NULL DEFAULT TRUE
);
```

Mẹo đặt tên cột boolean cho dễ đọc: hãy luôn bắt đầu bằng tiền tố như `is_`, `has_`, `can_` (`is_active`, `has_battle_pass`). Khi viết câu lọc `WHERE is_tradable` hay `WHERE NOT is_banned`, code SQL đọc mượt như câu văn. (Trong SQLite không có kiểu `BOOLEAN` riêng nên nó sẽ lưu thành `0` và `1` dưới lớp `INTEGER`, nhưng từ SQLite 3.23 trở đi anh em vẫn gõ chữ `TRUE`/`FALSE` thoải mái).

## `TIMESTAMPTZ`: cứu tinh của bài toán múi giờ

Khi lưu mốc thời gian như `created_at`, `last_login_at`, `event_ends_at`, PostgreSQL cho bạn hai lựa chọn gần giống tên nhau: `TIMESTAMP` (không có múi giờ) và `TIMESTAMPTZ` (viết tắt của `TIMESTAMP WITH TIME ZONE`).

Đừng để tên gọi đánh lừa: `TIMESTAMPTZ` **không** lưu tên múi giờ đi kèm đâu, mà nó tự động quy đổi mọi mốc thời gian về chuẩn **UTC** để cất trong database, rồi khi truy vấn ra sẽ hiển thị theo múi giờ của phiên kết nối.

```sql
CREATE TABLE seasonal_events (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title      TEXT NOT NULL,
    starts_at  TIMESTAMPTZ NOT NULL,
    ends_at    TIMESTAMPTZ NOT NULL
);

INSERT INTO seasonal_events (title, starts_at, ends_at)
VALUES ('Sự kiện Tết 2027', '2027-02-01 00:00:00+07', '2027-02-15 23:59:59+07');
```

Dù máy chủ đặt ở Singapore (UTC+8), Mỹ (UTC-5) hay máy dev ở Việt Nam (UTC+7), `TIMESTAMPTZ` luôn đảm bảo hai mốc thời gian so sánh với nhau khớp tuyệt đối theo một trục UTC duy nhất. Nếu dùng `TIMESTAMP` thường, chỉ cần một hôm bạn đổi máy chủ sang vùng khác là toàn bộ thời gian sự kiện lệch đi vài tiếng ngay lập tức. Vì thế trong PostgreSQL, cứ mặc định dùng **`TIMESTAMPTZ`** cho mọi cột ghi nhận thời điểm nhé.

## Chỉnh sửa hoặc xóa bảng khi cần

Trong quá trình phát triển, nếu cần thêm cột mới vào bảng đã tạo hoặc dọn bảng nháp, bạn dùng `ALTER TABLE` và `DROP TABLE`:

```sql
-- Thêm cột mới vào bảng players
ALTER TABLE players
ADD COLUMN country_code VARCHAR(2) DEFAULT 'VN';

-- Xóa bảng hoàn toàn (cẩn thận: mất sạch dữ liệu bên trong!)
DROP TABLE IF EXISTS temp_import_players;
```

Dựng xong bảng và chọn kiểu dữ liệu ngon lành rồi, giờ là phần thú vị nhất trong SQL: lấy dữ liệu ra, lọc theo đủ loại điều kiện và sắp xếp bảng xếp hạng. Anh em sang bài tiếp theo nhé: [SELECT, WHERE và ORDER BY](/docs/sql/select-where-va-order-by).
