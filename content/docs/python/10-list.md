---
title: "List trong Python"
description: "Hướng dẫn toàn diện về list trong Python: khởi tạo, truy cập, append, extend, remove, pop, sắp xếp sort và sorted, slicing, tránh lỗi copy tham chiếu."
section: "Collection"
order: 10
tags: ["list trong python", "append", "extend", "slicing", "sort", "collection"]
---

Bước sang nhóm Collection, kiểu dữ liệu đầu tiên và cũng là thứ bạn sẽ đụng nhiều nhất trong mọi script Python chính là `list`. Danh sách toàn bộ file `.fbx` cần export, kho đồ của nhân vật, hàng đợi tác vụ cần xử lý hay bảng điểm cao: tất cả đều dùng `list`.

`list` là một dãy phần tử có thứ tự, đặt trong cặp ngoặc vuông `[]`, và có thể thay đổi linh hoạt (mutable): thêm, xóa, sửa trực tiếp bất cứ lúc nào.

## Khởi tạo và truy cập phần tử

```python
inventory = ["Kiếm", "Khiên", "Bình máu"]
scores = [1200, 950, 870]
empty_queue = []

print(inventory[0])    # Kiếm
print(inventory[-1])   # Bình máu (phần tử cuối)
print(len(inventory))  # 3
```

Chỉ số bắt đầu từ `0` giống hệt [chuỗi](/docs/python/chuoi). List có 3 phần tử thì chỉ số hợp lệ là `0`, `1`, `2`; truy cập `inventory[3]` sẽ báo ngay `IndexError: list index out of range`.

Khác với chuỗi, phần tử trong `list` có thể gán sửa trực tiếp tại chỗ:

```python
inventory[1] = "Khiên sắt"
print(inventory)  # ['Kiếm', 'Khiên sắt', 'Bình máu']
```

## Thêm phần tử: `append`, `insert` và `extend`

```python
inventory = ["Kiếm"]
inventory.append("Cung")        # thêm 1 phần tử vào cuối (hay dùng nhất)
inventory.insert(0, "Mũ giáp")  # chèn vào đúng chỉ số 0
print(inventory)  # ['Mũ giáp', 'Kiếm', 'Cung']
```

Khi cần ghép toàn bộ phần tử từ một list khác vào cuối list hiện tại, hãy dùng `extend()`:

```python
loot = ["Vàng", "Ngọc"]
inventory.extend(loot)
print(inventory)  # ['Mũ giáp', 'Kiếm', 'Cung', 'Vàng', 'Ngọc']
```

Đây là chỗ rất nhiều bạn mới bị nhầm giữa `append` và `extend`: nếu gọi `inventory.append(loot)`, Python sẽ nhét nguyên cả cái list `loot` vào làm **một phần tử duy nhất**, biến danh sách thành `['Mũ giáp', 'Kiếm', 'Cung', ['Vàng', 'Ngọc']]`.

## Xóa và rút phần tử: `remove` và `pop`

`remove(value)` tìm và xóa **lần xuất hiện đầu tiên** của giá trị đó:

```python
inventory = ["Bình máu", "Kiếm", "Bình máu"]
inventory.remove("Bình máu")
print(inventory)  # ['Kiếm', 'Bình máu']
```

Nếu giá trị không tồn tại trong list, `remove()` sẽ văng `ValueError`. Để an toàn, kiểm tra trước bằng `in`:

```python
if "Rìu" in inventory:
    inventory.remove("Rìu")
```

Còn `pop(index)` vừa xóa phần tử tại vị trí `index`, vừa trả về chính phần tử đó để bạn dùng tiếp. Không truyền chỉ số thì nó rút phần tử cuối cùng (rất hay dùng khi làm ngăn xếp Stack):

```python
tasks = ["export_mesh", "bake_light", "compress_tex"]
last_task = tasks.pop()
first_task = tasks.pop(0)

print(last_task)   # compress_tex
print(first_task)  # export_mesh
print(tasks)       # ['bake_light']
```

