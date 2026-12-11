---
title: "Module và pip trong Python"
description: "Cách tổ chức code với module và import trong Python 3, dùng if __name__ == '__main__', cài thư viện bằng python -m pip và tách môi trường dự án với venv."
section: "Công cụ"
order: 21
tags: ["module", "import", "pip", "venv", "requirements", "python"]
---

Lý do lớn nhất khiến Python cực kỳ mạnh cho automation, viết tool CLI hay xử lý dữ liệu là câu "batteries included": cài xong Python là bạn đã có sẵn hàng trăm module chuẩn trong máy (đọc JSON, thao tác đường dẫn, tạo số ngẫu nhiên, xử lý thời gian...). Chưa đủ thì cài thêm thư viện ngoài từ PyPI qua `pip`. Biết cách tận dụng hệ sinh thái này giúp bạn tiết kiệm hàng giờ viết lại những thứ người khác đã tối ưu sẵn.

## `import` module từ thư viện chuẩn

Mỗi file `.py` trong Python được xem là một **module**. Để dùng module có sẵn như `random`:

```python
import random

damage = random.randint(10, 20)   # số nguyên từ 10 đến 20 (tính cả hai đầu)
loot = random.choice(["Kiếm", "Khiên", "Vàng"])
print(damage, loot)  # ví dụ: 14 Khiên
```

Nếu chỉ cần một vài hàm cụ thể và muốn gọi ngắn gọn hơn, dùng `from ... import`:

```python
from random import randint, choice

is_crit = randint(1, 100) <= 15
print(is_crit)
```

Còn khi tên module hơi dài, bạn đặt bí danh bằng `as`:

```python
import datetime as dt

print(dt.date.today())  # ví dụ: 2026-09-27
```

Một số module chuẩn anh em sẽ đụng gần như mỗi tuần: `pathlib`, `json`, `csv`, `random`, `math`, `datetime`, `subprocess`, `argparse`.

> **Lỗi hay gặp:** Đặt tên file trùng với tên module chuẩn. Nếu bạn tạo một file tên là `random.py` rồi bên trong gõ `import random`, Python sẽ import ngược lại chính file của bạn thay vì module chuẩn, dẫn tới `AttributeError: module 'random' has no attribute 'randint'`. Đổi tên file (ví dụ `dice_roller.py`) và xóa thư mục `__pycache__` sinh ra cạnh đó là hết ngay.

## Tự tách code thành nhiều module

Khi script vượt quá 150-200 dòng, gom mọi thứ vào một file bắt đầu khó tìm. Bạn chỉ cần tách các hàm liên quan ra một file `.py` khác trong cùng thư mục rồi `import` theo tên file (bỏ đuôi `.py`).

`combat.py`:

```python
BASE_CRIT = 1.5

def calc_damage(attack: int, defense: int) -> int:
    return max(attack - defense, 1)

def crit_damage(damage: int) -> int:
    return int(damage * BASE_CRIT)
```

`main.py`:

```python
import combat

dmg = combat.calc_damage(50, 20)
print(dmg)                       # 30
print(combat.crit_damage(dmg))   # 45
print(combat.BASE_CRIT)          # 1.5
```

Chạy `python main.py` trong cùng thư mục chứa hai file là chạy mượt.

## Ý nghĩa của `if __name__ == "__main__":`

Khi `main.py` chạy dòng `import combat`, Python thực thi **toàn bộ** mã nguồn cấp ngoài cùng bên trong `combat.py`. Nếu bạn để vài dòng `print(...)` thử nghiệm ở cuối `combat.py`, chúng sẽ tự động in lung tung mỗi lần file khác import `combat`.

Giải pháp chuẩn là bọc đoạn code chạy thử vào khối `if __name__ == "__main__":`:

```python
def calc_damage(attack: int, defense: int) -> int:
    return max(attack - defense, 1)

if __name__ == "__main__":
    # Chỉ chạy khi gõ trực tiếp: python combat.py
    print("Test:", calc_damage(50, 20))
```

Khi chạy trực tiếp `python combat.py`, biến đặc biệt `__name__` có giá trị `"__main__"`. Còn khi bị file khác `import`, `__name__` mang tên module (`"combat"`), nên khối test bên dưới được bỏ qua gọn gàng.

## Cài thư viện ngoài với `pip`

`pip` tải thư viện từ kho PyPI (ví dụ `pillow` để xử lý ảnh hàng loạt, `requests` để gọi API, `rich` để in terminal đẹp mắt):

```bash
python -m pip install pillow
```

Bill luôn khuyên anh em gõ `python -m pip` thay vì gõ trơn `pip`. Trên máy Windows cài nhiều phiên bản Python, lệnh `pip` rời đôi khi cài thư viện vào một bản Python khác với bản mà `python` đang chạy, dẫn tới lỗi rất khó chịu là cài xong vẫn báo `ModuleNotFoundError`.

Một vài lệnh quản lý gói cơ bản:

```bash
python -m pip list                    # xem danh sách thư viện đã cài
python -m pip install --upgrade pillow
python -m pip uninstall pillow
```

## Cô lập từng dự án bằng môi trường ảo (`venv`)

Nếu dự án A cần `pillow` bản 9 còn dự án B cần bản 11, cài chung tất cả vào Python hệ thống sẽ sớm gây xung đột. Thói quen chuẩn khi bắt đầu bất kỳ dự án Python nào là tạo một môi trường ảo `.venv` nằm gọn trong thư mục dự án:

```bash
# Tạo môi trường ảo
python -m venv .venv
```

Kích hoạt môi trường ảo theo hệ điều hành bạn đang dùng:

```bash
# Windows (Command Prompt)
.venv\Scripts\activate.bat

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

Kích hoạt thành công, đầu dòng terminal sẽ hiện tiền tố `(.venv)`. Từ lúc này mọi lệnh `python -m pip install` chỉ cài vào riêng `.venv` của dự án đó. Muốn thoát môi trường ảo, gõ `deactivate`.

Nếu PowerShell trên Windows báo lỗi chặn chạy script (`running scripts is disabled on this system`), bạn có thể chuyển sang Command Prompt, hoặc mở thư mục dự án trong VS Code, nhấn `Ctrl + Shift + P`, tìm **Python: Select Interpreter** rồi chọn thẳng file Python nằm trong `.venv` là VS Code tự kích hoạt cho bạn.

Khi muốn chia sẻ dự án cho đồng đội hoặc đưa lên Git, xuất danh sách thư viện ra file `requirements.txt` (nhớ thêm `.venv/` vào `.gitignore`, không bao giờ commit cả thư mục `.venv` lên Git):

```bash
python -m pip freeze > requirements.txt
# Ở máy khác, tạo .venv mới rồi cài lại đúng y hệt:
python -m pip install -r requirements.txt
```

## Thực hành nhanh

Tạo file `loot.py` chứa hàm `roll_chest()` trả về ngẫu nhiên một món trong `["Vàng", "Bình máu", "Kiếm hiếm"]`, kèm đoạn test trong `if __name__ == "__main__":`. Sau đó tạo `main.py` import `roll_chest`, gọi 3 lần và kiểm chứng rằng đoạn test của `loot.py` không bị chạy kèm.

<details>
<summary>Xem đáp án</summary>

`loot.py`:

```python
import random

def roll_chest() -> str:
    return random.choice(["Vàng", "Bình máu", "Kiếm hiếm"])

if __name__ == "__main__":
    print("Chạy thử loot.py:", roll_chest())
```

`main.py`:

```python
from loot import roll_chest

for i in range(1, 4):
    print(f"Rương {i}: {roll_chest()}")
```

</details>
