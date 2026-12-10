---
title: "Dictionary trong Python"
description: "Cách dùng dictionary (dict) trong Python 3: tạo cặp khóa và giá trị, đọc an toàn bằng get(), duyệt với items(), gộp dict bằng toán tử | và xử lý dữ liệu lồng nhau."
section: "Collection"
order: 13
tags: ["dictionary", "dict", "get", "items", "KeyError", "python"]
---

Nếu [list](/docs/python/list) bắt bạn nhớ "máu nằm ở vị trí số 1, tên file nằm ở vị trí số 0", thì `dictionary` (gọi gọn là `dict`) cho phép bạn gọi thẳng dữ liệu bằng tên: `hero["hp"]` hay `asset["format"]`. Đi làm thực tế với Python, gần như script nào cũng đụng tới `dict`, từ đọc cấu hình JSON, gom metadata của asset, cho tới đếm tần suất dữ liệu trong file log.

## Tạo dict và truy cập giá trị

Một `dict` đặt trong ngoặc nhọn `{}`, gồm các cặp `khóa: giá_trị` ngăn nhau bằng dấu phẩy:

```python
asset_meta = {
    "name": "hero_idle.png",
    "width": 512,
    "height": 512,
    "mipmaps": False,
}

print(asset_meta["name"])   # hero_idle.png
print(asset_meta["width"])  # 512
print(len(asset_meta))      # 4
```

Khóa (key) trong `dict` không nhất thiết phải là chuỗi, nó có thể là số nguyên hoặc [tuple](/docs/python/tuple), miễn là kiểu không thay đổi được (hashable). Còn giá trị (value) thì thoải mái: số, chuỗi, list, hay thậm chí một `dict` khác lồng bên trong.

## Thêm, sửa và xóa phần tử

Cú pháp thêm và sửa trong `dict` giống hệt nhau: khóa đã tồn tại thì ghi đè, chưa có thì Python tự tạo mới.

```python
asset_meta["width"] = 1024          # sửa giá trị cũ
asset_meta["author"] = "Bill"       # thêm khóa mới
print(asset_meta)
# {'name': 'hero_idle.png', 'width': 1024, 'height': 512, 'mipmaps': False, 'author': 'Bill'}
```

Mỗi khóa trong một `dict` chỉ xuất hiện duy nhất một lần. Nếu bạn vô tình viết trùng khóa lúc khởi tạo, giá trị đứng sau sẽ đè mất giá trị đứng trước.

Khi cần dọn bớt khóa, anh em dùng `del` (xóa thẳng) hoặc `pop()` (vừa xóa vừa lấy giá trị ra dùng tiếp):

```python
del asset_meta["mipmaps"]
author = asset_meta.pop("author")
print(author)      # Bill
print(asset_meta)  # {'name': 'hero_idle.png', 'width': 1024, 'height': 512}
```

Mẹo nhỏ với `pop`: truyền thêm giá trị mặc định ở tham số thứ hai như `asset_meta.pop("tag", None)` để lỡ khóa đó chưa có thì code cũng không văng lỗi.

## Né lỗi KeyError bằng get()

Lỗi kinh điển nhất khi mới làm quen với `dict` là truy cập một khóa không tồn tại (hoặc gõ lệch chữ hoa/thường):

```python
prices = {"Kiếm": 250, "Khiên": 180}
print(prices["Cung"])
# KeyError: 'Cung'
```

`prices["kiếm"]` cũng khác hoàn toàn `prices["Kiếm"]` và báo `KeyError` ngay lập tức. Khi làm việc với dữ liệu bên ngoài (config người dùng nhập, file JSON thiếu trường), anh em nên chọn một trong hai cách an toàn dưới đây.

Cách đầu tiên là kiểm tra bằng `in` trước khi đọc:

```python
if "Cung" in prices:
    print(prices["Cung"])
else:
    print("Tiệm chưa bán cung")  # Tiệm chưa bán cung
```

Cách thứ hai gọn hơn rất nhiều là dùng `.get(key, default)`. Nếu không tìm thấy khóa, hàm trả về `None` hoặc giá trị dự phòng bạn chỉ định:

```python
print(prices.get("Cung"))      # None
print(prices.get("Cung", 0))   # 0
print(prices.get("Kiếm", 0))   # 250
```

Mẫu `.get(key, 0) + 1` là bài tủ cực hay dùng trong Python để đếm tần suất, ví dụ thống kê số file theo đuôi mở rộng trong một thư mục asset:

