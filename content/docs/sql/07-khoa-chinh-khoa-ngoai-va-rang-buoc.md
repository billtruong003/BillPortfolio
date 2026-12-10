---
title: "Khóa chính, khóa ngoại và các ràng buộc dữ liệu"
description: "Bảo vệ tính toàn vẹn dữ liệu ngay trong SQL với PRIMARY KEY, FOREIGN KEY (ON DELETE CASCADE vs RESTRICT), UNIQUE, NOT NULL, CHECK và DEFAULT."
section: "Quan hệ & JOIN"
order: 7
tags: ["sql", "PRIMARY KEY", "FOREIGN KEY", "UNIQUE", "CHECK", "ràng buộc"]
---

Nhiều lập trình viên mới thường nghĩ: *"Kiểm tra dữ liệu hợp lệ thì viết `if/else` ở code backend là được rồi, cần gì khai báo rườm rà trong database?"*. Ý nghĩ đó chỉ trụ được cho tới khi dự án có thêm dịch vụ thứ hai cùng ghi vào database, một script nhập dữ liệu viết vội, hoặc hai request thanh toán chạy song song làm số dư của người chơi bị trừ xuống âm.

Các **ràng buộc (Constraints)** trong SQL chính là tuyến phòng thủ cuối cùng và chắc chắn nhất. Dù dữ liệu đến từ API, script Python hay admin chạy tay, database vẫn kiên quyết từ chối mọi bản ghi sai luật.

Hãy cùng mổ xẻ 6 ràng buộc cốt lõi qua một sơ đồ mini gồm hai bảng `players` và `inventory`:

```sql
CREATE TABLE players (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username    VARCHAR(32) NOT NULL UNIQUE,
    email       TEXT NOT NULL UNIQUE,
    level       INT NOT NULL DEFAULT 1 CHECK (level >= 1 AND level <= 100),
    gem_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (gem_balance >= 0),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory (
    player_id   BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    item_id     INT NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
    quantity    INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    PRIMARY KEY (player_id, item_id)
);
```

Nhìn kỹ hai câu `CREATE TABLE` trên, cả 6 ràng buộc quan trọng nhất đều góp mặt đầy đủ và phối hợp rất nhịp nhàng.

## 1. `PRIMARY KEY`: thẻ căn cước duy nhất của mỗi dòng

Khóa chính (`PRIMARY KEY`) định danh duy nhất từng bản ghi trong bảng. Nó tự động kết hợp hai quy tắc: **không được trùng (`UNIQUE`)** và **không được rỗng (`NOT NULL`)**, đồng thời database cũng tự tạo một Index giúp tìm theo khóa chính cực nhanh.

Có hai kiểu khóa chính hay gặp:

- **Khóa chính đơn (một cột):** ví dụ `id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY` ở bảng `players`. Chuẩn SQL hiện đại trên PostgreSQL khuyên dùng `GENERATED ALWAYS AS IDENTITY` thay cho `SERIAL` cũ.
- **Khóa chính tổ hợp (Composite Primary Key):** như `PRIMARY KEY (player_id, item_id)` ở bảng `inventory`. Nghĩa là mỗi người chơi chỉ có tối đa **một dòng** cho mỗi loại vật phẩm (không bao giờ xảy ra chuyện một người có 2 dòng rời nhau cùng chứa "Bình máu nhỏ"), và ta cũng tận dụng luôn cặp này cho câu `ON CONFLICT (player_id, item_id)` đã học ở bài trước!

## 2. `FOREIGN KEY`: giữ các bảng luôn khớp nhau, không sinh dữ liệu mồ côi

Khóa ngoại (`REFERENCES bảng_cha(cột_khóa_chính)`) đảm bảo giá trị bạn chèn vào bảng con **phải đang tồn tại ở bảng cha**. Nếu có ai cố chèn `player_id = 99` vào `inventory` trong khi bảng `players` chẳng có ai mang `id = 99`, database lập tức chặn lại và ném lỗi vi phạm khóa ngoại.

Câu hỏi cực quan trọng khi thiết kế khóa ngoại là: **chuyện gì sẽ xảy ra nếu một dòng ở bảng cha bị xóa?** Lúc này bạn cần chọn rõ hành vi `ON DELETE`:

| Tùy chọn `ON DELETE` | Điều gì xảy ra khi xóa dòng ở bảng cha | Ví dụ dùng hợp lý |
|---|---|---|
| **`RESTRICT`** (hoặc `NO ACTION`, mặc định) | **Chặn không cho xóa** bảng cha nếu vẫn còn bảng con đang trỏ tới | Xóa một vật phẩm trong bảng `items` khi vẫn còn người chơi đang giữ nó trong `inventory` -> phải chặn ngay! |
| **`CASCADE`** | **Tự động xóa theo** toàn bộ các dòng con liên quan | Xóa tài khoản người chơi trong `players` -> tự dọn sạch túi đồ (`inventory`) và cài đặt cá nhân của họ |
| **`SET NULL`** | Giữ lại dòng con nhưng đặt cột khóa ngoại về `NULL` | Xóa tài khoản một bang chủ hoặc người hướng dẫn (`mentor_id`) -> giữ lại người chơi nhưng đặt `mentor_id = NULL` |

