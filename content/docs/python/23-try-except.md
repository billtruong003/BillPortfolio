---
title: "Try except trong Python"
description: "Xử lý ngoại lệ trong Python 3 với try, except, else, finally và raise: cách đọc traceback, bắt đúng loại lỗi cụ thể và giữ khối try gọn gàng."
section: "Công cụ"
order: 23
tags: ["try", "except", "finally", "raise", "exception", "python"]
---

Khi chạy thực tế, chương trình của bạn sẽ không bao giờ chỉ gặp dữ liệu đẹp đẽ như lúc tự test. Người dùng có thể gõ chữ vào ô nhập số, file `save.json` bị ai đó sửa tay hỏng cú pháp, hoặc đường dẫn thư mục không tồn tại. Nếu không xử lý, Python sẽ văng ngoại lệ (exception) và cho sập cả chương trình ngay lập tức. `try / except` sinh ra để đón những tình huống dự đoán trước được và xử lý êm đẹp.

## Đọc thông báo lỗi (traceback) từ dưới lên

Ví dụ đoạn code cố ép một chuỗi chữ sang số nguyên:

```python
bet = int("năm mươi")
print("Dòng này sẽ không bao giờ chạy")
# Traceback (most recent call last):
#   File "main.py", line 1, in <module>
#     bet = int("năm mươi")
# ValueError: invalid literal for int() with base 10: 'năm mươi'
```

Mẹo nhỏ khi thấy một màn hình traceback dài: **đọc dòng cuối cùng trước tiên**. Nó cho bạn biết chính xác tên loại lỗi (`ValueError`, `KeyError`, `FileNotFoundError`, `ZeroDivisionError`...) và lý do ngắn gọn, rồi mới nhìn ngược lên các dòng trên để xem lỗi phát sinh ở dòng code nào.

## Bắt lỗi với `try` và `except`

Đặt dòng code có nguy cơ lỗi vào khối `try`, và đặt phương án dự phòng trong `except`:

```python
raw_input = "năm mươi"
try:
    bet = int(raw_input)
    print(f"Đặt cược {bet} vàng")
except ValueError:
    print("Vui lòng nhập một số nguyên hợp lệ")

print("Chương trình vẫn chạy tiếp bình thường")
# Vui lòng nhập một số nguyên hợp lệ
# Chương trình vẫn chạy tiếp bình thường
```

Khi `int(raw_input)` văng `ValueError`, phần còn lại bên trong `try` bị bỏ qua, Python nhảy sang `except ValueError:`, chạy xong rồi tiếp tục các lệnh bên dưới.

Kết hợp với `while True:` tạo thành vòng hỏi nhập liệu rất chắc tay:

```python
while True:
    try:
        amount = int(input("Cần mua mấy bình máu? "))
        break
    except ValueError:
        print("Chỉ nhập số nguyên thôi nhé")
```

## Luôn bắt đúng loại lỗi cụ thể

Một thói quen cực kỳ nguy hiểm mà người mới hay mắc là viết `except:` trống (hoặc `except Exception:`) để "chặn hết cho đỡ sập":

```python
try:
    damage = calc_damge(50, 20)  # gõ sai tên hàm
except:
    print("Dữ liệu nhập không hợp lệ")
```

Ở đây lỗi thật là `NameError` do chính bạn gõ sai chính tả tên hàm. Nhưng `except:` trống đã nuốt chửng nó rồi in ra thông báo đánh lạc hướng, khiến bạn ngồi mò lỗi nhập liệu cả tiếng đồng hồ không ra.

Nguyên tắc thực chiến: **chỉ bắt đúng những loại lỗi bạn đã lường trước và biết cách xử lý**. Những lỗi do bug trong code cứ để nó nổ ra để phát hiện và sửa sớm.

Một khối `try` có thể đi kèm nhiều nhánh `except`, hoặc gộp nhiều loại lỗi chung cách xử lý vào một tuple:

```python
prices = {"Kiếm": 250, "Khiên": 180}

def price_per_slot(item: str, slots: int) -> int | None:
    try:
        return prices[item] // slots
    except KeyError:
        print(f"Tiệm không bán {item}")
    except ZeroDivisionError:
        print("Số ô phải lớn hơn 0")
    return None

print(price_per_slot("Kiếm", 2))   # 125
price_per_slot("Cung", 2)          # Tiệm không bán Cung
price_per_slot("Khiên", 0)         # Số ô phải lớn hơn 0
```

