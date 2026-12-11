---
title: "Tuple trong Python và kỹ thuật Unpacking"
description: "Tuple trong Python là gì, sự khác biệt giữa tuple và list, khi nào nên dùng tuple và cách tách dữ liệu siêu gọn với unpacking trong Python 3."
section: "Collection"
order: 11
tags: ["tuple trong python", "unpacking", "immutable", "list vs tuple"]
---

Khi mới học Python, hầu như ai cũng hỏi đúng một câu: "Đã có `list` làm được đủ thứ rồi, Python còn sinh ra `tuple` làm gì cho rối?" Câu trả lời ngắn gọn là: trong thực tế, có rất nhiều nhóm dữ liệu **không nên bị thay đổi** sau khi tạo ra, như tọa độ 3D `(x, y, z)` trong Blender, mã màu `(r, g, b)` hay độ phân giải màn hình `(1920, 1080)`.

`tuple` là một dãy giá trị có thứ tự giống [list](/docs/python/list), nhưng mang tính **bất biến (immutable)**: tạo xong là chốt cứng, không thêm, không xóa, không sửa được phần tử bên trong.

## Khởi tạo tuple

`tuple` thường được viết trong cặp ngoặc tròn `()`:

```python
spawn_point = (12, 7)
resolution = (1920, 1080)
boss_info = ("Rồng lửa", 5000, 45)

print(spawn_point[0])   # 12
print(boss_info[-1])    # 45
print(len(resolution))  # 2
```

Các thao tác đọc dữ liệu như lấy chỉ số, slicing, kiểm tra `in`, `.index()`, `.count()` đều y hệt `list`.

Có một cú pháp hơi dễ trượt tay: **tuple chứa đúng một phần tử bắt buộc phải có dấu phẩy ở cuối**. Nếu chỉ viết `(5)`, Python hiểu đó là số nguyên `5` nằm trong ngoặc toán học bình thường:

```python
not_tuple = (5)
real_tuple = (5,)

print(type(not_tuple))   # <class 'int'>
print(type(real_tuple))  # <class 'tuple'>
```

Thật ra dấu phẩy mới là thứ tạo ra tuple, còn cặp ngoặc tròn chủ yếu giúp code dễ đọc hơn. Bạn viết `coords = 12, 7` không có ngoặc thì `coords` vẫn là một tuple.

## Vì sao cần sự bất biến của tuple

Thử sửa một phần tử của tuple, Python sẽ chặn ngay lập tức:

```python
spawn_point = (12, 7)
# spawn_point[0] = 20
# TypeError: 'tuple' object does not support item assignment
```

Tuple cũng không có các method sửa tại chỗ như `append`, `remove` hay `sort`. Nếu thực sự muốn cập nhật vị trí, bạn tạo một tuple mới và gán lại cho biến:

```python
spawn_point = (20, spawn_point[1])
```

Nghe tưởng bất tiện, nhưng tính bất biến mang lại 3 lợi ích rất rõ trong dự án thật:

1. **Chống sửa nhầm dữ liệu cố định:** Cấu hình độ phân giải, tọa độ điểm gốc hay bảng hệ số cố định đặt trong tuple sẽ không thể bị một hàm khác vô tình làm biến dạng giữa chừng.
2. **Dùng làm key cho `dict` hoặc bỏ vào `set` được:** Vì `list` sửa được nên không thể hash, Python cấm dùng list làm khóa của [dictionary](/docs/python/dictionary). Tuple (chứa các phần tử bất biến) thì hoàn toàn được. Ví dụ lưu thông tin ô bản đồ theo tọa độ cực tiện: `grid[(3, 4)] = "Goblin"`.
3. **Truyền đạt rõ ý định cho người đọc code:** Nhìn thấy `tuple`, đồng đội biết ngay đây là một bộ giá trị gắn chặt với nhau theo vị trí cố định, không cần lo nó bị `append` thêm phần tử lạ ở đâu đó.

## Unpacking: tính năng khiến bạn mê tuple

Unpacking cho phép tách toàn bộ phần tử của tuple ra thành từng biến riêng lẻ trên đúng một dòng code:

```python
boss_info = ("Rồng lửa", 5000, 45)
name, hp, damage = boss_info

print(f"{name}: {hp} HP, {damage} ATK")
# Rồng lửa: 5000 HP, 45 ATK
```

Số biến ở vế trái phải khớp với số phần tử của tuple, nếu lệch sẽ báo `ValueError`. Trong trường hợp bạn chỉ quan tâm vài phần tử đầu (hoặc cuối) và muốn gom hết phần còn lại thành một list, hãy dùng dấu sao `*`:

```python
top_scores = (1500, 1200, 980, 750, 600)
first, second, *others = top_scores

print(first, second)  # 1500 1200
print(others)         # [980, 750, 600]
```

Nếu trong tuple có vị trí bạn không dùng đến, quy ước của Python là đặt tên biến đó là dấu gạch dưới `_`:

```python
name, _, damage = boss_info
print(f"{name} gây {damage} sát thương")
```

Bạn thậm chí có thể unpack lồng nhau khi dữ liệu có cấu trúc nhiều tầng (rất thường gặp khi đọc transform của object trong Blender gồm tên, cấp độ và tọa độ):

```python
player = ("Aki", 14, (3, 9))
name, level, (x, y) = player
print(f"{name} (Lv.{level}) đang ở ô ({x}, {y})")
# Aki (Lv.14) đang ở ô (3, 9)
```

## Cơ chế đằng sau "hàm trả về nhiều giá trị"

Khi xem code Python, bạn sẽ thường xuyên gặp một [hàm](/docs/python/ham) trả về liền lúc 2 hoặc 3 giá trị. Thực chất Python tự đóng gói chúng thành một tuple rồi unpack ngay tại nơi gọi hàm:

```python
def roll_loot():
    return "Ngọc xanh", 3  # Trả về tuple ("Ngọc xanh", 3)

item, amount = roll_loot()
print(f"Nhận {amount} x {item}")  # Nhận 3 x Ngọc xanh
```

Mẹo đổi chỗ hai biến `a, b = b, a` ở bài [Biến trong Python](/docs/python/bien) cũng chạy trên chính cơ chế này: tạo tuple `(b, a)` rồi unpack ngược lại vào `a` và `b`.

## Khi nào dùng `list`, khi nào dùng `tuple`

| Tiêu chí | `list` | `tuple` |
| --- | --- | --- |
| Có thể thêm/xóa/sửa | Có (mutable) | Không (immutable) |
| Bản chất dữ liệu | Danh sách nhiều món **cùng loại**, số lượng thay đổi | Một bộ dữ liệu cố định, các vị trí có ý nghĩa riêng |
| Ví dụ thực tế | Danh sách file `.png`, kho đồ, danh sách quái | Tọa độ `(x, y, z)`, màu `(r, g, b, a)`, kích thước `(w, h)` |
| Làm key của `dict` | Không được | Được |

Đã có `list` cho dãy linh hoạt và `tuple` cho bộ cố định, sang bài [Set trong Python](/docs/python/set) mình sẽ xem kiểu tập hợp giúp lọc trùng và đối chiếu dữ liệu cực nhanh chỉ trong một dòng lệnh.
