---
title: "Thiết kế Database hoàn chỉnh cho một game online nhỏ"
description: "Áp dụng toàn bộ kiến thức SQL vào thiết kế schema PostgreSQL thực chiến cho game online nhỏ: players, items, inventory_slots, match_history, leaderboard_snapshots, JSONB và các truy vấn mẫu."
section: "Production"
order: 15
tags: ["database design", "game backend", "jsonb", "schema", "postgresql", "sql"]
---

Vậy là chúng ta đã đi tới bài cuối cùng trong lộ trình **SQL & Cơ sở dữ liệu**. Thay vì học thêm lý thuyết mới, bài này sẽ là một buổi thực chiến đúng nghĩa: thiết kế từ đầu một bộ database PostgreSQL gọn gàng, sạch sẽ và đủ sức chạy Production cho một tựa game online RPG / đấu trường nhỏ.

Yêu cầu nghiệp vụ cho game của chúng ta gồm 5 mảng cốt lõi:
1. Tài khoản và hồ sơ người chơi (`players`) có vàng, điểm MMR, khu vực.
2. Danh mục vật phẩm gốc (`items`) có các chỉ số RPG đa dạng theo từng loại trang bị.
3. Túi đồ của người chơi (`inventory_slots`) hỗ trợ cả vật phẩm cộng dồn (như bình máu) lẫn trang bị riêng biệt có cấp cường hóa riêng (như kiếm `+7`).
4. Lịch sử trận đấu (`match_history`) để theo dõi tỷ lệ thắng và biến động MMR.
5. Ảnh chụp bảng xếp hạng (`leaderboard_snapshots`) phục vụ màn hình đua top tốc độ cao.

## Thiết kế Schema hoàn chỉnh (PostgreSQL)

Toàn bộ schema dưới đây đã áp dụng chuẩn hóa 3NF cho dữ liệu lõi, dùng `TIMESTAMPTZ` lưu giờ UTC, gắn `CHECK` bảo vệ tính nhất quán, tạo Index chiến lược theo mẫu truy vấn thật, và kết hợp `JSONB` ở đúng những chỗ cần sự linh hoạt.

### 1. Bảng `players` (Hồ sơ người chơi)

```sql
CREATE TABLE players (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    region        TEXT NOT NULL CHECK (region IN ('VN', 'SEA', 'JP', 'NA')),
    level         INT NOT NULL DEFAULT 1 CHECK (level >= 1),
    gold          BIGINT NOT NULL DEFAULT 0 CHECK (gold >= 0),
    mmr           INT NOT NULL DEFAULT 1000 CHECK (mmr >= 0),
    status        TEXT NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'banned', 'suspended')),
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Phục vụ truy vấn bảng xếp hạng theo khu vực
CREATE INDEX idx_players_region_mmr
ON players (region, mmr DESC)
WHERE status = 'active';
```

Ở đây mình cố tình dùng **Partial Index** `WHERE status = 'active'` để tự động loại tài khoản bị khóa khỏi mục lục đua top, giúp Index nhỏ gọn hơn và truy vấn bảng xếp hạng chuẩn xác ngay lập tức.

### 2. Bảng `items` (Danh mục vật phẩm gốc + `JSONB`)

Trong game RPG, mỗi loại vật phẩm có một bộ thuộc tính rất khác nhau: vũ khí có `atk`, `crit_rate`; giáp có `def`, `max_hp`; bình thuốc lại có `heal_amount`, `cooldown_sec`. Nếu cố tách thành 30 cột rời rạc trong một bảng, 80% các ô sẽ bị `NULL` rất rối mắt.

Đây là lúc kiểu **`JSONB`** của PostgreSQL tỏa sáng: các cột dùng để lọc, sắp xếp và ràng buộc cốt lõi vẫn giữ dạng cột SQL bình thường, còn phần chỉ số linh hoạt thì đóng gọn vào `base_stats JSONB`.

```sql
CREATE TABLE items (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        TEXT NOT NULL UNIQUE, -- ví dụ: 'sword_fire_01', 'potion_hp_small'
    name        TEXT NOT NULL,
    item_type   TEXT NOT NULL CHECK (item_type IN ('weapon', 'armor', 'consumable', 'material')),
    rarity      TEXT NOT NULL CHECK (rarity IN ('common', 'rare', 'epic', 'legendary')),
    stackable   BOOLEAN NOT NULL DEFAULT FALSE,
    max_stack   INT NOT NULL DEFAULT 1 CHECK (max_stack >= 1),
    base_price  INT NOT NULL CHECK (base_price >= 0),
    base_stats  JSONB NOT NULL DEFAULT '{}'::jsonb
);

-- GIN Index nếu cần tìm nhanh theo thuộc tính bên trong JSONB (ví dụ tìm mọi vũ khí hệ lửa)
CREATE INDEX idx_items_base_stats_gin ON items USING GIN (base_stats);
```

Một dòng dữ liệu mẫu của `base_stats` sẽ gọn gàng như thế này:
- Kiếm Lửa: `{"atk": 65, "crit_rate": 0.15, "element": "fire"}`
- Bình Máu Nhỏ: `{"heal_hp": 150, "cooldown_sec": 8}`

