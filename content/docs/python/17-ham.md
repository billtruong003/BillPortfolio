---
title: "Hàm trong Python"
description: "Định nghĩa và gọi hàm trong Python 3 với def, phân biệt print và return, dùng tham số mặc định tránh bẫy mutable default, keyword arguments và phạm vi biến."
section: "Hàm"
order: 17
tags: ["hàm", "def", "return", "tham số", "keyword arguments", "python"]
---

Viết script dài quá vài chục dòng mà cứ copy-paste cùng một công thức ở năm bảy chỗ là sớm muộn gì cũng dính bug: sửa chỗ này lại quên chỗ kia. Hàm (`function`) giúp bạn đóng gói một đoạn logic lại, đặt cho nó một cái tên dễ hiểu, rồi cần ở đâu thì gọi ra dùng ở đó.

## Định nghĩa và gọi hàm

Dùng từ khóa `def`, tiếp theo là tên hàm viết theo chuẩn `snake_case` giống [biến](/docs/python/bien), cặp ngoặc tròn và dấu `:`:

```python
def show_banner():
    print("=== Asset Exporter v1.2 ===")
    print("Sẵn sàng xử lý thư mục đầu vào")

show_banner()
# === Asset Exporter v1.2 ===
# Sẵn sàng xử lý thư mục đầu vào
```

Tên hàm nên bắt đầu bằng một động từ mô tả rõ nó làm gì: `calc_damage`, `resize_texture`, `load_config`.

Một điểm cần nhớ: Python đọc file từ trên xuống dưới, nên khối `def` phải đứng **trước** chỗ bạn gọi hàm. Gọi trước khi định nghĩa sẽ dính ngay `NameError: name '...' is not defined`.

## Tham số đầu vào

Tham số là những dữ liệu bạn truyền vào cho hàm xử lý:

```python
def heal(hp, amount):
    print(f"Hồi {amount} máu: {hp} -> {hp + amount}")

heal(40, 25)  # Hồi 25 máu: 40 -> 65
heal(10, 50)  # Hồi 50 máu: 10 -> 60
```

Truyền thiếu hoặc thừa tham số bắt buộc sẽ báo `TypeError`.

## `print` khác `return` ở chỗ nào

Người mới rất hay nhầm hai thứ này. `print()` chỉ đẩy chữ ra màn hình cho mắt người đọc, còn đoạn code gọi hàm không nhận lại được gì (Python mặc định trả về `None`).

```python
def calc_damage(attack, defense):
    print(attack - defense)

result = calc_damage(50, 20)  # in ra 30
print(result)                 # None
```

Muốn lấy kết quả ra để tính tiếp hoặc lưu vào biến, bạn phải dùng `return`:

```python
def calc_damage(attack: int, defense: int) -> int:
    return max(attack - defense, 1)  # sát thương tối thiểu là 1

boss_hp = 500
boss_hp -= calc_damage(50, 20)
boss_hp -= calc_damage(10, 99)
print(boss_hp)  # 469
```

Ở ví dụ trên bạn sẽ thấy thêm chú thích kiểu `: int` và `-> int` (type hints). Python không ép buộc phải viết type hints lúc chạy, nhưng ở Python 3.12+ viết kèm chúng giúp VS Code gợi ý code chuẩn xác hơn và người đọc lướt qua biết ngay hàm nhận gì, trả gì.

Ngay khi gặp `return`, hàm dừng lập tức. Anh em có thể tận dụng điểm này để viết **guard clause** (thoát sớm khi đầu vào không thỏa điều kiện), giữ code phẳng và dễ đọc:

```python
def buy(gold: int, price: int) -> int:
    if gold < price:
        return gold  # không đủ tiền thì giữ nguyên số dư
    return gold - price

print(buy(100, 250))  # 100
print(buy(300, 250))  # 50
```

Hàm trong Python còn trả được nhiều giá trị cùng lúc, thực chất là tự gói chúng thành một [tuple](/docs/python/tuple):

```python
def split_loot(gold: int, players: int) -> tuple[int, int]:
    return gold // players, gold % players

each, leftover = split_loot(100, 3)
print(each, leftover)  # 33 1
```

## Tham số mặc định và cái bẫy `bag=[]`

Bạn có thể gán giá trị sẵn cho các tham số không bắt buộc. Tham số có giá trị mặc định luôn phải đứng sau tham số bắt buộc:

```python
def spawn_enemy(name: str, hp: int = 50, level: int = 1) -> str:
    return f"{name} (lv{level}, {hp} máu)"

print(spawn_enemy("Slime"))          # Slime (lv1, 50 máu)
print(spawn_enemy("Orc", 120))       # Orc (lv1, 120 máu)
print(spawn_enemy("Orc", 120, 5))    # Orc (lv5, 120 máu)
```

> **Lỗi hay gặp:** Không bao giờ dùng `list` hoặc `dict` làm giá trị mặc định, kiểu `def add_item(item, bag=[]):`. Giá trị mặc định chỉ được Python tạo **đúng một lần** lúc định nghĩa hàm, nên mọi lần gọi sau sẽ dùng chung đúng cái list cũ đó và đồ của lần trước cứ dồn sang lần sau.

Cách viết chuẩn mỗi khi cần giá trị mặc định là `list` hay `dict`: đặt mặc định là `None`, rồi khởi tạo bên trong hàm:

```python
def add_item(item: str, bag: list[str] | None = None) -> list[str]:
    if bag is None:
        bag = []
    bag.append(item)
    return bag

print(add_item("Kiếm"))  # ['Kiếm']
print(add_item("Khiên")) # ['Khiên'] (không bị dính 'Kiếm' từ lần trước)
```

## Gọi hàm bằng keyword arguments

Khi hàm có nhiều tham số, gọi theo tên (keyword arguments) giúp bạn bỏ qua các tham số ở giữa mà vẫn đọc hiểu ngay từng con số có ý nghĩa gì:

```python
print(spawn_enemy("Goblin", level=3))           # Goblin (lv3, 50 máu)
print(spawn_enemy(level=2, hp=80, name="Bat"))  # Bat (lv2, 80 máu)
```

Có thể trộn tham số theo vị trí và theo tên trong cùng một lời gọi, miễn là phần theo vị trí luôn đứng trước phần theo tên.

## Phạm vi biến trong hàm

Biến bạn tạo ra bên trong hàm là biến cục bộ (local), nó chỉ tồn tại trong lúc hàm đó chạy:

```python
def roll_crit():
    crit_bonus = 2
    return crit_bonus

roll_crit()
print(crit_bonus)
# NameError: name 'crit_bonus' is not defined
```

Đi làm thực tế, hàm càng ít phụ thuộc vào biến toàn cục (global) bên ngoài thì càng dễ test và dễ tái sử dụng: cứ đưa dữ liệu vào qua tham số rồi đẩy kết quả ra qua `return`.

## Bài tập

Viết hàm `calc_reward(level, is_boss=False)` trả về lượng vàng rơi ra theo công thức `level * 10`, nếu là boss thì nhân thêm `5`. Gọi thử cho quái thường level `3`, và boss level `4` bằng keyword argument.

<details>
<summary>Xem đáp án</summary>

```python
def calc_reward(level: int, is_boss: bool = False) -> int:
    gold = level * 10
    if is_boss:
        gold *= 5
    return gold

print(calc_reward(3))                # 30
print(calc_reward(4, is_boss=True))  # 200
```

</details>
