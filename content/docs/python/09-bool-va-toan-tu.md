---
title: "Bool và toán tử logic trong Python"
description: "Hiểu rõ kiểu bool trong Python, toán tử so sánh nối tiếp, and, or, not, cơ chế short-circuit và quy tắc truthy, falsy khi viết điều kiện if."
section: "Cơ bản"
order: 9
tags: ["bool", "toán tử python", "and or not", "truthy falsy", "so sánh"]
---

Mọi quyết định trong code đều quy về đúng hoặc sai: mesh này có đang bị ẩn không, polycount đã vượt ngưỡng chưa, người chơi đã đủ cấp mở cổng hầm ngục chưa. Kết quả của những câu hỏi đó đều thuộc kiểu `bool` (`True` hoặc `False`), đóng vai trò nhiên liệu cho câu lệnh [if else](/docs/python/if-else) và [vòng lặp while](/docs/python/vong-lap-while).

## Toán tử so sánh

| Toán tử | Ý nghĩa | Ví dụ | Kết quả |
| --- | --- | --- | --- |
| `==` | Bằng nhau | `5 == 5` | `True` |
| `!=` | Khác nhau | `5 != 3` | `True` |
| `>` | Lớn hơn | `10 > 20` | `False` |
| `<` | Nhỏ hơn | `10 < 20` | `True` |
| `>=` | Lớn hơn hoặc bằng | `10 >= 10` | `True` |
| `<=` | Nhỏ hơn hoặc bằng | `0 <= -1` | `False` |

Nhớ phân biệt `=` (gán giá trị) và `==` (so sánh bằng). Nếu bạn lỡ viết `if hp = 0:`, Python 3.12 sẽ nhắc thẳng luôn bằng `SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?`.

Một đặc sản rất thích của Python so với nhiều ngôn ngữ khác là **so sánh nối tiếp** (chained comparisons), đọc tự nhiên hệt như biểu thức toán:

```python
level = 15
print(10 <= level <= 20)  # True (tương đương level >= 10 and level <= 20)
```

Khi so sánh hai chuỗi, Python phân biệt chữ hoa và chữ thường (`"Aki" == "aki"` trả về `False`). Nếu muốn so sánh không phân biệt hoa thường (ví dụ kiểm tra đuôi file `.PNG` hay `.png`), cứ chuyển cả hai về `.lower()` trước.

## Ghép điều kiện với `and`, `or`, `not`

Thay vì dùng ký hiệu `&&`, `||`, `!` như C# hay JavaScript, Python dùng thẳng từ tiếng Anh:

- `and`: chỉ `True` khi **cả hai vế** đều đúng.
- `or`: `True` khi **ít nhất một vế** đúng.
- `not`: đảo ngược `True` thành `False` và ngược lại.

```python
has_key = True
level = 12
can_open_gate = has_key and level >= 10
print(can_open_gate)  # True

is_hidden = False
polycount = 8_400
should_export = not is_hidden and polycount <= 15_000
print(should_export)  # True
```

Một thói quen viết code sạch: vì biến `is_alive` bản thân nó đã là `bool`, hãy viết thẳng `if is_alive:` thay vì `if is_alive == True:`, và `if not is_alive:` thay vì `if is_alive == False:`. Đọc vừa tự nhiên hơn vừa đúng phong cách Pythonic.

## Độ ưu tiên và nguyên tắc thêm ngoặc

Thứ tự ưu tiên khi không có ngoặc là: `not` tính trước, rồi tới `and`, cuối cùng mới tới `or`. Tuy nhiên, đừng bao giờ bắt người đọc code phải ngồi nhớ bảng ưu tiên để đoán ý bạn. Hễ trộn lẫn cả `and` lẫn `or` trong cùng một câu điều kiện, cứ bọc ngoặc tròn vào cho rõ ràng:

```python
is_boss = True
hp = 50
has_shield = False

# Rõ ràng ngay từ cái nhìn đầu tiên
can_stun = (is_boss and hp < 100) or not has_shield
print(can_stun)  # True
```

## Đánh giá ngắn mạch (Short-circuit)

`and` và `or` trong Python rất thông minh: hễ vế trái đã đủ quyết định kết quả cuối cùng, Python sẽ **bỏ qua không chạy vế phải**.

- Với `and`, nếu vế trái là `False` thì chắc chắn cả biểu thức là `False`, vế phải bị bỏ qua.
- Với `or`, nếu vế trái là `True` thì chắc chắn cả biểu thức là `True`, vế phải bị bỏ qua.

Cơ chế này cực kỳ hữu ích để làm lớp bảo vệ trước những phép toán dễ gây crash:

```python
players = 0
total_score = 0

# Vì players > 0 là False, Python không bao giờ chạy phép chia phía sau
if players > 0 and total_score / players > 100:
    print("Đội đạt hạng S")
```

Tương tự khi kiểm tra dữ liệu có thể là `None`:

```python
target_name = None
if target_name is not None and target_name.startswith("Boss"):
    print("Cảnh báo Boss!")
```

Nếu đảo ngược hai vế, chương trình sẽ báo lỗi `ZeroDivisionError` hoặc `AttributeError` ngay lập tức.

## Truthy và Falsy

Trong Python, bạn không nhất thiết phải truyền đúng giá trị `bool` vào `if`. Mọi giá trị thuộc bất kỳ kiểu nào đều có thể được đánh giá như đúng (**truthy**) hoặc sai (**falsy**).

Bạn chỉ cần nhớ đúng danh sách các giá trị **falsy** ngắn gọn sau:
- `False`, `None`
- Các số bằng không: `0`, `0.0`
- Chuỗi rỗng `""`
- Các collection rỗng: `[]`, `()`, `set()`, `{}`

Tất cả mọi thứ còn lại đều là **truthy**. Nhờ vậy, kiểm tra một danh sách hay chuỗi có dữ liệu hay không trong Python viết cực kỳ gọn:

```python
missing_files = []

if missing_files:
    print("Còn thiếu file:", missing_files)
else:
    print("Đủ toàn bộ asset, sẵn sàng build!")
```

Cách viết `if missing_files:` được ưa chuộng hơn `if len(missing_files) > 0:`.

Dù tiện vậy nhưng có một cái bẫy rất hay gặp với **số `0`**: giả sử biến `discount` (mức giảm giá) có thể là `None` (chưa cấu hình) hoặc `0` (giảm 0%). Nếu bạn viết `if discount:`, thì khi `discount = 0` Python sẽ coi nó là falsy y như chưa cấu hình! Trong những trường hợp `0` hoặc `""` là giá trị hợp lệ, anh em nhớ kiểm tra tường minh bằng `if discount is not None:` nhé.

## Thử đoán kết quả

Xem nhanh đoạn code này và đoán kết quả in ra của 3 dòng `print`:

```python
level = 18
has_ticket = True
is_admin = False

print((level >= 20 and has_ticket) or is_admin)
print(not is_admin and has_ticket)
print(bool("False"))
```

<details>
<summary>Xem đáp án</summary>

1. `False` (`level >= 20` sai nên cụm trong ngoặc sai, `is_admin` cũng sai).
2. `True` (`not is_admin` là `True`, `has_ticket` là `True`).
3. `True` (cú lừa kinh điển: `"False"` là một chuỗi có 5 ký tự, không phải chuỗi rỗng nên nó vẫn là truthy).

</details>

Xong toàn bộ phần cơ bản rồi. Từ bài sau, mình sẽ sang nhóm Collection để xử lý nhiều dữ liệu cùng lúc, bắt đầu với cấu trúc dùng nhiều nhất: [List trong Python](/docs/python/list).
