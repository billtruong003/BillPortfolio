---
title: "Ép kiểu dữ liệu trong Python"
description: "Cách ép kiểu trong Python bằng int(), float(), str(), bool(), lý do input() luôn trả về chuỗi str và cách xử lý an toàn lỗi ValueError."
section: "Cơ bản"
order: 7
tags: ["ép kiểu python", "type casting", "int", "float", "input", "ValueError"]
---

Khi dữ liệu đi từ thế giới bên ngoài vào script của bạn (người dùng gõ bàn phím qua `input()`, đọc dòng văn bản từ file CSV, hay lấy tham số dòng lệnh), mọi thứ ban đầu gần như luôn ở dạng chuỗi `str`. Muốn đem chúng đi cộng trừ nhân chia, bước đầu tiên bạn phải làm là **ép kiểu** (type casting): chuyển giá trị từ kiểu này sang kiểu khác.

## Bộ hàm ép kiểu cơ bản

| Hàm | Chuyển sang | Ví dụ | Kết quả |
| --- | --- | --- | --- |
| `int()` | Số nguyên | `int("42")` | `42` |
| `float()` | Số thực | `float("1.5")` | `1.5` |
| `str()` | Chuỗi ký tự | `str(250)` | `"250"` |
| `bool()` | Giá trị logic | `bool(1)` | `True` |

```python
gold_text = "350"
gold = int(gold_text)
print(gold + 50)  # 400
```

Nếu không có `int()`, phép tính `gold_text + 50` sẽ lập tức báo `TypeError` vì Python từ chối cộng thẳng chuỗi với số nguyên.

## Hai điều dễ hiểu nhầm với `int()`

Thứ nhất, khi ép một số thực sang số nguyên, `int()` **cắt bỏ phần thập phân** chứ không làm tròn:

```python
print(int(7.9))   # 7
print(int(-7.9))  # -7
```

Nghĩa là nó luôn cắt tiến về phía số `0`. Nếu bạn muốn làm tròn chuẩn, hãy dùng `round()` (xem lại bài [Số và phép toán trong Python](/docs/python/so)).

Thứ hai, `int()` đọc được chuỗi biểu diễn số nguyên như `"15"`, nhưng sẽ báo lỗi nếu chuỗi có dấu chấm thập phân:

```python
print(int("15"))            # 15
print(int(float("15.7")))   # 15

# int("15.7")
# ValueError: invalid literal for int() with base 10: '15.7'
```

Với chuỗi đọc từ file config kiểu `"15.7"`, bạn phải đưa qua `float()` trước rồi mới ép sang `int()`.

## `str()` và `bool()`

`str()` chuyển mọi kiểu dữ liệu thành chuỗi để ghép nối hoặc ghi ra file text:

```python
score = 1200
message = "Điểm hiện tại: " + str(score)
print(message)  # Điểm hiện tại: 1200
```

Trong thực tế viết Python 3, mình ít ghép bằng dấu `+` và `str()` lắm mà dùng luôn f-string `f"Điểm hiện tại: {score}"` cho ngắn gọn, đỡ quên dấu cách.

Còn `bool()` trả về `False` cho các giá trị rỗng hoặc bằng 0 (`0`, `0.0`, `""`, `None`, list rỗng `[]`), và trả về `True` cho phần còn lại:

```python
print(bool(0))     # False
print(bool(35))    # True
print(bool(""))    # False
print(bool("0"))   # True (vì chuỗi có 1 ký tự, không phải chuỗi rỗng)
```

## Cái bẫy của `input()`

Hàm `input()` tạm dừng chương trình, đợi người dùng gõ trên terminal rồi bấm Enter. Điểm bắt buộc phải nhớ: **`input()` luôn trả về `str`**, ngay cả khi người dùng chỉ gõ toàn chữ số.

```python
bet = input("Cược bao nhiêu vàng? ")
print(type(bet))  # <class 'str'>
print(bet * 2)    # Gõ 50 -> in ra 5050 thay vì 100!
```

Lý do là trong Python, `"50" * 2` có nghĩa là lặp chuỗi hai lần. Nguy hiểm ở chỗ chương trình không hề báo lỗi, nó chỉ âm thầm tính sai. Cách xử lý chuẩn là ép kiểu ngay sau khi nhận dữ liệu:

```python
bet = int(input("Cược bao nhiêu vàng? "))
print(bet * 2)  # Gõ 50 -> in ra 100
```

> **Lỗi hay gặp:** người dùng gõ chữ cái hoặc bấm Enter để trống khi script đang gọi `int(input(...))`. Python lập tức dừng chương trình với `ValueError: invalid literal for int() with base 10`. Đừng bao giờ tin tưởng tuyệt đối rằng dữ liệu người dùng nhập lúc nào cũng sạch.

## Bắt lỗi `ValueError` gọn gàng

Tùy nhu cầu, anh em có hai hướng xử lý:

**Cách 1: Kiểm tra trước bằng `.isdigit()`** (hợp khi chỉ cần số nguyên không âm, như số lượng vật phẩm):

```python
raw = input("Số bình máu muốn mua: ").strip()
if raw.isdigit():
    amount = int(raw)
    print(f"Đã mua {amount} bình máu")
else:
    print("Vui lòng nhập một số nguyên dương")
```

Nhớ gọi thêm `.strip()` để bỏ khoảng trắng thừa nếu người dùng lỡ bấm nhầm dấu cách. Tuy nhiên `.isdigit()` sẽ trả về `False` với số âm (`"-5"`) hoặc số thực (`"2.5"`).

**Cách 2: Dùng `try / except ValueError`** (cách chuẩn và tổng quát nhất trong Python):

```python
raw = input("Hệ số scale (ví dụ 0.5 hoặc 2): ")
try:
    scale = float(raw)
    print(f"Áp dụng hệ số scale: {scale}x")
except ValueError:
    print("Giá trị không phải số hợp lệ")
```

Kiểu viết "cứ thử làm, sai thì bắt lỗi" này cực kỳ phổ biến trong Python (mình sẽ phân tích sâu ở bài [Xử lý lỗi với try except](/docs/python/try-except)).

## Bài thực hành nhỏ

Viết một script nhỏ hỏi người dùng nhập vào chiều rộng texture gốc (số nguyên, ví dụ `2048`) và số lần chia đôi mipmap (số nguyên dương, ví dụ `2`). In ra kích thước mới sau khi chia (`2048 // (2 ** 2)`). Nếu người dùng nhập sai định dạng số, in ra `"Dữ liệu không hợp lệ"`.

<details>
<summary>Xem đáp án</summary>

```python
raw_width = input("Chiều rộng texture gốc (px): ")
raw_steps = input("Số cấp chia đôi: ")

try:
    width = int(raw_width)
    steps = int(raw_steps)
    if width > 0 and steps >= 0:
        new_width = width // (2 ** steps)
        print(f"Kích thước mới: {new_width}px")
    else:
        print("Dữ liệu không hợp lệ")
except ValueError:
    print("Dữ liệu không hợp lệ")
```

</details>

Đã nói nhiều tới chuỗi `str` từ nãy giờ, sang bài [Chuỗi trong Python](/docs/python/chuoi) mình sẽ khai thác trọn bộ vũ khí xử lý text cực mạnh của Python nha.
