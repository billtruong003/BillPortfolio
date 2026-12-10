---
title: "Set (Tập hợp) trong Python"
description: "Cách dùng set trong Python 3: loại bỏ phần tử trùng lặp trong list, kiểm tra tồn tại cực nhanh O(1) và các phép hợp, giao, hiệu để đối chiếu dữ liệu."
section: "Collection"
order: 12
tags: ["set trong python", "loại trùng", "tập hợp", "hợp giao hiệu", "collection"]
---

Có một bài toán mình gặp liên tục khi làm tool kiểm tra asset game: bạn có danh sách tên texture khai báo trong file JSON và danh sách file ảnh thực tế nằm trong thư mục `Textures/`. Làm sao biết nhanh file nào bị thiếu, file nào đang bị thừa mà không phải viết hai vòng lặp lồng nhau chạy rùa bò? Câu trả lời chuẩn nhất trong Python là `set`.

`set` là một tập hợp các phần tử **duy nhất** (không bao giờ chứa giá trị trùng lặp) và **không có thứ tự**. Bỏ cùng một giá trị vào 10 lần thì `set` cũng chỉ giữ lại đúng 1 bản.

## Khởi tạo `set` (và đừng nhầm với `{}`)

`set` dùng cặp ngoặc nhọn `{}`, tự động loại bỏ mọi phần tử bị lặp lại ngay lúc khởi tạo:

```python
seen_monsters = {"Slime", "Goblin", "Slime", "Slime"}
print(seen_monsters)       # {'Slime', 'Goblin'} (thứ tự có thể thay đổi)
print(len(seen_monsters))  # 2
```

Vì `set` không duy trì thứ tự, bạn không thể truy cập kiểu `seen_monsters[0]` như list hay tuple.

Một chi tiết cực kỳ quan trọng: **cặp ngoặc nhọn rỗng `{}` tạo ra một `dict` rỗng**, không phải `set`. Muốn tạo một tập hợp rỗng, bạn bắt buộc phải gọi `set()`:

```python
a = {}
b = set()
print(type(a))  # <class 'dict'>
print(type(b))  # <class 'set'>
```

## Lọc trùng nhanh từ `list`

Ứng dụng phổ biến nhất của `set` trong công việc hằng ngày là khử trùng một danh sách trong đúng một dòng:

```python
kill_log = ["Slime", "Goblin", "Slime", "Orc", "Goblin", "Slime"]
unique_kills = set(kill_log)

print(len(kill_log))      # 6
print(len(unique_kills))  # 3
```

Nếu sau khi lọc trùng bạn cần trả lại dạng `list` có sắp xếp gọn gàng theo bảng chữ cái, chỉ cần bọc thêm `sorted()`:

```python
print(sorted(set(kill_log)))  # ['Goblin', 'Orc', 'Slime']
```

## Thêm, xóa và tốc độ tìm kiếm với `in`

```python
unlocked = {"Kiếm"}
unlocked.add("Cung")
unlocked.add("Kiếm")     # đã tồn tại nên set giữ nguyên, không báo lỗi
print(len(unlocked))     # 2

print("Cung" in unlocked)  # True
print("Rìu" in unlocked)   # False
```

Khi cần xóa một phần tử khỏi `set`, bạn có hai lựa chọn:

- `discard(x)`: nếu `x` có thì xóa, không có thì lặng lẽ bỏ qua. Rất sạch và ít sinh lỗi.
- `remove(x)`: nếu `x` không tồn tại sẽ lập tức văng `KeyError`.

```python
unlocked.discard("Rìu")  # An toàn, không báo lỗi
# unlocked.remove("Rìu") # KeyError: 'Rìu'
```

Điểm ăn tiền của `set` là tốc độ kiểm tra thành viên bằng `in`. Với `list`, Python phải duyệt lần lượt từ đầu tới cuối; dữ liệu càng lớn thì tìm càng chậm. Với `set`, Python dùng bảng băm (hash table) để nhảy thẳng tới vị trí cần tìm gần như tức thời. Khi bạn phải đối chiếu vài chục nghìn ID vật phẩm hoặc danh sách từ khóa cấm, đổi từ `list` sang `set` có thể giúp script chạy nhanh hơn cả trăm lần.