### 3. Bảng `inventory_slots` (Túi đồ người chơi)

```sql
CREATE TABLE inventory_slots (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    player_id   BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    item_id     INT NOT NULL REFERENCES items(id),
    slot_index  SMALLINT NOT NULL CHECK (slot_index >= 0 AND slot_index < 100),
    quantity    INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    is_equipped BOOLEAN NOT NULL DEFAULT FALSE,
    metadata    JSONB NOT NULL DEFAULT '{}'::jsonb, -- cấp cường hóa, ngọc khảm, độ bền riêng
    acquired_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (player_id, slot_index)
);

CREATE INDEX idx_inventory_player_item ON inventory_slots (player_id, item_id);
```

Nhờ có cột `metadata JSONB`, hai người chơi cùng sở hữu `item_id = 12` (Kiếm Lửa) vẫn có thể mang thông số cường hóa riêng biệt hoàn toàn, ví dụ `{"enhance_level": 7, "sockets": ["ruby_t2"], "durability": 88}`.

### 4. Bảng `match_history` (Nhật ký trận đấu)

```sql
CREATE TABLE match_history (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    match_uuid       UUID NOT NULL,
    player_id        BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    mode             TEXT NOT NULL CHECK (mode IN ('ranked_1v1', 'arena_3v3', 'boss_coop')),
    result           TEXT NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
    mmr_before       INT NOT NULL,
    mmr_delta        INT NOT NULL,
    duration_seconds INT NOT NULL CHECK (duration_seconds > 0),
    combat_stats     JSONB NOT NULL DEFAULT '{}'::jsonb, -- damage, kills, healing...
    played_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tối ưu truy vấn "20 trận gần nhất của người chơi X"
CREATE INDEX idx_match_history_player_time
ON match_history (player_id, played_at DESC);
```

### 5. Bảng `leaderboard_snapshots` (Phi chuẩn hóa có chủ đích)

Để không phải quét và tính lại thứ hạng trực tiếp từ hàng triệu dòng mỗi giây khi người chơi mở bảng xếp hạng, ta có một bảng snapshot được cron job cập nhật định kỳ (ví dụ mỗi 10 phút hoặc chốt cuối ngày):

```sql
CREATE TABLE leaderboard_snapshots (
    snapshot_date DATE NOT NULL,
    region        TEXT NOT NULL,
    rank_pos      INT NOT NULL CHECK (rank_pos >= 1),
    player_id     BIGINT NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    username      TEXT NOT NULL, -- Cố tình lưu bản sao để màn hình UI đọc không cần JOIN
    mmr           INT NOT NULL,
    PRIMARY KEY (snapshot_date, region, player_id)
);

CREATE INDEX idx_leaderboard_lookup
ON leaderboard_snapshots (snapshot_date, region, rank_pos ASC);
```

## 4 truy vấn thực chiến ghép từ toàn bộ lộ trình

Có bộ bảng đẹp rồi, bây giờ ta cùng thử viết 4 truy vấn kinh điển mà backend game nào cũng phải chạy hàng ngày.

### Truy vấn 1: Mở túi đồ kèm thông số gốc và cấp cường hóa từ `JSONB`

```sql
SELECT
    inv.slot_index,
    it.name,
    it.rarity,
    inv.quantity,
    inv.is_equipped,
    COALESCE((inv.metadata ->> 'enhance_level')::int, 0) AS enhance_level,
    COALESCE((it.base_stats ->> 'atk')::int, 0)          AS base_atk
FROM inventory_slots inv
JOIN items it ON it.id = inv.item_id
WHERE inv.player_id = $1
ORDER BY inv.slot_index ASC;
```

Toán tử `->>` của PostgreSQL lấy giá trị trong JSONB ra dưới dạng chuỗi text, sau đó `::int` ép về số nguyên và `COALESCE(..., 0)` xử lý gọn những vật phẩm không có chỉ số `atk` hay chưa cường hóa.

### Truy vấn 2: Mua vật phẩm trong shop an toàn chống dupe

Áp dụng đúng kiến thức [Transaction và FOR UPDATE](/docs/sql/transaction-va-acid) cùng cú pháp Upsert (`ON CONFLICT DO UPDATE`) cho vật phẩm cộng dồn:

```sql
BEGIN;

-- 1. Khóa dòng người chơi và trừ vàng nguyên tử
UPDATE players
SET gold = gold - $2
WHERE id = $1 AND gold >= $2
RETURNING gold;
-- Backend kiểm tra: nếu không có dòng nào trả về -> không đủ vàng -> ROLLBACK!

-- 2. Thêm vật phẩm vào ô chỉ định (hoặc cộng dồn số lượng nếu đã có ở ô đó)
INSERT INTO inventory_slots (player_id, item_id, slot_index, quantity)
VALUES ($1, $3, $4, $5)
ON CONFLICT (player_id, slot_index)
DO UPDATE SET quantity = inventory_slots.quantity + EXCLUDED.quantity;

COMMIT;
```

