---
title: "SQL Injection và bảo mật cơ sở dữ liệu khi lên Production"
description: "Hiểu bản chất lỗ hổng SQL Injection khi nối chuỗi (' OR '1'='1), cách chặn 100% bằng Parameterized Query trong C#, Node.js, Python và nguyên tắc phân quyền tối thiểu."
section: "Production"
order: 14
tags: ["sql injection", "security", "parameterized query", "prepared statement", "least privilege", "production"]
---

Viết câu truy vấn chạy nhanh và thiết kế bảng sạch đẹp là điều kiện cần, nhưng chỉ cần một lỗ hổng bảo mật ở tầng database thôi là toàn bộ công sức xây dựng game hay sản phẩm web có thể tan thành mây khói trong vài giây.

Trong các lỗ hổng web và backend phổ biến nhất suốt hơn hai thập kỷ qua, **SQL Injection (SQLi)** vẫn luôn nằm top đầu, dù cách phòng tránh nó thực ra vô cùng đơn giản.

## Bản chất của SQL Injection: Trộn lẫn "lệnh" với "dữ liệu"

Lỗi SQL Injection xảy ra khi lập trình viên lấy thẳng chuỗi người dùng nhập vào (từ form đăng nhập, thanh tìm kiếm, query param trên URL...) rồi **nối chuỗi trực tiếp** vào câu lệnh SQL.

Ví dụ một đoạn code kiểm tra đăng nhập viết theo kiểu nối chuỗi cực kỳ nguy hiểm:

```python
# CỰC KỲ NGUY HIỂM - KHÔNG BAO GIỜ VIẾT THẾ NÀY!
sql = f"SELECT id, username FROM players WHERE username = '{user_input}' AND password_hash = '{pw_hash}'"
```

Nếu người dùng bình thường gõ `MinhKiem`, câu SQL trông có vẻ vô hại:

```sql
SELECT id, username FROM players WHERE username = 'MinhKiem' AND password_hash = 'abc123'
```

Nhưng nếu kẻ tấn công gõ vào ô `username` chuỗi sau:

```text
admin' OR '1'='1' --
```

Câu SQL hoàn chỉnh gửi xuống database lúc này bị biến dạng thành:

```sql
SELECT id, username FROM players WHERE username = 'admin' OR '1'='1' --' AND password_hash = 'abc123'
```

Hãy nhìn chuyện gì vừa xảy ra:
- Dấu nháy đơn `'` đầu tiên đóng sớm chuỗi `username`.
- `OR '1'='1'` luôn luôn đúng (`TRUE`) với mọi dòng trong bảng.
- Dấu `--` biến toàn bộ phần kiểm tra `AND password_hash = ...` phía sau thành chú thích (comment), bị database bỏ qua hoàn toàn!

Kết quả: kẻ tấn công đăng nhập thẳng vào tài khoản đầu tiên trong bảng (thường chính là tài khoản `admin`) mà không cần biết mật khẩu. Nguy hiểm hơn nữa, chúng có thể dùng `UNION SELECT` để moi sạch dữ liệu các bảng nhạy cảm khác (email, token, lịch sử giao dịch), hoặc nếu driver cho phép chạy nhiều câu lệnh cách nhau bằng dấu `;`, chuỗi `'; DROP TABLE players; --` có thể xóa trắng cả bảng dữ liệu.

## Chặn đứng 100% bằng Parameterized Query (Prepared Statement)

Đừng cố tự viết hàm lọc chuỗi kiểu `replace("'", "")` hay chặn từ khóa `DROP`, `UNION` bằng tay. Hacker luôn có hàng tá cách mã hóa và lách qua các bộ lọc tự chế đó.

Giải pháp triệt để và duy nhất đúng chuẩn là dùng **Parameterized Query** (còn gọi là **Prepared Statement**). Cơ chế hoạt động của nó tách bạch hoàn toàn hai giai đoạn:

1. **Giai đoạn chuẩn bị (Prepare):** Code gửi khung câu SQL chứa các ô giữ chỗ (placeholder như `$1`, `@username`, `%s`) xuống database trước. Database biên dịch sẵn cấu trúc câu lệnh và kế hoạch thực thi.
2. **Giai đoạn truyền tham số (Bind):** Giá trị người dùng nhập được gửi riêng xuống như **dữ liệu thuần túy**, tuyệt đối không bao giờ được diễn giải lại thành cú pháp SQL. Nếu người dùng gõ `' OR '1'='1' --`, database chỉ đơn giản đi tìm người chơi có tên đúng bằng chuỗi ký tự kỳ quặc đó!

Dưới đây là cách viết Parameterized Query chuẩn mực trên 3 hệ sinh thái backend phổ biến nhất:

### 1. C# (.NET với Npgsql / Dapper)

```csharp
using Npgsql;

await using var cmd = new NpgsqlCommand(
    "SELECT id, username, gold FROM players WHERE username = @username AND status = @status",
    connection
);

cmd.Parameters.AddWithValue("username", userInput);
cmd.Parameters.AddWithValue("status", "active");

await using var reader = await cmd.ExecuteReaderAsync();
```

Nếu bạn dùng ORM như Entity Framework Core hoặc Dapper (`connection.QueryFirstOrDefaultAsync<Player>(sql, new { username = userInput })`), thư viện cũng tự động tham số hóa bên dưới, miễn là bạn không tự nối chuỗi bằng `$""` bên trong `FromSqlRaw`.

