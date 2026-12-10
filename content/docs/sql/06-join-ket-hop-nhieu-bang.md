---
title: "JOIN: kết hợp nhiều bảng trong SQL"
description: "Hiểu bản chất và cách dùng INNER JOIN, LEFT JOIN, RIGHT JOIN, FULL OUTER JOIN và SELF JOIN trong SQL qua ví dụ thực tế với bảng players, scores và items."
section: "Quan hệ & JOIN"
order: 6
tags: ["sql", "JOIN", "INNER JOIN", "LEFT JOIN", "SELF JOIN", "quan hệ"]
---

Trong cơ sở dữ liệu quan hệ, thông tin không bao giờ bị dồn cục vào một bảng duy nhất. Hồ sơ người chơi nằm ở bảng `players`, điểm các ván đấu nằm ở `scores`, còn danh sách vật phẩm nằm ở `items`. Nhưng khi hiển thị bảng xếp hạng lên màn hình game, ta lại cần cả `username` (từ `players`) lẫn `points` (từ `scores`) nằm cạnh nhau trên cùng một dòng.

Phép nối giúp ghép các bảng rời rạc đó lại thành một kết quả liền mạch chính là **`JOIN`**.

Để nhìn thấy ngay từng kiểu `JOIN` giữ lại hay bỏ đi dòng nào, ta dùng hai bảng mẫu siêu gọn sau:

**Bảng `players`:**

| id | username | mentor_id |
|---|---|---|
| 1 | bill_dev | NULL |
| 2 | mira_mage | 1 |
| 3 | aki_tank | 1 |
| 4 | tan_thu_01 | 2 |

**Bảng `scores`:**

| id | player_id | points |
|---|---|---|
| 10 | 1 | 1500 |
| 11 | 1 | 2200 |
| 12 | 2 | 1900 |
| 13 | 99 | 800 |

Để ý hai trường hợp đặc biệt cố tình cài vào dữ liệu mẫu:
- `aki_tank` (id 3) và `tan_thu_01` (id 4) mới tạo tài khoản nên **chưa có ván đấu nào** trong `scores`.
- Dòng điểm `id = 13` có `player_id = 99` là dữ liệu mồ côi (không khớp với ai trong `players`, ví dụ người chơi cũ đã bị xóa khi chưa bật khóa ngoại).

## 1. `INNER JOIN`: chỉ lấy phần khớp ở cả hai bảng

`INNER JOIN` (viết gọn là `JOIN`) chỉ trả về những cặp dòng mà điều kiện nối ở `ON` khớp với nhau ở **cả bảng trái lẫn bảng phải**. Ai chưa có điểm bị loại, điểm không có chủ cũng bị loại.

```sql
SELECT
    p.username,
    s.points
FROM players AS p
INNER JOIN scores AS s ON p.id = s.player_id
ORDER BY s.points DESC;
```

Kết quả trả về gồm 3 dòng:

| username | points |
|---|---|
| bill_dev | 2200 |
| mira_mage | 1900 |
| bill_dev | 1500 |

Lưu ý một chi tiết cực quan trọng: vì `bill_dev` có **2 dòng** trong bảng `scores`, nên sau khi `JOIN`, tên `bill_dev` xuất hiện **2 lần**. Nhớ điểm này để sau này khi kết hợp `JOIN` với `SUM`/`COUNT` không bị cộng nhân đôi số liệu nhé.

Mình cũng đặt bí danh ngắn `p` cho `players` và `s` cho `scores` để câu SQL đỡ rườm rà, đặc biệt khi cả hai bảng đều có cột trùng tên là `id`.

## 2. `LEFT JOIN`: giữ trọn bảng trái, bảng phải không có thì điền `NULL`

`LEFT JOIN` (tên đầy đủ là `LEFT OUTER JOIN`) là kiểu nối mình dùng nhiều thứ hai chỉ sau `INNER JOIN`. Nó giữ lại **100% các dòng ở bảng bên trái** (`players`). Nếu tìm thấy bản ghi khớp bên phải (`scores`) thì ghép vào; nếu không tìm thấy thì các cột bên phải sẽ mang giá trị `NULL`.

```sql
SELECT
    p.username,
    COALESCE(SUM(s.points), 0) AS tong_diem,
    COUNT(s.id) AS so_van_da_choi
FROM players AS p
LEFT JOIN scores AS s ON p.id = s.player_id
GROUP BY p.id, p.username
ORDER BY tong_diem DESC;
```

Nhờ `LEFT JOIN`, hai người chơi mới `aki_tank` và `tan_thu_01` vẫn xuất hiện trên bảng thống kê với `so_van_da_choi = 0` và `tong_diem = 0` (chú ý ta dùng `COUNT(s.id)` chứ không dùng `COUNT(*)`, vì `COUNT(*)` sẽ đếm cả dòng `NULL` thành `1`!).

### Mẹo thực chiến: tìm dữ liệu "chưa có bản ghi liên quan" bằng `LEFT JOIN` + `IS NULL`

Giả sử bạn muốn gửi email nhắc nhở những người chơi đã đăng ký nhưng **chưa từng chơi ván nào**:

```sql
SELECT p.id, p.username
FROM players AS p
LEFT JOIN scores AS s ON p.id = s.player_id
WHERE s.id IS NULL;
```

