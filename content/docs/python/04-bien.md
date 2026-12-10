---
title: "Biến trong Python"
description: "Cách tạo biến, gán giá trị, gán nhiều biến trên một dòng, hiểu về kiểu động và quy ước đặt tên biến snake_case theo PEP 8 trong Python 3."
section: "Cơ bản"
order: 4
tags: ["biến trong python", "snake_case", "pep 8", "gán biến", "type hints"]
---

Dù bạn đang viết một mini-game chữ đơn giản hay một script xuất file tự động trong Blender, thứ đầu tiên xuất hiện luôn là các biến: đường dẫn thư mục, số lượng mesh, tên nhân vật, lượng vàng. Biến đơn giản là cái nhãn gắn vào một giá trị trong bộ nhớ để bạn gọi lại và cập nhật khi cần.

Khác với C# hay Java, Python không có bước khai báo kiểu dữ liệu trước. Bạn chỉ cần đặt tên, viết dấu `=` rồi đưa giá trị vào là biến tự sinh ra.

## Tạo biến bằng phép gán

Nếu anh em mới từ C# qua và quen tay gõ `int hp = 100`, Python sẽ báo lỗi `SyntaxError` ngay. Cú pháp đúng cực kỳ gọn:

```python
hp = 100
player_name = "Aki"
move_speed = 5.5
is_alive = True
```

Dấu `=` trong lập trình là **phép gán**, không phải dấu bằng so sánh trong toán học. Khi đọc dòng `hp = 100`, hãy hiểu là "gắn cái tên `hp` vào giá trị `100`".

Nếu bạn gọi một biến chưa từng được gán trước đó (hoặc vô tình gõ sai chính tả, ví dụ tạo `score` nhưng lúc in lại gõ `scroe`), Python sẽ dừng chương trình với lỗi `NameError: name '...' is not defined`.

## Cập nhật giá trị và toán tử gán kết hợp

Khi gán một giá trị mới cho tên biến cũ, biến sẽ trỏ sang giá trị mới đó:

```python
hp = 100
hp = 80          # trúng đòn
hp = hp + 15     # hồi máu
print(hp)        # 95
```

Ở dòng `hp = hp + 15`, Python tính toàn bộ vế phải trước (`80 + 15` ra `95`), sau đó mới gán kết quả ngược lại vào `hp`.

Trong code thực tế, người ta ít viết lặp tên biến hai lần mà dùng toán tử gán kết hợp cho gọn mắt:

```python
gold = 200
gold += 50   # tương đương gold = gold + 50
gold -= 120  # mua trang bị
gold *= 2    # sự kiện nhân đôi vàng
print(gold)  # 260
```

Python hỗ trợ đầy đủ bộ `+=`, `-=`, `*=`, `/=`, `//=`, `%=`.

## Kiểu động: tiện nhưng đừng lạm dụng

Vì biến trong Python chỉ là một cái nhãn gắn vào giá trị, bạn hoàn toàn có thể gán một kiểu dữ liệu khác hẳn vào cùng một biến:

```python
reward = 100
reward = "Kiếm lửa"
print(reward)  # Kiếm lửa
```

Python cho phép làm vậy, nhưng theo kinh nghiệm làm tool lâu năm của mình, anh em **đừng nên đổi kiểu một biến giữa chừng**. Một biến lúc đầu là số, xuống vài chục dòng sau tự nhiên biến thành chuỗi sẽ khiến chính bạn của tuần sau đọc lại không hiểu nổi, rất dễ dính lỗi `TypeError` khi đem đi tính toán. Mỗi biến chỉ nên đại diện cho một loại dữ liệu xuyên suốt vòng đời của nó.

Từ Python 3.6 trở đi (và rất phổ biến ở Python 3.12), anh em có thể viết thêm **type hint** để ghi chú kiểu mong muốn cho rõ ràng hơn, nhất là khi viết tool cho cả team dùng chung:

```python
max_polycount: int = 15_000
export_dir: str = "builds/fbx"
```

Python không ép buộc kiểm tra type hint lúc chạy, nhưng VS Code dựa vào đó để gợi ý code chuẩn hơn và báo sớm nếu bạn lỡ gán nhầm kiểu.

## Gán nhiều biến và hoán đổi nhanh

Python cho phép gán nhiều biến trên cùng một dòng theo đúng vị trí tương ứng:

```python
hp, mana, stamina = 100, 50, 80
print(hp, mana, stamina)  # 100 50 80
```

Khi cần khởi tạo nhiều bộ đếm về cùng một giá trị ban đầu:

```python
exported_files = skipped_files = error_count = 0
```

Một mẹo rất sướng của Python là hoán đổi giá trị hai biến trong đúng một dòng mà không cần tạo biến tạm `temp` như ở nhiều ngôn ngữ khác:

```python
main_weapon = "Kiếm"
sub_weapon = "Cung"
main_weapon, sub_weapon = sub_weapon, main_weapon

print(main_weapon, sub_weapon)  # Cung Kiếm
```

Chỉ cần nhớ số biến vế trái phải khớp số giá trị vế phải. Viết `hp, mana = 100, 50, 80` sẽ ăn ngay `ValueError: too many values to unpack (expected 2)`.

## Quy tắc đặt tên và chuẩn PEP 8

Trước hết là các luật cứng của Python, vi phạm là báo lỗi ngay:

- Chỉ được dùng chữ cái, chữ số và dấu gạch dưới `_`. Không dùng khoảng trắng và không dùng dấu gạch ngang (`move-speed` sẽ bị hiểu là lấy `move` trừ `speed`).
- Không bắt đầu bằng chữ số (`level_1` hợp lệ, `1_level` báo `SyntaxError`).
- Phân biệt chữ hoa và chữ thường (`hp` và `HP` là hai biến độc lập).
- Không trùng từ khóa hệ thống (`if`, `for`, `def`, `class`, `True`, `None`...).

Bên cạnh luật cứng, cộng đồng Python tuân theo bộ quy tắc **PEP 8**:

| Đối tượng | Quy ước | Ví dụ |
| --- | --- | --- |
| Biến thường | `snake_case` (chữ thường, nối bằng `_`) | `enemy_count`, `texture_size` |
| Hằng số (giá trị cố định) | `UPPER_SNAKE_CASE` | `MAX_LEVEL = 99`, `DEFAULT_FPS = 60` |

Python không có từ khóa `const` để khóa cứng hằng số như C#. Viết hoa toàn bộ như `MAX_LEVEL = 99` là thỏa thuận ngầm giữa các lập trình viên với nhau rằng: "giá trị này là cấu hình cố định, đừng tự ý sửa lại trong lúc chạy".

Đặt tên biến càng sát nghĩa thực tế càng tốt. Khi quay lại bảo trì một script cũ sau nửa năm, đọc `missing_texture_count` lúc nào cũng dễ thở hơn nhiều so với `n` hay `x2`.

Biến chỉ là cái tên, thứ quyết định phép toán nào chạy được lại là kiểu dữ liệu nằm bên trong nó. Mình cùng xem tiếp bài [Kiểu dữ liệu trong Python](/docs/python/kieu-du-lieu) nha.
