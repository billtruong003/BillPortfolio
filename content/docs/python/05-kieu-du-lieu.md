---
title: "Kiểu dữ liệu trong Python"
description: "Tổng quan 5 kiểu dữ liệu cơ bản trong Python: int, float, str, bool, NoneType và cách kiểm tra kiểu chính xác bằng type() và isinstance()."
section: "Cơ bản"
order: 5
tags: ["kiểu dữ liệu python", "int", "float", "str", "bool", "None", "type"]
---

Mặc dù Python không bắt bạn ghi tên kiểu dữ liệu trước biến, bản thân mọi giá trị trong Python vẫn mang một kiểu rất chặt chẽ. Kiểu dữ liệu quyết định bạn được làm gì với giá trị đó: hai con số thì cộng trừ được, hai chuỗi thì ghép lại được, nhưng thử đem số cộng thẳng với chuỗi là Python chặn ngay.

## Năm kiểu dữ liệu nền tảng

Hầu hết dữ liệu đơn lẻ trong các script hằng ngày đều rơi vào 5 kiểu sau:

| Kiểu | Ý nghĩa | Ví dụ |
| --- | --- | --- |
| `int` | Số nguyên (không có phần thập phân) | `100`, `-5`, `0` |
| `float` | Số thực (có dấu chấm thập phân) | `5.5`, `0.25`, `3.0` |
| `str` | Chuỗi ký tự | `"Aki"`, `'hero_albedo.png'` |
| `bool` | Giá trị logic đúng hoặc sai | `True`, `False` |
| `NoneType` | Biểu thị trạng thái chưa có giá trị | `None` |

```python
gold = 250               # int
crit_rate = 0.15         # float
hero_name = "Aki"        # str
is_boss = False          # bool
equipped_weapon = None   # NoneType
```

## Kiểm tra kiểu bằng `type()` và `isinstance()`

Lúc debug một script đọc dữ liệu từ file CSV hay JSON, bạn rất hay gặp cảnh tưởng một biến là số nhưng thực ra nó lại đang là chuỗi. Gọi `type()` sẽ cho biết chính xác kiểu hiện tại:

```python
print(type(250))       # <class 'int'>
print(type(0.15))      # <class 'float'>
print(type("Aki"))     # <class 'str'>
print(type(False))     # <class 'bool'>
print(type(None))      # <class 'NoneType'>
```

Khi cần viết điều kiện kiểm tra kiểu ngay trong code (ví dụ kiểm tra xem dữ liệu đầu vào có đúng là số hay không), cách viết chuẩn trong Python là dùng `isinstance()` thay vì so sánh `type(x) == int`:

```python
damage = 45
print(isinstance(damage, int))           # True
print(isinstance(damage, (int, float)))  # True (chấp nhận cả int lẫn float)
```

`isinstance()` linh hoạt hơn vì kiểm tra được nhiều kiểu cùng lúc và hoạt động đúng với kế thừa khi bạn làm việc với class sau này.

## `int` và `float`

Nhìn qua thì `3` và `3.0` có giá trị bằng nhau, nhưng trong bộ nhớ chúng thuộc hai kiểu khác nhau:

```python
print(3 == 3.0)   # True
print(type(3))    # <class 'int'>
print(type(3.0))  # <class 'float'>
```

Một điểm đáng chú ý là phép chia `/` trong Python **luôn trả về `float`**, ngay cả khi chia hết:

```python
total_gold = 300
players = 3
share = total_gold / players
print(share, type(share))  # 100.0 <class 'float'>
```

Một ưu điểm cực hay của `int` trong Python so với C# là **không bị giới hạn kích thước cố định** (như `int` 32-bit hay `long` 64-bit). Dù bạn tính điểm game idle lên tới hàng chục chữ số, `int` trong Python vẫn tự mở rộng bộ nhớ mà không lo tràn số. Mình sẽ nói kỹ hơn về phép toán ở bài [Số trong Python](/docs/python/so).

## `str` (Chuỗi ký tự)

Chuỗi được bọc trong dấu nháy đơn `'...'` hoặc nháy kép `"..."`, hai cách hoàn toàn tương đương. Mẹo nhỏ là khi bên trong câu có chứa nháy đơn thì bọc bên ngoài bằng nháy kép cho đỡ phải thoát ký tự, và ngược lại:

```python
dialog = "Boss nói: 'Ngươi chưa đủ cấp để qua ải này'"
print(dialog)
```

Cẩn thận với những con số nằm trong dấu nháy: `"100"` là `str`, không phải số nguyên `100`. Nếu bạn thử nối chuỗi với số bằng dấu `+`:

```python
print("Vàng: " + 250)
# TypeError: can only concatenate str (not "int") to str
```

Python không tự động ép số thành chuỗi như JavaScript hay C#. Để in ra an toàn, bạn truyền nhiều tham số cho `print("Vàng:", 250)`, chuyển bằng `str(250)`, hoặc dùng f-string `f"Vàng: {250}"` (rất gọn, mình sẽ đi sâu ở bài [Chuỗi trong Python](/docs/python/chuoi)).

## `bool` (Logic đúng sai)

Kiểu `bool` chỉ gồm đúng hai giá trị `True` và `False`, bắt buộc viết hoa chữ cái đầu. Nếu quen tay viết `true` kiểu C#/JS, Python sẽ báo `NameError`.

Mọi biểu thức so sánh đều trả về kiểu `bool`:

```python
polycount = 18_500
is_over_budget = polycount > 15_000
print(is_over_budget, type(is_over_budget))  # True <class 'bool'>
```

## `None`

`None` đại diện cho sự "vắng mặt của giá trị". Anh em đừng nhầm `None` với `0` hay chuỗi rỗng `""`: một nhân vật có `gold = 0` nghĩa là họ đang hết tiền, còn `target = None` nghĩa là nhân vật chưa khóa mục tiêu nào cả.

Khi kiểm tra một biến có phải `None` hay không, quy chuẩn của Python là dùng `is None` và `is not None` thay vì `== None`:

```python
target = None

if target is None:
    print("Chưa chọn mục tiêu")
```

## Tự kiểm tra nhanh

Không cần chạy máy, anh em thử đoán kiểu dữ liệu của 5 biểu thức sau xem có dính bẫy nào không nhé:

```python
a = 10 / 2
b = "0"
c = False
d = None
e = 5.0
```

<details>
<summary>Xem đáp án</summary>

- `a` là `float` (`5.0`), vì phép chia `/` luôn cho kết quả `float`.
- `b` là `str`, bất cứ thứ gì đặt trong dấu nháy đều là chuỗi.
- `c` là `bool`.
- `d` là `NoneType`.
- `e` là `float`, vì có dấu chấm thập phân.

</details>

Bài tiếp theo, mình sẽ đi sâu vào các phép toán và vài cái bẫy kinh điển của [Số trong Python](/docs/python/so).