### Truy vấn 3: Tạo snapshot bảng xếp hạng cuối ngày với Window Function

Kết hợp `DENSE_RANK() OVER (...)` từ bài [Window Functions](/docs/sql/window-functions) để chốt top 100 của từng khu vực vào bảng `leaderboard_snapshots`:

```sql
WITH ranked AS (
    SELECT
        CURRENT_DATE AS snapshot_date,
        region,
        DENSE_RANK() OVER (
            PARTITION BY region
            ORDER BY mmr DESC, id ASC
        ) AS rank_pos,
        id AS player_id,
        username,
        mmr
    FROM players
    WHERE status = 'active'
)
INSERT INTO leaderboard_snapshots (snapshot_date, region, rank_pos, player_id, username, mmr)
SELECT snapshot_date, region, rank_pos, player_id, username, mmr
FROM ranked
WHERE rank_pos <= 100
ON CONFLICT (snapshot_date, region, player_id)
DO UPDATE SET
    rank_pos = EXCLUDED.rank_pos,
    username = EXCLUDED.username,
    mmr      = EXCLUDED.mmr;
```

### Truy vấn 4: Thống kê phong độ 7 ngày gần nhất theo từng ngày

Gom đủ `DATE_TRUNC`, `INTERVAL`, `CASE WHEN` và `NULLIF` chống chia cho 0 từ bài [CASE WHEN và xử lý chuỗi, ngày giờ](/docs/sql/case-when-va-xu-ly-chuoi-ngay):

```sql
SELECT
    DATE_TRUNC('day', played_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS play_day,
    COUNT(*)                                                           AS total_matches,
    COUNT(*) FILTER (WHERE result = 'win')                             AS wins,
    COALESCE(
        ROUND(
            COUNT(*) FILTER (WHERE result = 'win') * 100.0
            / NULLIF(COUNT(*), 0),
            1
        ),
        0
    )                                                                  AS win_rate_pct,
    SUM(mmr_delta)                                                     AS net_mmr_change
FROM match_history
WHERE player_id = $1
  AND played_at >= NOW() - INTERVAL '7 days'
GROUP BY 1
ORDER BY play_day DESC;
```

## Tổng kết lộ trình SQL & Cơ sở dữ liệu

Nếu bạn đã đọc và tự tay gõ thử các ví dụ tới tận dòng này, chúc mừng bạn đã nắm trọn phần xương sống quan trọng nhất của SQL hiện đại:

- **Nền tảng truy vấn:** Hiểu bảng, kiểu dữ liệu, lọc `WHERE`, sắp xếp, gom nhóm `GROUP BY`, `HAVING`, kết nối đa bảng với các loại `JOIN` và CTE.
- **Truy vấn nâng cao:** Làm chủ [Window Functions](/docs/sql/window-functions) cho xếp hạng và tổng tích lũy, xử lý điều kiện linh hoạt với [`CASE WHEN`, `COALESCE`, `NULLIF` và ngày giờ](/docs/sql/case-when-va-xu-ly-chuoi-ngay).
- **Thiết kế & Tối ưu:** Biết [chuẩn hóa 1NF-3NF và khi nào nên phá chuẩn](/docs/sql/chuan-hoa-du-lieu-1nf-3nf), tạo đúng Index và kiểm chứng bằng [`EXPLAIN ANALYZE`](/docs/sql/index-va-explain-analyze), giữ an toàn giao dịch bằng [Transaction, ACID và `FOR UPDATE`](/docs/sql/transaction-va-acid).
- **Sẵn sàng lên Production:** Phòng thủ triệt để trước [SQL Injection và phân quyền tối thiểu](/docs/sql/sql-injection-va-bao-mat), rồi ghép toàn bộ vào một schema thực chiến có `JSONB` như trong bài này.

### Bước tiếp theo nếu bạn muốn đào sâu hơn

Khi hệ thống của bạn bắt đầu chạm ngưỡng hàng chục nghìn người chơi đồng thời, những chủ đề tiếp theo rất đáng để tìm hiểu thêm là:
- **Connection Pooling** (như PgBouncer) để hàng nghìn kết nối backend không làm quá tải PostgreSQL.
- **Database Migration** (Flyway, Prisma Migrate, Alembic hoặc EF Core Migrations) để quản lý thay đổi schema theo phiên bản y như Git quản lý code.
- **Table Partitioning** cho các bảng log phình to theo thời gian như `match_history`.
- **Caching tầng ứng dụng với Redis** cho các bảng xếp hạng thời gian thực (Redis Sorted Sets) kết hợp lưu trữ bền vững ở PostgreSQL.

Cứ tải PostgreSQL (hoặc chạy một container Docker `postgres:16`), tạo đúng 5 bảng trong bài này rồi tự chèn dữ liệu giả và bấm `EXPLAIN ANALYZE` thử nghiệm. SQL là thứ càng chạy thật nhiều truy vấn trên dữ liệu thật càng thấy thích tay. Chúc bạn xây được những hệ thống backend vừa nhanh, vừa sạch, vừa ngủ ngon giấc mỗi đêm!
