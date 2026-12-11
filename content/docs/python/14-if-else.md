---
title: "If else trong Python"
description: "Câu lệnh điều kiện trong Python 3: cách dùng if, elif, else, tránh bẫy thứ tự điều kiện, làm phẳng nhánh lồng nhau, biểu thức điều kiện một dòng và match case."
section: "Điều khiển luồng"
order: 14
tags: ["if", "elif", "else", "match", "điều kiện", "python"]
---

Từ bài này, chương trình của anh em bắt đầu biết tự ra quyết định thay vì cứ chạy thẳng tuột từ trên xuống dưới. Đủ vàng thì mua đồ, file ảnh vượt quá dung lượng cho phép thì nén lại, người dùng gõ lệnh nào trên terminal thì chạy đúng nhánh đó: mọi logic phân luồng trong Python đều xoay quanh `if`, `elif`, `else` và từ Python 3.10 trở lên có thêm `match / case`.

## Cơ bản với if và else

Cú pháp của `if` gồm điều kiện (bất kỳ biểu thức nào đánh giá ra `True` hoặc `False`, xem lại [Bool và toán tử](/docs/python/bool-va-toan-tu)), dấu hai chấm `:`, rồi khối lệnh bên dưới thụt vào 4 dấu cách:

```python
file_size_kb = 2400
limit_kb = 1024

if file_size_kb > limit_kb:
    print("Ảnh nặng quá, cần nén trước khi đưa vào game")
else:
    print("Dung lượng ổn, giữ nguyên")
# Ảnh nặng quá, cần nén trước khi đưa vào game
```

Hai lỗi cú pháp người mới hay vướng nhất ở đây là quên dấu `:` cuối dòng `if` / `else` (`SyntaxError`) hoặc thụt lề không đều (`IndentationError`). Nếu thấy Python báo lỗi ngay dòng dưới `if`, cứ nhìn lại hai chỗ này trước tiên.

## Rẽ nhiều nhánh với elif

Khi có từ ba kịch bản trở lên, ta nối thêm `elif` (viết tắt của "else if"). Python kiểm tra lần lượt từ trên xuống, gặp điều kiện đúng đầu tiên là chạy khối đó rồi **bỏ qua toàn bộ các nhánh còn lại**.

```python
hp = 45

if hp > 70:
    status = "Khỏe"
elif hp > 30:
    status = "Bị thương"
elif hp > 0:
    status = "Nguy kịch"
else:
    status = "Đã gục"

print(status)  # Bị thương
```

Tuy `hp = 45` cũng lớn hơn `0`, nhưng vì `hp > 30` đã khớp trước nên nhánh `"Nguy kịch"` không bao giờ được xét tới.

Chính cơ chế "khớp đầu tiên là dừng" tạo ra một lỗi logic rất dễ gặp: đặt điều kiện rộng lên trước điều kiện hẹp.

```python
score = 950

if score >= 500:
    rank = "B"
elif score >= 900:
    rank = "A"   # nhánh này chết luôn, không bao giờ chạy tới
print(rank)      # B
```

Vì `950 >= 500` đã đúng ngay từ dòng đầu, người chơi 950 điểm lại bị xếp hạng B. Quy tắc nằm lòng: với các khoảng giá trị lồng nhau, luôn sắp điều kiện từ hẹp đến rộng (`>= 900` trước, `>= 500` sau).

Một lỗi khác là viết nhiều `if` rời rạc trong khi các trường hợp đáng lẽ loại trừ nhau:

```python
hp = 80
if hp > 70:
    print("Khỏe")
if hp > 30:
    print("Bị thương")
# Khỏe
# Bị thương
```

Hai câu `if` đứng độc lập nên Python kiểm tra cả hai và in ra cả hai dòng. Chỉ cần đổi `if` thứ hai thành `elif` là hết lỗi ngay.

## Làm phẳng các nhánh lồng nhau

Đặt `if` bên trong `if` hoàn toàn hợp lệ, nhưng lồng 3-4 tầng tạo ra hình mũi tên đọc rất mệt mắt. Khi kiểm tra nhiều điều kiện đồng thời, gộp bằng `and` thường sáng sủa hơn hẳn:

```python
has_key = True
level = 12
is_banned = False

# Lồng nhiều tầng, khó theo dõi
if has_key:
    if level >= 10:
        if not is_banned:
            print("Mở cổng")

# Gộp gọn một cấp
if has_key and level >= 10 and not is_banned:
    print("Mở cổng")
```

Sau này khi viết [hàm](/docs/python/ham), anh em sẽ còn gặp một kỹ thuật cực sạch nữa là **guard clause**: kiểm tra các điều kiện sai rồi `return` sớm ngay đầu hàm, để phần logic chính nằm phẳng hoàn toàn ở cuối.

## Biểu thức điều kiện một dòng

Khi chỉ cần chọn nhanh một trong hai giá trị để gán vào biến, Python có cú pháp một dòng (ternary expression):

```python
hp = 15
status = "Nguy kịch" if hp < 20 else "Ổn"
print(status)  # Nguy kịch
```

Đọc xuôi y như câu tiếng Anh: `status` là `"Nguy kịch"` nếu `hp < 20`, ngược lại là `"Ổn"`. Các bạn chỉ nên dùng kiểu này khi cả dòng ngắn gọn dễ đọc; hễ cần lồng thêm điều kiện hoặc xử lý nhiều lệnh, cứ quay về `if / else` nhiều dòng cho lành.

## Pattern matching với match / case

Từ Python 3.10 trở đi, Python bổ sung câu lệnh `match / case`. Nếu bạn viết tool CLI xử lý lệnh từ terminal hoặc phân loại hành động nhân vật theo các giá trị cố định, `match` gọn và sạch hơn chuỗi `elif` dài dằng dặc:

```python
command = "build"

match command:
    case "build":
        print("Đang đóng gói asset...")  # Đang đóng gói asset...
    case "clean":
        print("Đang dọn thư mục tạm...")
    case "quit" | "exit":
        print("Thoát công cụ")
    case _:
        print(f"Không hiểu lệnh: {command}")
```

Vài điểm cần nhớ với `match`:

- Dấu `|` gộp nhiều giá trị có cùng cách xử lý vào chung một nhánh (`"quit"` hay `"exit"` đều thoát).
- `case _:` đóng vai trò nhánh mặc định (như `else`), khớp với mọi giá trị chưa rơi vào các nhánh trên.
- Khớp nhánh nào thì chạy nhánh đó rồi thoát ngay, không cần `break` như `switch` trong C# hay JavaScript.

Hay hơn nữa, `match` trong Python còn tách được cả cấu trúc list hay tuple. Ví dụ tách nhanh một dòng lệnh CLI có kèm tham số:

```python
args = ["export", "hero.png", "webp"]

match args:
    case ["export", filename, fmt]:
        print(f"Xuất {filename} sang định dạng {fmt}")
    case ["export", filename]:
        print(f"Xuất {filename} sang định dạng mặc định png")
    case _:
        print("Cú pháp: export <tên_file> [định_dạng]")
# Xuất hero.png sang định dạng webp
```

Nắm chắc rẽ nhánh rồi, bước tiếp theo là lặp đi lặp lại khối lệnh theo điều kiện hoặc theo danh sách. Anh em xem tiếp hai bài [vòng lặp while](/docs/python/vong-lap-while) và [vòng lặp for](/docs/python/vong-lap-for) nha.