### 2. Node.js / TypeScript (thư viện `pg` cho PostgreSQL)

```ts
const query = `
  SELECT id, username, gold
  FROM players
  WHERE username = $1 AND status = $2
`;

const result = await pool.query(query, [userInput, "active"]);
```

### 3. Python (thư viện `psycopg` cho PostgreSQL)

```python
with conn.cursor() as cur:
    cur.execute(
        "SELECT id, username, gold FROM players WHERE username = %s AND status = %s",
        (user_input, "active"),
    )
    player = cur.fetchone()
```

Lưu ý nhỏ trong Python: luôn truyền tham số là đối số thứ hai `(user_input, "active")` cho `cur.execute(...)`, tuyệt đối đừng dùng toán tử `%` hay `f"..."` của Python để nhúng thẳng vào chuỗi SQL.

## Ngoại lệ duy nhất: Tên cột và hướng sắp xếp động

Parameterized Query chỉ dùng được cho **giá trị dữ liệu** (trong `WHERE`, `VALUES`, `SET`, `LIMIT`), không dùng được cho tên bảng, tên cột hay từ khóa `ASC`/`DESC` trong `ORDER BY`.

Nếu giao diện có dropdown cho phép người dùng chọn sắp xếp bảng xếp hạng theo cột `mmr`, `level` hoặc `wins`, hãy chặn bằng **danh sách cho phép cố định (Allowlist / Whitelist)**:

```ts
const ALLOWED_SORT_COLUMNS: Record<string, string> = {
  mmr: "mmr",
  level: "level",
  wins: "total_wins",
};

const sortColumn = ALLOWED_SORT_COLUMNS[req.query.sort as string] ?? "mmr";
const sortDirection = req.query.dir === "asc" ? "ASC" : "DESC";

// An toàn vì sortColumn và sortDirection chỉ có thể lấy từ hằng số cố định do bạn định nghĩa
const sql = `
  SELECT id, username, mmr, level
  FROM players
  WHERE region = $1
  ORDER BY ${sortColumn} ${sortDirection}
  LIMIT 50
`;
const { rows } = await pool.query(sql, [region]);
```

## Nguyên tắc phân quyền tối thiểu (Least Privilege)

Nhiều dự án nhỏ có thói quen lấy luôn tài khoản siêu quản trị `postgres` (hoặc `root`) cho server ứng dụng kết nối vào database. Nếu chẳng may có một lỗ hổng ở đâu đó, kẻ tấn công không chỉ đọc được bảng người dùng mà còn có thể xóa cả database, đọc file hệ thống hoặc cài mã độc.

Trên Production, hãy tách rõ quyền hạn của từng tài khoản database:

```sql
-- 1. Tạo role riêng cho ứng dụng runtime (chỉ có quyền đọc/ghi dữ liệu)
CREATE ROLE game_app_user WITH LOGIN PASSWORD 'mat_khau_rat_manh_tu_secret_manager';

-- 2. Cấp quyền tối thiểu trên schema và bảng nghiệp vụ
GRANT USAGE ON SCHEMA public TO game_app_user;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO game_app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO game_app_user;

-- Không cấp quyền CREATE, DROP, ALTER, TRUNCATE cho game_app_user!
```

Còn các tác vụ thay đổi cấu trúc bảng (`CREATE TABLE`, `ALTER TABLE`) chỉ nên chạy qua một tài khoản riêng tên kiểu `game_migrator` trong bước deploy CI/CD, hoàn toàn tách biệt với tài khoản chạy web/game server hàng ngày.

## Danh sách kiểm tra bảo mật trước khi đưa database lên Production

Trước ngày mở server đón người chơi thật, bạn nên rà lại nhanh 5 gạch đầu dòng sau:

1. **100% Parameterized Query:** Kiểm tra toàn bộ codebase không còn bất kỳ chỗ nào nối chuỗi biến người dùng vào SQL.
2. **Đóng cổng database ra Internet:** Không bao giờ mở public port `5432` ra địa chỉ `0.0.0.0/0`. Chỉ cho phép server backend kết nối qua mạng nội bộ (VPC / Private Network) hoặc SSH tunnel khi cần bảo trì.
3. **Bật mã hóa kết nối (TLS/SSL):** Đặc biệt khi database nằm trên dịch vụ cloud riêng biệt, luôn bắt buộc `sslmode=require` hoặc `verify-full`.
4. **Không lưu mật khẩu dạng chữ trần:** Mật khẩu tài khoản người chơi lưu trong database phải được băm bằng thuật toán chuyên dụng chậm có salt như **Argon2id** hoặc **bcrypt**, không bao giờ dùng MD5 hay SHA-256 trần.
5. **Sao lưu tự động và thử khôi phục thật:** Bật backup định kỳ (point-in-time recovery) và ít nhất mỗi tháng một lần thử khôi phục file backup lên một môi trường staging. Một bản backup chưa từng được test restore thực ra chưa chắc đã cứu được bạn lúc có sự cố!

Khi lớp phòng thủ đã chắc tay, ta đã sẵn sàng bước vào bài cuối cùng của lộ trình: ghép toàn bộ kiến thức từ đầu tới giờ để thiết kế một bộ database hoàn chỉnh cho tựa game online thực tế.