Dòng nào của `players` không tìm được đối tác bên `scores` sẽ có `s.id IS NULL`, nên mệnh đề `WHERE` nhặt ra đúng `aki_tank` và `tan_thu_01`. Đây là mẫu truy vấn cực kỳ hữu dụng ngoài đời thật.

> **Cái bẫy kinh điển của `LEFT JOIN`:** nếu bạn viết điều kiện lọc cột của bảng phải vào `WHERE` (ví dụ `WHERE s.points >= 2000`), nó sẽ loại sạch các dòng `NULL` và vô tình biến `LEFT JOIN` thành `INNER JOIN`! Khi muốn lọc bảng phải nhưng vẫn giữ đủ người chơi ở bảng trái, hãy đặt điều kiện đó vào ngay mệnh đề **`ON`**: `LEFT JOIN scores s ON p.id = s.player_id AND s.points >= 2000`.

## 3. `RIGHT JOIN` và `FULL OUTER JOIN`

- **`RIGHT JOIN`:** ngược lại hoàn toàn với `LEFT JOIN`, tức giữ trọn bảng bên phải và điền `NULL` cho bảng bên trái nếu không khớp. Trong thực tế, hầu hết dev đều né `RIGHT JOIN` bằng cách đảo thứ tự hai bảng rồi viết `LEFT JOIN` cho dễ đọc từ trái sang phải.
- **`FULL OUTER JOIN`:** giữ lại **tất cả các dòng từ cả hai bảng**. Khớp được thì ghép cặp, dư bên trái thì bên phải là `NULL`, dư bên phải thì bên trái là `NULL`.

```sql
SELECT
    p.username,
    s.player_id,
    s.points
FROM players AS p
FULL OUTER JOIN scores AS s ON p.id = s.player_id;
```

Với bảng mẫu trên, `FULL OUTER JOIN` trả ra đủ mọi gương mặt: `bill_dev`, `mira_mage`, hai người chưa có điểm (`aki_tank`, `tan_thu_01` với `points = NULL`), lẫn dòng điểm mồ côi `player_id = 99` (`username = NULL`). Kiểu này cực kỳ hữu ích khi bạn cần **đối soát dữ liệu giữa hai nguồn** (ví dụ đối soát bảng giao dịch trong game với bảng sao kê cổng thanh toán để tìm đơn lệch ở cả hai phía).

## 4. `SELF JOIN`: một bảng tự nối với chính nó

Nghe tên có vẻ lạ, nhưng thực chất `SELF JOIN` chỉ là dùng `INNER JOIN` hoặc `LEFT JOIN` trên **cùng một bảng**, đặt hai bí danh khác nhau để SQL hiểu như hai bản sao độc lập.

Quay lại cột `mentor_id` trong bảng `players`: mỗi người chơi có thể được giới thiệu bởi một người chơi khác (`mira_mage` có `mentor_id = 1`, tức người hướng dẫn là `bill_dev`). Để in ra danh sách *"Người chơi nào được ai hướng dẫn?"*, ta nối `players` với chính nó:

```sql
SELECT
    student.username AS nguoi_choi,
    COALESCE(mentor.username, 'Không có') AS nguoi_huong_dan
FROM players AS student
LEFT JOIN players AS mentor ON student.mentor_id = mentor.id
ORDER BY student.id;
```

Kết quả gọn gàng và dễ hiểu:

| nguoi_choi | nguoi_huong_dan |
|---|---|
| bill_dev | Không có |
| mira_mage | bill_dev |
| aki_tank | bill_dev |
| tan_thu_01 | mira_mage |

Ngoài hệ thống giới thiệu bạn bè (referral), `SELF JOIN` còn hay gặp ở cây nhân sự (`employees.manager_id`), danh mục sản phẩm cha/con (`categories.parent_id`) hoặc cây kỹ năng (skill tree) trong game.

## Nối 3 bảng trở lên: túi đồ của người chơi (`players`, `inventory`, `items`)

Trong ứng dụng thật, nối 3 đến 4 bảng là chuyện bình thường. Chẳng hạn để hiển thị tên người chơi đang giữ những vật phẩm nào cùng tổng giá trị vàng, ta nối qua bảng trung gian `inventory`:

```sql
SELECT
    p.username,
    i.name AS ten_vat_pham,
    inv.quantity,
    (inv.quantity * i.price_gold) AS tong_gia_tri
FROM players AS p
INNER JOIN inventory AS inv ON p.id = inv.player_id
INNER JOIN items AS i ON inv.item_id = i.id
WHERE p.username = 'bill_dev'
ORDER BY tong_gia_tri DESC;
```

Cứ đọc nối tiếp từng mắt xích: từ `players` sang `inventory` bằng `player_id`, rồi từ `inventory` sang `items` bằng `item_id`. Mạch rất rõ ràng và tự nhiên.

Nãy giờ khi nhìn ví dụ bảng `scores` có dòng `player_id = 99` mồ côi không khớp với ai, hẳn anh em sẽ thắc mắc: *làm sao ngăn database cho phép chèn mấy dòng dữ liệu rác kiểu đó ngay từ đầu?* Câu trả lời nằm ngay ở bài kế tiếp: [Khóa chính, khóa ngoại và các ràng buộc dữ liệu](/docs/sql/khoa-chinh-khoa-ngoai-va-rang-buoc).
