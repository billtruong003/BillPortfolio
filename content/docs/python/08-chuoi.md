---
title: "Chuỗi (String) và f-string trong Python"
description: "Làm việc với chuỗi str trong Python 3.12: f-string, raw string cho đường dẫn Windows, strip, split, join, removeprefix và cắt chuỗi bằng slicing."
section: "Cơ bản"
order: 8
tags: ["chuỗi trong python", "str", "f-string", "slicing", "split", "join"]
---

Nếu phải chọn một lý do khiến nhiều kỹ sư tool mê Python đến vậy, thì chắc chắn khả năng xử lý chuỗi (`str`) nằm ở tốp đầu. Đổi tên hàng loạt file texture, dọn khoảng trắng trong bảng CSV, tách tên bone trong Blender kiểu `Armature_Left_Hand` sang `left_hand` hay dựng log build sạch sẽ: tất cả đều gói gọn trong vài method có sẵn của `str`.

## Khởi tạo chuỗi và Raw String

Bạn có thể bọc chuỗi bằng nháy đơn `'...'` hoặc nháy kép `"..."`. Khi cần viết văn bản nhiều dòng (như template email, mô tả vật phẩm hoặc câu lệnh SQL), dùng bộ ba dấu nháy `"""..."""`:

```python
hero = "Aki"
enemy = 'Goblin'
quest_note = """Nhiệm vụ: Thu thập 5 viên đá lửa.
Gợi ý: Đánh quái ở Hang Dung Nham."""
```

Một thói quen cực kỳ hữu ích trên Windows là dùng **raw string** (thêm chữ `r` trước dấu nháy). Nếu không có `r`, ký tự `\n` hay `\t` trong đường dẫn Windows sẽ bị Python hiểu nhầm là ký tự xuống dòng hoặc Tab:

```python
# Sai: \t trong \textures bị biến thành ký tự Tab!
bad_path = "D:\assets\textures\hero.png"

# Đúng: raw string giữ nguyên toàn bộ ký tự gạch chéo ngược
asset_path = r"D:\assets\textures\hero.png"
print(asset_path)  # D:\assets\textures\hero.png
```

## Định dạng chuỗi với f-string

Thay vì nối chuỗi thủ công bằng dấu `+` và `str()`, Python 3 cho phép đặt chữ `f` trước dấu nháy rồi chèn trực tiếp biến hoặc biểu thức vào trong cặp ngoặc `{}`:

```python
hero = "Aki"
hp = 45
max_hp = 120
score = 1_250_000

print(f"{hero} có máu: {hp}/{max_hp} ({hp / max_hp * 100:.1f}%)")
# Aki có máu: 45/120 (37.5%)

print(f"Điểm số: {score:,}")
# Điểm số: 1,250,000
```

Hai mã định dạng bạn sẽ dùng liên tục:
- `:.1f` (hoặc `:.2f`): hiển thị số thực với đúng 1 (hoặc 2) chữ số sau dấu phẩy.
- `:,`: tự thêm dấu phẩy ngăn cách hàng nghìn.

Một tính năng debug cực sướng của Python 3.8+ (nhiều người vẫn chưa biết): thêm dấu `=` ngay sau tên biến trong `{}` để tự in ra cả **tên biến lẫn giá trị**:

```python
fps = 59.8
draw_calls = 142
print(f"{fps=}, {draw_calls=}")  # fps=59.8, draw_calls=142
```

Nếu một lúc nào đó thấy terminal in ra nguyên chữ `{hero}` thay vì `Aki`, khả năng 99% là bạn quên gõ chữ `f` ở đầu chuỗi.

## Làm sạch và biến đổi chuỗi

Điểm cốt lõi cần nhớ: chuỗi trong Python là **bất biến (immutable)**. Mọi method biến đổi chuỗi đều trả về một chuỗi mới, chuỗi gốc không hề thay đổi trừ khi bạn gán lại.