Nếu hai lỗi có chung cách xử lý, bạn gộp gọn thành `except (ValueError, TypeError):`.

## Giữ lại chi tiết lỗi với `as`

Muốn lấy thông điệp gốc của lỗi để in hoặc ghi vào file log, gắn biến bằng `as`:

```python
from pathlib import Path

try:
    content = Path("save.json").read_text(encoding="utf-8")
except FileNotFoundError as err:
    print(f"Không tìm thấy file: {err.filename}")
# Không tìm thấy file: save.json
```

## Khối `else`: thu hẹp phạm vi của `try`

Khối `else` chỉ chạy khi khối `try` thực thi **trọn vẹn không có lỗi nào**:

```python
raw = "3"
try:
    potions = int(raw)
except ValueError:
    print("Số lượng không hợp lệ")
else:
    print(f"Đã thêm {potions} bình máu vào túi")
# Đã thêm 3 bình máu vào túi
```

Tách phần xử lý sau khi thành công xuống `else` giúp khối `try` ngắn hết mức có thể, chỉ bọc đúng dòng có khả năng sinh lỗi, tránh trường hợp một `ValueError` vô tình xảy ra ở đoạn xử lý phía sau lại bị nhánh `except` bắt nhầm.

## `finally` và chủ động ném lỗi với `raise`

Khối `finally` **luôn luôn chạy** bất kể `try` thành công, có lỗi được bắt hay thậm chí có lỗi không bắt được. Nó dùng cho thao tác dọn dẹp bắt buộc (như đóng kết nối mạng, ẩn màn hình chờ, xóa file tạm). Còn với việc mở file thì khối `with` ở bài [Đọc ghi file](/docs/python/doc-ghi-file) đã tự lo đóng giúp bạn rồi.

Khi viết hàm thư viện hoặc bước kiểm tra dữ liệu, nếu phát hiện đầu vào vô lý mà bản thân hàm không thể tự giải quyết, bạn chủ động ném lỗi ra bằng `raise`:

```python
def load_level(level_id: int) -> None:
    print(f"Mở màn hình tải level {level_id}...")
    try:
        if level_id < 1 or level_id > 3:
            raise ValueError(f"Level {level_id} chưa tồn tại")
        print("Tải dữ liệu thành công")
    except ValueError as err:
        print("Không tải được:", err)
    finally:
        print("Đóng màn hình tải")

load_level(2)
# Mở màn hình tải level 2...
# Tải dữ liệu thành công
# Đóng màn hình tải

load_level(5)
# Mở màn hình tải level 5...
# Không tải được: Level 5 chưa tồn tại
# Đóng màn hình tải
```

## Bài tập tổng kết

Viết hàm `load_gold(path)` đọc số vàng từ một file text (mặc định `"gold.txt"`). Dùng `pathlib.Path` kết hợp `try / except / else`:

- Nếu file chưa tồn tại (`FileNotFoundError`), trả về `0`.
- Nếu nội dung file bị hỏng không ép sang `int` được (`ValueError`), in `"File lưu bị hỏng"` và trả về `0`.
- Nếu đọc thành công, dùng nhánh `else` để in `"Tải dữ liệu thành công"` rồi trả về số vàng.

<details>
<summary>Xem đáp án</summary>

```python
from pathlib import Path

def load_gold(file_path: str = "gold.txt") -> int:
    path = Path(file_path)
    try:
        gold = int(path.read_text(encoding="utf-8").strip())
    except FileNotFoundError:
        return 0
    except ValueError:
        print("File lưu bị hỏng")
        return 0
    else:
        print("Tải dữ liệu thành công")
        return gold

print(load_gold())  # 0 nếu chưa có gold.txt
```

Thử tạo `gold.txt` chứa `250` rồi chạy lại sẽ thấy in `"Tải dữ liệu thành công"` và `250`; đổi nội dung thành `abc` sẽ in `"File lưu bị hỏng"` và `0`.

</details>
