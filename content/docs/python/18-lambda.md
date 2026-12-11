---
title: "Lambda trong Python"
description: "Hàm lambda trong Python 3: cú pháp hàm ẩn danh một dòng, cách dùng lambda làm tham số key cho sorted(), min(), max(), sắp xếp nhiều tiêu chí và khi nào nên quay về def."
section: "Hàm"
order: 18
tags: ["lambda", "sorted", "min", "max", "key", "python"]
---

Có những lúc bạn chỉ cần một [hàm](/docs/python/ham) siêu nhỏ, dùng đúng một chỗ rồi bỏ, đặt tên cho nó bằng `def` thấy hơi thừa. Đó là lý do Python có `lambda`: hàm ẩn danh viết gọn trong một dòng. Thực tế đi làm, 90% số lần bạn gõ `lambda` sẽ rơi vào tham số `key=` của `sorted()`, `list.sort()`, `min()` và `max()`.

## Cú pháp của `lambda`

Cú pháp rất thẳng: `lambda tham_số: biểu_thức`. Không có từ khóa `def`, không có `return`; giá trị của biểu thức sau dấu `:` tự động là giá trị trả về.

```python
# Hàm thường
def double(x):
    return x * 2

# Viết bằng lambda (chỉ để so sánh cú pháp)
double_fn = lambda x: x * 2

print(double(15))     # 30
print(double_fn(15))  # 30
```

`lambda` nhận nhiều tham số cũng được: `lambda attack, defense: max(attack - defense, 1)`.

Tuy nhiên, bạn **không nên** gán `lambda` vào biến như dòng `double_fn = ...` trong code thật (ngay cả chuẩn PEP 8 và linter như Ruff cũng sẽ nhắc sửa về `def`). Đã cần đặt tên cho hàm thì cứ `def` mà viết cho rõ ràng và dễ đọc traceback khi gặp lỗi. Chỗ dùng chuẩn bài nhất của `lambda` là truyền trực tiếp vào một hàm khác.

Một giới hạn nữa của `lambda`: bên trong chỉ chứa được **đúng một biểu thức** (expression), không viết được vòng lặp, không viết được phép gán `=`, không có nhiều dòng lệnh. Hễ logic phức tạp hơn một biểu thức ngắn thì quay về `def` ngay.

## Bài toán thực tế: `sorted()` không tự biết sắp theo trường nào

Với list số hay chuỗi đơn giản, `sorted()` xử lý một phát ăn ngay:

```python
print(sorted([870, 1500, 950]))         # [870, 950, 1500]
print(sorted(["Orc", "Bat", "Slime"]))  # ['Bat', 'Orc', 'Slime']
```

Nhưng dữ liệu thật hiếm khi đơn giản vậy. Ví dụ bạn có bảng xếp hạng gồm các [tuple](/docs/python/tuple) `(tên, điểm)`, hoặc danh sách file asset gồm các [dictionary](/docs/python/dictionary). Gọi `sorted(leaderboard)` trực tiếp, Python sẽ so phần tử đầu tiên là tên (theo bảng chữ cái) chứ không so theo điểm:

```python
leaderboard = [("Rin", 950), ("Aki", 1500), ("Kai", 870)]
print(sorted(leaderboard))
# [('Aki', 1500), ('Kai', 870), ('Rin', 950)]
```

## Truyền `lambda` vào tham số `key`

Tham số `key` nhận một hàm. Trước khi so sánh, Python chạy hàm đó lên từng phần tử để rút ra giá trị đại diện rồi mới sắp xếp:

```python
leaderboard = [("Rin", 950), ("Aki", 1500), ("Kai", 870)]

by_score = sorted(leaderboard, key=lambda entry: entry[1], reverse=True)
print(by_score)
# [('Aki', 1500), ('Rin', 950), ('Kai', 870)]
```

Ở đây `lambda entry: entry[1]` báo cho Python biết: "cứ nhìn vào phần tử thứ 2 (điểm) để xếp", còn `reverse=True` đảo chiều để điểm cao đứng đầu.

Với danh sách `dict`, ví dụ sắp các file ảnh trong dự án từ nặng tới nhẹ để tìm mấy file cần tối ưu trước:

```python
assets = [
    {"name": "ui_icon.png", "size_kb": 42},
    {"name": "boss_diffuse.png", "size_kb": 3200},
    {"name": "bg_forest.png", "size_kb": 890},
]

heaviest_first = sorted(assets, key=lambda a: a["size_kb"], reverse=True)
for asset in heaviest_first:
    print(f"{asset['name']}: {asset['size_kb']} KB")
# boss_diffuse.png: 3200 KB
# bg_forest.png: 890 KB
# ui_icon.png: 42 KB
```

Một mẹo nữa hay dùng khi sắp tên file hoặc tên người chơi là bỏ qua khác biệt hoa/thường (mặc định bảng mã ASCII xếp toàn bộ chữ hoa trước chữ thường):

```python
names = ["aki", "Rin", "kai", "Bill"]
print(sorted(names))                           # ['Bill', 'Rin', 'aki', 'kai']
print(sorted(names, key=lambda n: n.lower()))  # ['aki', 'Bill', 'kai', 'Rin']
```

(Thực ra với ví dụ cuối cùng này, bạn còn viết gọn hơn nữa là `sorted(names, key=str.lower)` mà chẳng cần tới `lambda`!)

## Sắp xếp theo nhiều tiêu chí cùng lúc

Khi hàm `key` trả về một tuple, Python sẽ so phần tử đầu trước; nếu bằng nhau mới so tiếp phần tử thứ hai. Rất tiện khi cần sắp theo level giảm dần, cùng level thì xét điểm giảm dần:

```python
players = [("Rin", 12, 900), ("Aki", 15, 700), ("Kai", 12, 1200)]

ranked = sorted(players, key=lambda p: (-p[1], -p[2]))
print(ranked)
# [('Aki', 15, 700), ('Kai', 12, 1200), ('Rin', 12, 900)]
```

Đặt dấu trừ `-` trước số là mẹo kinh điển để đảo chiều riêng cho từng cột số, hữu ích hơn `reverse=True` khi một tiêu chí cần tăng dần còn tiêu chí kia cần giảm dần.

## Dùng `lambda` với `min()` và `max()`

Không chỉ `sorted()` hay `list.sort()`, hai hàm `min()` và `max()` cũng nhận tham số `key=` y hệt:

```python
enemies = [("Slime", 30), ("Orc", 120), ("Bat", 15)]

weakest = min(enemies, key=lambda e: e[1])
strongest = max(enemies, key=lambda e: e[1])
print(weakest)    # ('Bat', 15)
print(strongest)  # ('Orc', 120)
```

Thay vì tự viết vòng lặp `for` kèm biến tạm để tìm con quái thấp máu nhất hoặc file nặng nhất thư mục, một dòng `min()` / `max()` là xong việc.

## Chốt nhanh trước khi qua phần tiếp theo

- Dùng `lambda` khi cần hàm siêu ngắn (thường dưới 1 biểu thức) truyền thẳng vào `key=`.
- Nếu viết thấy phải nheo mắt đọc hoặc cần tái sử dụng ở chỗ thứ hai, tách ra `def` ngay lập tức.

Từ bài sau, anh em sẽ bước sang một mảng rất quan trọng để tổ chức code lớn hơn: [Class và object trong Python](/docs/python/class-va-object).