```python
raw_name = "  aki_knight  "
print(f"[{raw_name.strip()}]")          # [aki_knight]
print(f"[{raw_name.upper()}]")          # [  AKI_KNIGHT  ]
print(f"[{raw_name.strip().title()}]")  # [Aki_Knight]
print(f"[{raw_name}]")                  # [  aki_knight  ] (chuỗi gốc vẫn nguyên vẹn)
```

Dưới đây là những method mình gọi gần như mỗi ngày khi viết script đổi tên file hoặc phân tích log:

```python
filename = "TEX_Hero_Albedo_v01.png"

print(len(filename))                             # 23
print("Hero" in filename)                        # True
print(filename.lower().endswith(".png"))         # True
print(filename.replace("_v01", "_final"))        # TEX_Hero_Albedo_final.png
```

Từ Python 3.9 trở đi (nên dùng tốt trên 3.12), chúng ta có thêm hai method rất sạch là `removeprefix()` và `removesuffix()` để cắt bỏ tiền tố hoặc đuôi file mà không lo cắt nhầm như `strip()`:

```python
bone_name = "DEF_Spine_01.L"
clean_name = bone_name.removeprefix("DEF_").removesuffix(".L")
print(clean_name)  # Spine_01
```

## Tách và nối chuỗi với `split()` và `join()`

`split()` tách một chuỗi thành một [list](/docs/python/list). Không truyền tham số gì thì Python tự cắt theo mọi khoảng trắng liên tiếp; truyền ký tự ngăn cách (như `","`) thì cắt đúng theo dấu đó:

```python
command = "use   potion   3"
print(command.split())  # ['use', 'potion', '3']

csv_row = "Aki,12,3400"
name, level, gold = csv_row.split(",")
print(name, level, gold)  # Aki 12 3400
```

Lưu ý `level` và `gold` sau khi tách vẫn đang là `str`, muốn tính toán phải [ép kiểu](/docs/python/ep-kieu) sang `int`.

Ngược lại với `split()` là `join()`: ghép tất cả chuỗi trong một danh sách lại với nhau. Cú pháp của `join()` ban đầu hơi ngược mắt một chút vì **chuỗi ngăn cách đứng ở phía trước**:

```python
tags = ["rpg", "2d", "pixel-art"]
print(", ".join(tags))  # rpg, 2d, pixel-art

path_parts = ["assets", "characters", "hero.fbx"]
print("/".join(path_parts))  # assets/characters/hero.fbx
```

## Truy cập ký tự và cắt chuỗi (Slicing)

Mỗi ký tự trong chuỗi có một chỉ số (index), đánh số từ `0` từ trái sang phải, và từ `-1` tính ngược từ cuối chuỗi lên:

```python
title = "DRAGONSLAYER"
print(title[0])   # D
print(title[-1])  # R
```

Cú pháp cắt đoạn `[start:stop:step]` lấy từ vị trí `start` đến **ngay trước** vị trí `stop` (không bao gồm `stop`):

```python
title = "DRAGONSLAYER"
print(title[0:6])   # DRAGON
print(title[6:])    # SLAYER (từ vị trí 6 tới hết)
print(title[:3])    # DRA (từ đầu tới trước vị trí 3)
print(title[-5:])   # LAYER (5 ký tự cuối)
print(title[::-1])  # REYALSNOGARD (đảo ngược chuỗi)
```

Do `str` bất biến, bạn không thể sửa trực tiếp một ký tự bằng phép gán:

```python
# title[0] = "d"  # TypeError: 'str' object does not support item assignment
title = "d" + title[1:]
print(title)  # dRAGONSLAYER
```

Một thói quen viết code rất gọn trong Python là nối chuỗi các method với nhau (method chaining), ví dụ xử lý một dòng lệnh người chơi gõ vào:

```python
raw = "  BUY sword 2  "
action, item, amount = raw.strip().lower().split()
print(f"Hành động: {action}, món: {item}, số lượng: {int(amount)}")
```

Tiếp theo, mình sẽ chuyển sang mảnh ghép cuối cùng của phần cơ bản: [Bool và toán tử logic trong Python](/docs/python/bool-va-toan-tu) để chuẩn bị cho các câu lệnh rẽ nhánh.
