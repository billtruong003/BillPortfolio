---
title: "Cài đặt Python trên Windows và VS Code"
description: "Hướng dẫn cài đặt Python 3.12 trên Windows chi tiết: thêm Python vào PATH, chạy lệnh python và py, cài VS Code và sửa lỗi python is not recognized."
section: "Bắt đầu"
order: 2
tags: ["cài đặt python", "python 3.12", "vs code", "windows", "path"]
---

Trước khi viết dòng script đầu tiên, máy tính của bạn cần có trình thông dịch Python để đọc và chạy file `.py`. Bài này sẽ hướng dẫn anh em cài **Python 3.12** trên Windows, thiết lập **VS Code** gọn nhẹ và xử lý luôn vài lỗi môi trường kinh điển mà người mới rất hay vướng phải.

## 1. Tải và cài đặt Python 3.12

Chỗ dễ trượt nhất khi cài Python trên Windows không nằm ở bước nào phức tạp cả, mà ở đúng một ô checkbox nhỏ xíu ngay màn hình đầu tiên. Nếu bấm Next vội mà quên đánh dấu ô đó, lát nữa mở terminal lên gõ `python` máy sẽ không nhận ra lệnh.

Anh em làm lần lượt theo các bước sau:

1. Truy cập `python.org`, vào mục **Downloads** rồi chọn tải bản **Python 3.12** cho Windows (thường là file `python-3.12.x-amd64.exe`). Nếu máy bạn đã có bản mới hơn như 3.13 thì cứ yên tâm dùng tiếp, toàn bộ code trong loạt bài vẫn chạy bình thường.
2. Mở file vừa tải. Ở góc dưới cửa sổ cài đặt, **đánh dấu vào ô `Add python.exe to PATH`**.
3. Bấm **Install Now** và chờ tiến trình chạy xong.

Hiểu đơn giản, `PATH` là danh sách thư mục mà Windows sẽ tự đi tìm mỗi khi bạn gõ tên một lệnh trong terminal. Đưa Python vào `PATH` giúp anh em đứng ở bất kỳ ổ đĩa hay thư mục dự án nào cũng gọi được lệnh `python`.

## 2. Kiểm tra trên PowerShell

Cài xong, anh em mở một cửa sổ **PowerShell** mới (nhấn phím Windows, gõ `powershell` rồi Enter) và kiểm tra phiên bản:

```bash
python --version
```

Nếu màn hình trả về `Python 3.12.x` là ngon lành rồi. Ngoài lệnh `python`, bộ cài trên Windows còn đi kèm tiện ích `py` (Python Launcher). Sau này khi máy bạn cài cùng lúc nhiều bản Python cho các dự án hoặc tool khác nhau (ví dụ một bản cho script nội bộ, một bản khớp với Blender), lệnh `py` cực kỳ tiện để chọn đích danh phiên bản cần chạy:

```bash
py --version
py -3.12 --version
```

Trong các bài tiếp theo, mình sẽ viết lệnh `python` làm chuẩn. Nếu máy bạn quen gọi `py` thì cứ dùng `py` thay thế, kết quả như nhau.

> **Lỗi hay gặp:** gõ `python` mà nhận thông báo `'python' is not recognized` (hoặc PowerShell báo `The term 'python' is not recognized`). Có hai nguyên nhân phổ biến nhất:
>
> 1. **Quên tick `Add python.exe to PATH`:** Mở lại file cài đặt vừa tải, chọn **Modify**, bấm Next và đánh dấu **Add Python to environment variables**. Xong xuôi nhớ đóng hẳn cửa sổ terminal cũ, mở cửa sổ mới để Windows nạp lại `PATH`.
> 2. **Windows tự mở Microsoft Store khi gõ `python`:** Đây là shortcut mặc định của Windows. Anh em vào **Settings**, tìm mục **App execution aliases**, rồi tắt hai công tắc của `python.exe` và `python3.exe` đi là hết.

## 3. Thử nhanh chế độ tương tác (REPL)

Gõ mỗi chữ `python` rồi Enter, bạn sẽ bước vào chế độ tương tác với dấu nhắc `>>>`:

```python
>>> print("Xin chào từ Python 3.12")
Xin chào từ Python 3.12
>>> 1920 / 16
120.0
>>> exit()
```

Mỗi khi cần tính nhẩm nhanh tỉ lệ màn hình, thử một hàm cắt chuỗi hay kiểm tra kết quả của một biểu thức, mở REPL lên thử vài giây rồi gõ `exit()` (hoặc nhấn `Ctrl+Z` rồi Enter trên Windows) để thoát rất tiện.

## 4. Cài VS Code và Python Extension

Để viết các script dài hơn và tổ chức thư mục rõ ràng, VS Code là lựa chọn rất hợp lý vì nhẹ, miễn phí và hỗ trợ Python cực tốt:

1. Tải và cài đặt VS Code tại `code.visualstudio.com`.
2. Mở VS Code, nhấn `Ctrl+Shift+X` để mở mục Extensions.
3. Tìm extension **Python** của Microsoft và bấm **Install**.

Extension này sẽ lo hết phần tô màu cú pháp, gợi ý code khi gõ, báo lỗi sớm và thêm nút chạy nhanh ngay góc trình soạn thảo.

## 5. Viết và chạy file `.py` đầu tiên

Anh em tạo một thư mục thực hành, ví dụ `D:\hoc-python`, sau đó mở thư mục đó trong VS Code qua menu **File > Open Folder**. Tạo file mới đặt tên là `main.py` và gõ đoạn code sau:

```python
player_name = "Aki"
level = 1
gold = 120

print(f"Người chơi: {player_name} (Lv.{level})")
print(f"Vàng khởi đầu: {gold}")
```

Lưu file (`Ctrl+S`), sau đó chạy bằng một trong hai cách:

- Bấm biểu tượng nút Play (hình tam giác) ở góc trên bên phải cửa sổ VS Code.
- Mở terminal tích hợp ngay trong VS Code (nhấn `` Ctrl+` ``) và chạy lệnh:

```bash
python main.py
```

Kết quả sẽ hiện ngay bên dưới terminal:

```text
Người chơi: Aki (Lv.1)
Vàng khởi đầu: 120
```

Có hai chi tiết nhỏ mình hay nhắc các bạn mới để tránh tốn thời gian gỡ lỗi oan:

- **Đứng sai thư mục:** Nếu terminal báo `can't open file ... No such file or directory`, nghĩa là terminal đang ở thư mục khác chứ chưa vào thư mục chứa `main.py`. Dùng lệnh `cd` để đi tới đúng chỗ rồi chạy lại.
- **Đặt tên file trùng thư viện chuẩn:** Tránh đặt tên file thực hành là `random.py`, `json.py`, `math.py` hay `os.py`. Đến lúc bạn viết `import random`, Python sẽ ưu tiên nạp chính file của bạn thay vì thư viện gốc và sinh ra những lỗi rất khó hiểu. Cứ đặt tên rõ ràng như `main.py`, `hero_test.py` hay `rename_tool.py` là an toàn nhất.

Môi trường đã sẵn sàng hết rồi, anh em sang bài tiếp theo để làm quen với [Cú pháp Python](/docs/python/cu-phap) nhé.
