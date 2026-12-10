---
title: "Giới thiệu Python 3"
description: "Python là gì, vì sao nên học Python 3.12 và những ứng dụng thực tế của Python trong viết tool game, tự động hóa, script Blender và AI."
section: "Bắt đầu"
order: 1
tags: ["python", "giới thiệu", "python 3", "nhập môn", "automation"]
---

Hello anh em, lại là Bill đây. Chào mừng mọi người đến với bộ tài liệu Python 3.12 mà mình biên soạn cho những bạn mới nhập môn lập trình, cũng như các anh em làm game hoặc 3D muốn trang bị thêm một công cụ viết script thật nhanh gọn.

Python là một ngôn ngữ lập trình thông dịch, cú pháp đọc gần như tiếng Anh và không bắt buộc khai báo kiểu dữ liệu rườm rà. Với người mới, Python giúp tập trung vào tư duy giải quyết vấn đề thay vì vật lộn với hàng tá dấu ngoặc hay lỗi biên dịch. Còn với người đã đi làm, Python giống như một con dao đa năng: đụng việc gì lặp đi lặp lại trên máy tính là lôi ra viết vài chục dòng chạy luôn.

## Python trông gọn tới mức nào

Một chương trình Python hoàn chỉnh chỉ cần vài dòng thẳng từ trên xuống dưới, không cần khung `class`, không cần `main()`, cũng chẳng có dấu chấm phẩy cuối dòng:

```python
hp = 100
damage = 30
hp = hp - damage

print(f"Máu còn lại: {hp}")  # Máu còn lại: 70
```

Nếu anh em từng tiếp xúc với C# bên Unity, có thể thấy cùng một logic nhưng viết bằng Python ngắn hơn đáng kể. Đổi lại, Python chạy chậm hơn C# và nhiều lỗi chỉ lộ ra khi chạy đúng tới dòng đó, chứ không được trình biên dịch chặn trước như C#. Vì vậy, mỗi ngôn ngữ có một đất diễn riêng.

## Python được dùng ở đâu trong công việc thực tế

Trong mảng làm game, ít ai dùng Python để viết gameplay chính cho game thương mại (Unity dùng C#, Unreal dùng C++). Tuy nhiên, xoay quanh quy trình sản xuất game và phần mềm, Python xuất hiện ở khắp mọi nơi:

- **Viết tool xử lý asset:** Đổi tên hàng trăm file sprite, kiểm tra xem thư mục texture có ảnh nào sai kích thước không, hay xuất dữ liệu bảng cân bằng từ Excel/CSV sang JSON cho Unity đọc. Với thư viện chuẩn như `pathlib`, mấy việc này thường chỉ mất khoảng mười dòng code:

```python
from pathlib import Path

sprite_dir = Path("sprites")
for file_path in sprite_dir.glob("*.png"):
    print("Tìm thấy sprite:", file_path.name)
```

- **Script trong Blender và phần mềm 3D:** Blender tích hợp sẵn Python (module `bpy`) để tạo mesh theo quy luật, gán vật liệu hàng loạt, đổi tên bone hay tự động export FBX sang Unity. Artist hay Tech Artist biết thêm Python sẽ tiết kiệm được hàng giờ bấm chuột lặp đi lặp lại.
- **Tự động hóa tác vụ (Automation):** Kéo dữ liệu từ API, dọn dẹp thư mục build, chạy kiểm tra định kỳ hoặc gửi thông báo tự động lên Discord/Slack khi build xong.
- **AI và xử lý dữ liệu:** Hệ sinh thái mạnh nhất của Python hiện tại nằm ở mảng dữ liệu và trí tuệ nhân tạo (PyTorch, pandas, scikit-learn, OpenCV). Khi cần thử nghiệm một mô hình nhỏ hoặc xử lý ảnh hàng loạt, gần như chắc chắn anh em sẽ đụng Python.

## Hai cách chạy code Python

Khi làm việc với Python, anh em sẽ dùng hai chế độ chính:

1. **Chế độ tương tác (REPL):** Mở terminal, gõ `python` rồi bấm Enter. Thấy dấu nhắc `>>>` hiện ra là bạn có thể gõ từng dòng và xem kết quả ngay lập tức. Rất tiện lúc cần thử nhanh một phép toán hay kiểm tra cách một hàm hoạt động:

```python
>>> 2 + 3
5
>>> "Slime" * 3
'SlimeSlimeSlime'
```

2. **Chạy file `.py`:** Lưu toàn bộ code vào một file (ví dụ `rename_assets.py`) rồi chạy từ terminal hoặc VS Code. Mọi tool và dự án thật đều đi theo cách này.

Một điểm nhỏ cần nhớ khi tra cứu trên mạng: đừng chép nhầm code **Python 2** (ví dụ `print "Hello"` không có ngoặc tròn). Python 2 đã ngừng hỗ trợ từ năm 2020 rồi; nếu dán vào Python 3, máy sẽ báo ngay `SyntaxError`. Toàn bộ tài liệu ở đây đều viết và kiểm chứng trên **Python 3.12+**.

## Lộ trình đọc bộ tài liệu

Các bài viết được sắp xếp tăng dần để anh em tiện theo dõi từ con số 0:

1. **Chuẩn bị môi trường và nền tảng:** [Cài đặt Python trên Windows](/docs/python/cai-dat), [Cú pháp Python](/docs/python/cu-phap).
2. **Dữ liệu và biểu thức:** [Biến](/docs/python/bien), [Kiểu dữ liệu](/docs/python/kieu-du-lieu), [Số](/docs/python/so), [Ép kiểu](/docs/python/ep-kieu), [Chuỗi](/docs/python/chuoi), [Bool và toán tử](/docs/python/bool-va-toan-tu).
3. **Cấu trúc gom dữ liệu:** [List](/docs/python/list), [Tuple](/docs/python/tuple), [Set](/docs/python/set), [Dictionary](/docs/python/dictionary).
4. **Điều khiển luồng và tổ chức code:** [If else](/docs/python/if-else), vòng lặp, hàm, class, đọc ghi file và bắt lỗi.

Lời khuyên duy nhất của mình trước khi bắt đầu là anh em hãy tự gõ lại các đoạn code thay vì chỉ đọc lướt. Gõ sai vài lần rồi tự sửa lỗi là cách nhớ cú pháp nhanh nhất. Giờ mình cùng sang bài [Cài đặt Python trên Windows](/docs/python/cai-dat) để dựng môi trường chạy thử luôn nhé.