## Các phép toán tập hợp: hợp, giao, hiệu

`set` hỗ trợ trực tiếp bộ toán tử tập hợp cực kỳ trực quan. Giả sử ta cần so sánh danh sách nguyên liệu hoặc danh sách vật phẩm của hai người chơi:

```python
aki_items = {"Kiếm", "Khiên", "Bình máu"}
rin_items = {"Cung", "Bình máu", "Khiên"}
```

- **Hợp (`|`):** gom tất cả phần tử xuất hiện ở ít nhất một tập hợp.
- **Giao (`&`):** chỉ giữ phần tử có mặt ở cả hai tập hợp.
- **Hiệu (`-`):** có ở tập bên trái nhưng không có ở tập bên phải.
- **Hiệu đối xứng (`^`):** chỉ nằm ở một trong hai tập (loại bỏ phần chung).

```python
print(aki_items | rin_items)  # {'Kiếm', 'Khiên', 'Bình máu', 'Cung'}
print(aki_items & rin_items)  # {'Khiên', 'Bình máu'}
print(aki_items - rin_items)  # {'Kiếm'}
print(aki_items ^ rin_items)  # {'Kiếm', 'Cung'}
```

Mỗi toán tử cũng có method tương ứng nếu bạn thích đọc rõ chữ hơn: `.union()`, `.intersection()`, `.difference()`, `.symmetric_difference()`.

Quay lại bài toán đối chiếu asset thực tế ở đầu bài, hoặc kiểm tra nguyên liệu chế đồ trong game:

```python
required_textures = {"hero_albedo.png", "hero_normal.png", "hero_roughness.png"}
folder_textures = {"hero_albedo.png", "hero_normal.png", "old_backup.png"}

missing = required_textures - folder_textures
unused = folder_textures - required_textures

if missing:
    print("Thiếu texture:", missing)   # {'hero_roughness.png'}
if unused:
    print("Texture thừa:", unused)     # {'old_backup.png'}
```

Nhờ quy tắc falsy ở bài [Bool và toán tử](/docs/python/bool-va-toan-tu), chỉ cần viết `if missing:` là kiểm tra được ngay tập hợp có phần tử nào hay không.

## Khi nào không nên dùng `set`

Dù rất mạnh nhưng `set` có ba giới hạn rõ ràng:

- **Không giữ thứ tự và không lấy theo chỉ số:** nếu thứ tự hiển thị quan trọng, dùng `list`.
- **Chỉ chứa được phần tử bất biến (hashable):** số, chuỗi, [tuple](/docs/python/tuple) đều bỏ vào `set` được, nhưng bỏ `list` vào sẽ báo `TypeError: unhashable type: 'list'`.
- **Không lưu được số lần xuất hiện:** `set` chỉ trả lời "có hay không". Muốn đếm xem từng loại quái bị hạ bao nhiêu lần, bạn sẽ cần đến [Dictionary](/docs/python/dictionary).

## Bài tập nhỏ: đối chiếu danh sách quái

Hôm qua người chơi chạm trán `["Slime", "Bat", "Slime", "Goblin"]`, hôm nay chạm trán `["Goblin", "Orc", "Bat", "Orc"]`. Hãy dùng `set` để in ra (đã sắp xếp tăng dần):
1. Các loại quái xuất hiện ở cả hai ngày.
2. Các loại quái mới lần đầu gặp hôm nay.
3. Tổng số loại quái khác nhau đã gặp qua hai ngày.

<details>
<summary>Xem đáp án</summary>

```python
yesterday = {"Slime", "Bat", "Slime", "Goblin"}
today = {"Goblin", "Orc", "Bat", "Orc"}

print("Gặp cả hai ngày:", sorted(yesterday & today))  # ['Bat', 'Goblin']
print("Mới gặp hôm nay:", sorted(today - yesterday))  # ['Orc']
print("Tổng số loại:", len(yesterday | today))        # 4
```

</details>

Bài tiếp theo, mình sẽ hoàn thiện bộ tứ Collection với cấu trúc dữ liệu linh hoạt nhất trong Python: [Dictionary (Từ điển)](/docs/python/dictionary).
