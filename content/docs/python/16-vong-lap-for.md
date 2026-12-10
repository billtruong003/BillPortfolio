---
title: "Vòng lặp for trong Python"
description: "Vòng lặp for trong Python 3: duyệt trực tiếp list, chuỗi và dictionary, dùng range(), enumerate(), zip(), xử lý sửa list an toàn và vòng lặp lồng nhau."
section: "Điều khiển luồng"
order: 16
tags: ["for", "range", "enumerate", "zip", "vòng lặp", "python"]
---

Trong mấy loại vòng lặp của Python, `for` là thứ bạn sẽ gõ nhiều nhất mỗi ngày. Đổi tên hàng loạt file texture, cộng tổng sát thương của cả đội, hay kiểm tra từng dòng trong log build: tất cả đều gói gọn trong vài dòng `for`.

Khác với kiểu `for (int i = 0; i < n; i++)` bên C# hay C++, `for` trong Python lấy thẳng từng phần tử ra khỏi dãy, gần giống `foreach` hơn.

## Duyệt trực tiếp qua phần tử

```python
textures = ["hero_albedo.png", "hero_normal.png", "hero_roughness.png"]

for filename in textures:
    print("Đang xử lý:", filename)
# Đang xử lý: hero_albedo.png
# Đang xử lý: hero_normal.png
# Đang xử lý: hero_roughness.png
```

Mỗi lượt, biến `filename` nhận giá trị của phần tử kế tiếp. Mẹo đặt tên cho code dễ đọc: list để số nhiều (`textures`, `enemies`, `scores`) thì biến lặp để số ít tương ứng (`texture`, `enemy`, `score`).

`for` không chỉ chạy trên [list](/docs/python/list), mà chạy được trên mọi đối tượng duyệt được (iterable): chuỗi (từng ký tự), [tuple](/docs/python/tuple), [set](/docs/python/set), [dictionary](/docs/python/dictionary), thậm chí từng dòng của một file text.

## Lặp theo số lần với `range()`

Khi cần lặp đúng `n` lần hoặc tạo một dãy số nguyên, dùng `range()`:

```python
for wave in range(3):
    print(f"Đợt quái số {wave}")
# Đợt quái số 0
# Đợt quái số 1
# Đợt quái số 2
```

Điểm duy nhất cần nhớ là `range(n)` dừng **trước** `n`, tức là chạy từ `0` đến `n - 1`. Muốn đếm từ `1` đến `3`, bạn truyền đủ đầu và cuối: `range(1, 4)`.

`range(start, stop, step)` nhận tối đa 3 tham số: điểm bắt đầu, điểm dừng (không lấy), và bước nhảy:

```python
print(list(range(1, 6)))       # [1, 2, 3, 4, 5]
print(list(range(0, 20, 5)))   # [0, 5, 10, 15]
print(list(range(3, 0, -1)))   # [3, 2, 1]
```

Nếu bạn chỉ cần lặp đúng 3 lần mà không hề dùng đến biến đếm bên trong vòng, cộng đồng Python hay đặt tên biến là dấu gạch dưới `_` để báo cho người đọc biết mình cố tình bỏ qua giá trị đó:

```python
for _ in range(3):
    print("Ping server...")
```

## Lấy cả chỉ số với `enumerate()` và ghép dãy với `zip()`

Người mới chuyển từ ngôn ngữ khác sang Python hay viết kiểu `for i in range(len(scores)):` để lấy vị trí. Code vẫn chạy, nhưng trông khá cồng kềnh. Python có sẵn `enumerate()` trả ra từng cặp `(chỉ_số, giá_trị)` rất sạch:

```python
scores = [1500, 1200, 980]

for rank, score in enumerate(scores, start=1):
    print(f"Hạng {rank}: {score} điểm")
# Hạng 1: 1500 điểm
# Hạng 2: 1200 điểm
# Hạng 3: 980 điểm
```

Tham số `start=1` giúp số thứ tự bắt đầu từ 1 luôn, khỏi phải viết `i + 1`.

