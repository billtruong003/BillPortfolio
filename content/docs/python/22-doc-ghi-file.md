---
title: "Đọc ghi file trong Python"
description: "Đọc ghi file text và JSON trong Python 3.12+: dùng pathlib.Path xử lý đường dẫn hiện đại, with open(..., encoding='utf-8') an toàn và json.dump/load cho dữ liệu cấu trúc."
section: "Công cụ"
order: 22
tags: ["file", "pathlib", "open", "with", "json", "python"]
---

Mọi biến trong RAM đều bay sạch ngay khi chương trình kết thúc. Muốn giữ lại điểm cao, ghi log cho tool build, lưu cấu hình hay quét hàng trăm file asset trong dự án game, bạn phải làm việc với hệ thống file. Với Python 3 hiện đại, combo ngon nhất để xử lý file là `pathlib.Path`, khối `with open(...)` và module `json`.

## Thao tác đường dẫn hiện đại với `pathlib.Path`

Ngày xưa code Python hay dùng `os.path.join` và `os.path.exists` khá rườm rà. Từ Python 3.4 trở đi (đặc biệt mượt ở Python 3.12+), thư viện chuẩn `pathlib` giúp thao tác đường dẫn rõ ràng và chạy đồng nhất trên cả Windows lẫn macOS/Linux:

```python
from pathlib import Path

save_dir = Path("saves")
save_dir.mkdir(parents=True, exist_ok=True)  # tạo thư mục nếu chưa có

log_file = save_dir / "battle_log.txt"       # nối đường dẫn bằng dấu /
print(log_file)           # saves\battle_log.txt (trên Windows)
print(log_file.exists())  # True hoặc False
```

Dấu `/` giữa `Path` và chuỗi không phải phép chia, mà là toán tử ghép đường dẫn tự động chọn đúng dấu `\` hay `/` theo hệ điều hành.

`Path` còn cực kỳ tiện khi bạn viết script quét thư mục asset:

```python
from pathlib import Path

assets_dir = Path("assets")
for png_file in assets_dir.glob("*.png"):
    print(png_file.stem, "->", png_file.suffix)
```

## Mở file an toàn với `with open(...)`

Luôn dùng khối `with` khi mở file. Ra khỏi khối `with`, Python tự động đóng file và đẩy dữ liệu xuống đĩa, kể cả khi bên trong có xảy ra lỗi.

```python
with open("battle_log.txt", "w", encoding="utf-8") as file:
    file.write("Trận 1: thắng Slime\n")

with open("battle_log.txt", "a", encoding="utf-8") as file:
    file.write("Trận 2: thua Orc\n")
```

Ba tham số của `open()` bạn cần nắm chắc:

- **Đường dẫn file:** có thể truyền chuỗi hoặc thẳng một đối tượng `Path`.
- **Chế độ mở:** `"r"` đọc (mặc định), `"w"` tạo mới hoặc xóa sạch nội dung cũ để ghi đè, `"a"` giữ nguyên nội dung cũ và ghi nối vào cuối.
- **`encoding="utf-8"`:** đặc biệt quan trọng trên Windows. Nếu bỏ qua tham số này, tiếng Việt có dấu rất dễ bị biến thành ký tự lỗi hoặc văng `UnicodeDecodeError`.

Chú ý nhỏ: `file.write()` không tự xuống dòng (phải tự thêm `\n`) và chỉ nhận chuỗi `str` (muốn ghi số thì bọc `str(score)` hoặc dùng f-string).

## Đọc file text: toàn bộ hay từng dòng?

Với file cấu hình nhỏ, bạn đọc gọn cả file trong một lần bằng `.read()` hoặc dùng luôn `Path.read_text()` / `Path.write_text()`:

```python
from pathlib import Path