## Tìm kiếm và đếm

```python
party = ["Aki", "Rin", "Kai", "Aki"]
print("Rin" in party)      # True
print(party.index("Kai"))  # 2 (báo ValueError nếu không tìm thấy)
print(party.count("Aki"))  # 2
```

## Sắp xếp: `sort()` vs `sorted()`

Python cung cấp hai cách sắp xếp với hai mục đích khác nhau:

- `list.sort()`: sắp xếp **trực tiếp trên list gốc** và trả về `None`.
- `sorted(list)`: giữ nguyên list gốc, tạo và trả về một **list mới** đã sắp xếp.

```python
scores = [870, 1200, 950]

top_scores = sorted(scores, reverse=True)
print(top_scores)  # [1200, 950, 870]
print(scores)      # [870, 1200, 950] (vẫn giữ thứ tự ban đầu)

scores.sort()
print(scores)      # [870, 950, 1200] (list gốc đã bị thay đổi)
```

> **Lỗi hay gặp:** gán ngược kết quả của `.sort()` như thế này: `scores = scores.sort()`. Vì `.sort()` sửa trực tiếp và trả về `None`, viết như vậy xong là biến `scores` thành `None` luôn, mất sạch dữ liệu! Muốn nhận về một list mới, hãy dùng `scores = sorted(scores)`.

Khi cần sắp xếp theo một thuộc tính tùy chỉnh (ví dụ sắp xếp danh sách file theo dung lượng hoặc quái theo lượng máu), bạn sẽ kết hợp tham số `key=` với [Lambda](/docs/python/lambda) ở phần sau.

## Slicing và cái bẫy sao chép tham chiếu

Cắt list bằng `[start:stop:step]` hoạt động giống hệt trên chuỗi và luôn tạo ra một list mới:

```python
scores = [1200, 950, 870, 640, 500]
top_3 = scores[:3]
print(top_3)          # [1200, 950, 870]
print(scores[2:4])    # [870, 640]
print(scores[::-1])   # [500, 640, 870, 950, 1200]
```

Một bug kinh điển mà rất nhiều người gặp khi viết tool xử lý dữ liệu là dùng dấu `=` với ý định sao chép list:

```python
bag_a = ["Kiếm"]
bag_b = bag_a          # KHÔNG phải sao chép! Cả hai cùng trỏ vào 1 list
bag_b.append("Cung")
print(bag_a)           # ['Kiếm', 'Cung'] -> bag_a bị đổi theo!
```

Để tạo một bản sao độc lập (shallow copy), hãy gọi `.copy()` hoặc cắt toàn bộ `[:]`:

```python
bag_c = bag_a.copy()   # Hoặc bag_a[:]
bag_c.append("Rìu")
print(bag_a)           # ['Kiếm', 'Cung'] (an toàn, không bị ảnh hưởng)
print(bag_c)           # ['Kiếm', 'Cung', 'Rìu']
```

## List lồng nhau (2D Grid)

Mỗi phần tử của list hoàn toàn có thể là một list khác, rất tiện để biểu diễn bản đồ dạng ô lưới (tilemap) hoặc bảng dữ liệu hàng cột:

```python
dungeon = [
    ["#", "#", "#"],
    ["#", "@", "."],
    ["#", ".", "E"],
]

print(dungeon[1][1])  # @ (hàng 1, cột 1)
dungeon[2][2] = "."   # dọn ô có quái ở hàng 2, cột 2
print(dungeon[2])     # ['#', '.', '.']
```

Để duyệt qua từng hàng, từng ô hay biến đổi list thật nhanh, anh em sẽ gặp cặp bài trùng cực mạnh ở bài [Vòng lặp for](/docs/python/vong-lap-for). Còn ngay bây giờ, hãy xem người anh em "bất biến" của list ở bài [Tuple trong Python](/docs/python/tuple) nhé.