> **Cảnh giác với `ON DELETE CASCADE`:** nó rất tiện cho dữ liệu phụ thuộc hoàn toàn (như `player_settings`, `inventory`), nhưng **tuyệt đối đừng gắn `CASCADE` bừa bãi lên bảng hóa đơn hay lịch sử thanh toán (`orders`, `transactions`)**. Lỡ tay xóa một user mà bay luôn toàn bộ lịch sử doanh thu kế toán của công ty là thảm họa thật sự. Với dữ liệu tài chính, luôn dùng `RESTRICT` kết hợp xóa mềm (`deleted_at`).

> **Lưu ý riêng cho SQLite:** vì lý do tương thích ngược lịch sử, SQLite **mặc định tắt kiểm tra khóa ngoại** trên mỗi kết nối mới! Nếu bạn dùng SQLite, nhớ chạy lệnh `PRAGMA foreign_keys = ON;` ngay lúc mở kết nối để các `FOREIGN KEY` thực sự có hiệu lực nhé.

## 3. `UNIQUE`: chống trùng lặp cho những cột không phải khóa chính

Mỗi bảng chỉ có một `PRIMARY KEY`, nhưng bạn có thể có bao nhiêu cột `UNIQUE` tùy thích. Ở bảng `players`, cả `username` lẫn `email` đều được gắn `UNIQUE` để không bao giờ có hai tài khoản trùng tên đăng nhập hay trùng địa chỉ email.

Nếu muốn cấm trùng theo tổ hợp nhiều cột (ví dụ mỗi người chơi chỉ được nhận thưởng điểm danh 1 lần mỗi ngày), bạn khai báo ở mức bảng:

```sql
CREATE TABLE daily_checkins (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    player_id    BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    checkin_date DATE NOT NULL,
    UNIQUE (player_id, checkin_date)
);
```

## 4. `NOT NULL` và `DEFAULT`: chặn giá trị rỗng và cấp giá trị khởi tạo

- **`NOT NULL`:** bắt buộc cột phải có giá trị. Mình có thói quen gắn `NOT NULL` cho **mọi cột theo mặc định**, chỉ bỏ `NOT NULL` ở những cột mà trạng thái "chưa có" thực sự mang ý nghĩa nghiệp vụ (như `guild_id`, `bio`, `deleted_at`). Làm vậy giúp code truy vấn sau này đỡ phải đau đầu xử lý hàng đống bẫy `NULL`.
- **`DEFAULT`:** cung cấp giá trị mặc định nếu câu `INSERT` bỏ qua cột đó (như `level DEFAULT 1`, `created_at DEFAULT NOW()`). Nó giúp câu `INSERT` ngắn gọn hơn và đảm bảo dữ liệu khởi tạo đồng nhất dù được tạo từ bất kỳ dịch vụ nào.

## 5. `CHECK`: đưa thẳng luật nghiệp vụ vào database

Ràng buộc `CHECK` cho phép bạn viết bất kỳ biểu thức điều kiện nào để chặn dữ liệu vô lý:

```sql
-- Kiểm tra trên một cột
gem_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (gem_balance >= 0)

-- Hoặc kiểm tra mối quan hệ giữa nhiều cột trên cùng một dòng
CREATE TABLE seasonal_events (
    id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title     TEXT NOT NULL,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at   TIMESTAMPTZ NOT NULL,
    CONSTRAINT chk_event_time_range CHECK (ends_at > starts_at)
);
```

Hãy nghĩ xem `CHECK (gem_balance >= 0)` giá trị tới mức nào: lỡ có bug trong backend khiến người chơi bấm nút mua đồ 2 lần liên tiếp trong cùng 10 mili giây và cố trừ tiền vượt quá số dư, PostgreSQL sẽ lập tức chặn giao dịch thứ hai lại bằng lỗi vi phạm `CHECK`, cứu sạch ví tiền và nền kinh tế trong game.

Đặt tên rõ ràng cho ràng buộc bằng `CONSTRAINT chk_event_time_range ...` cũng là một thói quen rất đáng học: khi có lỗi xảy ra trên log server, bạn đọc tên ràng buộc là biết ngay dòng nào sai luật gì thay vì nhìn một chuỗi ký tự sinh ngẫu nhiên.

## Tóm lại một bức tranh gọn gàng

Khi thiết kế một bảng mới, cứ rà nhanh qua 5 câu hỏi này trước khi bấm chạy `CREATE TABLE`:
1. Cột nào (hoặc cặp cột nào) định danh duy nhất dòng này? -> `PRIMARY KEY`.
2. Cột này có nối tới bảng khác không? Khi bảng cha bị xóa thì sao? -> `FOREIGN KEY` + `ON DELETE`.
3. Cột nào không được phép trùng nhau? -> `UNIQUE`.
4. Cột nào bắt buộc phải có giá trị và có giá trị khởi đầu không? -> `NOT NULL` + `DEFAULT`.
5. Có giới hạn miền giá trị nào không được phép phá vỡ không (số dư không âm, ngày kết thúc sau ngày bắt đầu)? -> `CHECK`.

Nắm chắc cấu trúc bảng và quan hệ rồi, từ bài tiếp theo ta bước sang chặng **Truy vấn nâng cao** để xử lý những bài toán nhiều bước phức tạp mà vẫn giữ câu SQL sạch bong, dễ đọc như thơ: [Subquery và CTE (`WITH`) trong SQL](/docs/sql/subquery-va-cte-with).