```python
extensions = [".png", ".fbx", ".png", ".wav", ".png", ".fbx"]
counts = {}

for ext in extensions:
    counts[ext] = counts.get(ext, 0) + 1

print(counts)  # {'.png': 3, '.fbx': 2, '.wav': 1}
```

Lần đầu gặp `.png`, `counts.get(".png", 0)` trả về `0`, cộng `1` rồi lưu lại. Mấy lần sau cứ thế lấy số cũ cộng tiếp, không cần viết `if/else` dài dòng.

## Duyệt dict với keys(), values(), items()

`dict` có ba phương thức trả về ba góc nhìn khác nhau lên dữ liệu:

```python
stock = {"Bình máu": 5, "Bình mana": 2, "Mũi tên": 40}

print(list(stock.keys()))    # ['Bình máu', 'Bình mana', 'Mũi tên']
print(list(stock.values()))  # [5, 2, 40]
print(list(stock.items()))   # [('Bình máu', 5), ('Bình mana', 2), ('Mũi tên', 40)]
```

Khi đi qua toàn bộ `dict` trong [vòng lặp for](/docs/python/vong-lap-for), `items()` kết hợp với unpacking là cách viết rõ ràng và phổ biến nhất:

```python
for item, amount in stock.items():
    print(f"{item}: {amount}")
# Bình máu: 5
# Bình mana: 2
# Mũi tên: 40
```

Từ Python 3.7 trở đi, `dict` luôn giữ nguyên thứ tự bạn thêm khóa vào.

Có một cái bẫy anh em nhớ tránh: tuyệt đối không thêm hoặc xóa khóa của chính `dict` đang lặp, nếu không Python sẽ báo `RuntimeError: dictionary changed size during iteration`. Muốn lọc bớt các mục sắp hết hàng, hãy duyệt trên bản sao `list(stock.items())` hoặc dựng một `dict` mới:

```python
for item, amount in list(stock.items()):
    if amount < 3:
        del stock[item]

print(stock)  # {'Bình máu': 5, 'Mũi tên': 40}
```

## Gộp dict gọn gàng với toán tử `|`

Khi làm tool CLI hoặc xử lý cài đặt game, bạn sẽ rất hay gặp bài toán lấy cấu hình mặc định rồi ghi đè bằng cấu hình của người dùng. Từ Python 3.9 trở lên (và đương nhiên trong Python 3.12+), toán tử `|` giúp việc này ngắn gọn chỉ còn một dòng:

```python
default_cfg = {"fps": 60, "fullscreen": False, "lang": "vi"}
user_cfg = {"fps": 120, "fullscreen": True}

final_cfg = default_cfg | user_cfg
print(final_cfg)
# {'fps': 120, 'fullscreen': True, 'lang': 'vi'}
```

Khóa nào có mặt ở cả hai bên thì lấy giá trị của `dict` đứng sau (`user_cfg`), còn `default_cfg` ban đầu vẫn giữ nguyên không bị sửa. Nếu muốn gộp thẳng vào `default_cfg`, bạn dùng `default_cfg |= user_cfg`.

## Dict lồng nhau

Dữ liệu thực tế hiếm khi phẳng một tầng. `dict` chứa `dict` bên trong gần như tương ứng một-một với cấu trúc file JSON (mình sẽ gặp lại ở bài [Đọc ghi file](/docs/python/doc-ghi-file)):

```python
enemies = {
    "slime": {"hp": 30, "gold": 5},
    "orc": {"hp": 120, "gold": 40},
}

print(enemies["orc"]["hp"])  # 120
enemies["slime"]["hp"] -= 10
print(enemies["slime"])      # {'hp': 20, 'gold': 5}
```

## Thử tay một chút

Cho bảng giá tiệm đồ `{"Kiếm": 250, "Khiên": 180, "Bình máu": 30}`. Nhân vật đang có `300` vàng và muốn mua danh sách `["Khiên", "Bình máu", "Cung"]`. Anh em hãy viết đoạn code tính tổng tiền các món tiệm có bán, in thông báo với món không có hàng, rồi trừ vàng và in số dư nếu đủ tiền nhé.

<details>
<summary>Xem đáp án gợi ý</summary>

```python
prices = {"Kiếm": 250, "Khiên": 180, "Bình máu": 30}
gold = 300
cart = ["Khiên", "Bình máu", "Cung"]

total = 0
for item in cart:
    price = prices.get(item)
    if price is None:
        print(f"Tiệm không bán {item}")  # Tiệm không bán Cung
    else:
        total += price

print(f"Tổng tiền: {total}")  # Tổng tiền: 210
if gold >= total:
    gold -= total
    print(f"Còn {gold} vàng")  # Còn 90 vàng
```

</details>