Một hàm đi cặp rất hay khác là `zip()`, dùng khi bạn muốn duyệt song song hai danh sách cùng lúc (ví dụ tên vật phẩm và số lượng):

```python
items = ["Kiếm sắt", "Bình máu", "Mũi tên"]
amounts = [1, 5, 40]

for item, amount in zip(items, amounts):
    print(f"{item} x{amount}")
# Kiếm sắt x1
# Bình máu x5
# Mũi tên x40
```

## Duyệt dictionary

Duyệt thẳng trên `dict` chỉ trả ra các khóa. Muốn có cả khóa lẫn giá trị thì gọi `.items()`:

```python
stock = {"Bình máu": 5, "Mũi tên": 40}

for item, amount in stock.items():
    print(f"{item}: còn {amount}")
# Bình máu: còn 5
# Mũi tên: còn 40
```

## `break` và `continue`

Giống hệt trong [vòng lặp while](/docs/python/vong-lap-while), `continue` nhảy qua lượt hiện tại còn `break` thoát hẳn vòng lặp:

```python
files = ["logo.png", "notes.txt", "corrupted.bin", "hero.png"]

for name in files:
    if not name.endswith(".png"):
        if name.endswith(".bin"):
            print("Gặp file lỗi, dừng pipeline!")
            break
        continue
    print("Nén ảnh:", name)
# Nén ảnh: logo.png
# Gặp file lỗi, dừng pipeline!
```

`hero.png` nằm sau `corrupted.bin` nên không được xử lý vì vòng lặp đã dừng ngay tại `break`.

## Cẩn thận khi sửa list trong lúc duyệt

Một chỗ rất nhiều bạn mới bị hớ: thử trừ máu toàn bộ quái trong list bằng cách sửa biến lặp trực tiếp.

```python
enemy_hps = [30, 50, 20]
for hp in enemy_hps:
    hp -= 10
print(enemy_hps)  # [30, 50, 20], list gốc không hề thay đổi!
```

Lý do là `hp` chỉ là một biến cục bộ trỏ vào con số lấy ra ở mỗi lượt; gán `hp -= 10` chỉ làm `hp` trỏ sang số mới chứ không đụng gì tới ô bên trong `enemy_hps`.

Để sửa thật, bạn cập nhật qua chỉ số bằng `enumerate()`, hoặc tạo một list mới (cách viết list comprehension ở dưới còn gọn hơn nữa):

```python
# Cách 1: sửa trực tiếp qua chỉ số
enemy_hps = [30, 50, 20]
for i, hp in enumerate(enemy_hps):
    enemy_hps[i] = max(0, hp - 10)
print(enemy_hps)  # [20, 40, 10]

# Cách 2: tạo list mới (list comprehension)
damaged = [max(0, hp - 10) for hp in [30, 50, 20]]
print(damaged)    # [20, 40, 10]
```

## Vòng lặp lồng nhau

Khi dữ liệu có hai chiều như bản đồ dạng lưới (list trong list), ta lồng một vòng `for` vào trong vòng `for` khác:

```python
dungeon = [
    ["#", "E", "#"],
    [".", "@", "E"],
]

for row_idx, row in enumerate(dungeon):
    for col_idx, cell in enumerate(row):
        if cell == "E":
            print(f"Quái tại hàng {row_idx}, cột {col_idx}")
# Quái tại hàng 0, cột 1
# Quái tại hàng 1, cột 2
```

## Tóm nhanh công cụ đi kèm `for`

| Cần làm gì | Dùng gì |
| --- | --- |
| Lặp đúng `n` lần hoặc tạo dãy số | `range(n)` / `range(start, stop, step)` |
| Cần cả vị trí lẫn giá trị | `enumerate(items, start=0)` |
| Duyệt song song nhiều list | `zip(list_a, list_b)` |
| Duyệt khóa và giá trị của dict | `data.items()` |

Khi thấy mình viết đi viết lại cùng một vòng `for` ở nhiều chỗ trong file, đó là tín hiệu nên gom nó vào một khối tái sử dụng được. Sang bài [Hàm trong Python](/docs/python/ham), anh em sẽ học cách làm gọn code theo hướng đó.