log_path = Path("battle_log.txt")
content = log_path.read_text(encoding="utf-8")
print(content)
```

Nhưng nếu file log nặng vài trăm MB, đọc tất cả vào RAM một lúc rất tốn bộ nhớ. Khi đó duyệt từng dòng trực tiếp trên đối tượng `file` sẽ nhẹ hơn nhiều:

```python
with open("battle_log.txt", encoding="utf-8") as file:
    for line in file:
        print(line.strip())
# Trận 1: thắng Slime
# Trận 2: thua Orc
```

Mỗi dòng đọc từ file luôn kèm sẵn ký tự xuống dòng `\n` ở cuối, gọi `.strip()` giúp dọn sạch nó để `print()` không in thừa dòng trống.

## Lưu điểm cao: ví dụ kết hợp `Path` và file text

```python
from pathlib import Path

HIGHSCORE_PATH = Path("highscore.txt")

def load_highscore() -> int:
    if not HIGHSCORE_PATH.exists():
        return 0
    return int(HIGHSCORE_PATH.read_text(encoding="utf-8").strip())

def save_highscore(score: int) -> None:
    HIGHSCORE_PATH.write_text(str(score), encoding="utf-8")

best = load_highscore()
score = 1350

if score > best:
    print(f"Kỷ lục mới! {best} -> {score}")
    save_highscore(score)
else:
    print(f"Kỷ lục hiện tại vẫn là {best}")
```

Nhớ bước [ép kiểu](/docs/python/ep-kieu) `int(...)` khi đọc từ file text: dữ liệu đọc lên từ file text lúc nào cũng là chuỗi `str`.

## Lưu dữ liệu có cấu trúc bằng JSON

File text chỉ hợp cho log hoặc một giá trị đơn lẻ. Khi cần lưu cả hồ sơ nhân vật, danh sách kho đồ hay manifest cấu hình có nhiều tầng, tự quy ước từng dòng rất dễ rối. JSON là định dạng chuẩn tương thích gần như hoàn hảo với [dictionary](/docs/python/dictionary) và [list](/docs/python/list) trong Python.

Ghi xuống file bằng `json.dump`:

```python
import json
from pathlib import Path

save_data = {
    "name": "Aki",
    "level": 12,
    "gold": 3400,
    "inventory": ["Kiếm sắt", "Bình máu", "Bình máu"],
}

save_path = Path("save.json")
with save_path.open("w", encoding="utf-8") as file:
    json.dump(save_data, file, ensure_ascii=False, indent=2)
```

Hai tùy chọn anh em gần như lúc nào cũng nên truyền kèm:

- `indent=2`: định dạng file JSON xuống dòng thụt lề cho dễ đọc bằng mắt thường.
- `ensure_ascii=False`: giữ nguyên tiếng Việt có dấu thay vì mã hóa thành chuỗi `\u1ebfm`.

Đọc ngược lại thành `dict` bằng `json.load`:

```python
import json
from pathlib import Path

with Path("save.json").open(encoding="utf-8") as file:
    loaded = json.load(file)

print(loaded["name"])            # Aki
print(loaded["level"] + 1)       # 13 (JSON tự giữ đúng kiểu int)
print(len(loaded["inventory"]))  # 3
```

Giới hạn của JSON là chỉ lưu được các kiểu cơ bản: `dict`, `list`, `str`, `int`, `float`, `bool`, `None` (`tuple` khi lưu sẽ biến thành `list`). Nếu bạn truyền thẳng object của một [class](/docs/python/class-va-object) tự viết vào `json.dump`, Python sẽ báo `TypeError: Object of type ... is not JSON serializable`; bạn cần chuyển nó về `dict` trước khi ghi.

Mọi thứ đều ổn khi file tồn tại và đúng định dạng. Nhưng lỡ người dùng xóa nhầm `save.json` hoặc sửa tay làm hỏng cú pháp JSON thì sao? Bài cuối cùng của chuỗi Python cơ bản, [Try except trong Python](/docs/python/try-except), sẽ chỉ bạn cách đón và xử lý gọn những tình huống đó mà không làm sập chương trình.
