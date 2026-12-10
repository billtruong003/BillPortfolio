---
title: "Class và object trong Python"
description: "Lập trình hướng đối tượng cơ bản trong Python 3: định nghĩa class, hàm khởi tạo __init__, vai trò của self, viết method, __str__ và giới thiệu ngắn về dataclass."
section: "Hướng đối tượng"
order: 19
tags: ["class", "object", "__init__", "self", "method", "dataclass", "python"]
---

Khi chương trình còn nhỏ, dùng vài biến lẻ hay mấy cái [dictionary](/docs/python/dictionary) là chạy ngon lành. Nhưng tới lúc bạn cần quản lý 20 con quái trên màn hình hay cả trăm tác vụ nén file cùng trạng thái riêng của từng tác vụ, dữ liệu nằm rải rác bắt đầu rất dễ loạn. Lúc đó `class` giúp bạn gom dữ liệu và hành vi thuộc về cùng một thực thể vào chung một chỗ.

Nói ngắn gọn: `class` là bản thiết kế, còn `object` (instance) là từng vật thể cụ thể được đúc ra từ bản thiết kế đó.

## Định nghĩa class và tạo object

Tên class trong Python viết theo chuẩn `PascalCase` (viết hoa chữ cái đầu mỗi từ):

```python
class Enemy:
    def __init__(self, name: str, hp: int):
        self.name = name
        self.hp = hp

slime = Enemy("Slime", 30)
goblin = Enemy("Goblin", 50)

print(slime.name, slime.hp)    # Slime 30
print(goblin.name, goblin.hp)  # Goblin 50
```

Khi bạn gọi `Enemy("Slime", 30)`, Python tạo một object mới rồi tự động gọi hàm `__init__` để gắn các thuộc tính (`name`, `hp`) ban đầu vào object đó. Đọc hoặc sửa thuộc tính cứ dùng dấu chấm `slime.hp`.

## Hiểu đúng về `__init__` và `self`

Đây là hai chỗ khiến người mới học OOP trong Python hay khựng lại nhất:

- `__init__` có **hai dấu gạch dưới** ở mỗi bên (dunder init). Lỡ gõ thiếu thành `_init_` hay gõ nhầm `__int__`, Python sẽ không nhận nó là hàm khởi tạo và báo `TypeError: Enemy() takes no arguments`.
- `self` chính là bản thân object đang được khởi tạo hoặc đang gọi hàm. Khi viết `slime = Enemy("Slime", 30)`, Python ngầm truyền object `slime` vào tham số `self` đầu tiên. Nhờ câu `self.hp = hp`, giá trị `30` mới thực sự gắn lên `slime`.

Nếu bạn quên `self.` và chỉ viết `hp = hp` bên trong `__init__`, biến đó chỉ sống tạm trong hàm rồi biến mất, gọi `slime.hp` bên ngoài sẽ văng `AttributeError: 'Enemy' object has no attribute 'hp'`.

## Viết method cho class

Method đơn giản là [hàm](/docs/python/ham) nằm bên trong class, luôn nhận `self` làm tham số đầu tiên để biết mình đang thao tác trên object nào:

```python
class Enemy:
    def __init__(self, name: str, hp: int, gold: int = 5):
        self.name = name
        self.hp = hp
        self.gold = gold

    def take_damage(self, amount: int) -> None:
        self.hp = max(0, self.hp - amount)

    def is_alive(self) -> bool:
        return self.hp > 0

    def describe(self) -> str:
        return f"{self.name} ({self.hp} máu)"


slime = Enemy("Slime", 30)
goblin = Enemy("Goblin", 50, gold=12)

slime.take_damage(12)
print(slime.describe())   # Slime (18 máu)
print(goblin.describe())  # Goblin (50 máu)

slime.take_damage(40)
print(slime.is_alive())   # False
print(slime.hp)           # 0
```

Lúc gọi `slime.take_damage(12)`, bạn chỉ truyền `12`; Python tự chèn `slime` vào vị trí `self`. Vì thế nếu bạn quên ghi `self` trong `def roar():` rồi gọi `slime.roar()`, Python sẽ báo `TypeError: Enemy.roar() takes 0 positional arguments but 1 was given`. Con số "1 was given" chính là `self` mà Python tự đẩy vào.

## Quản lý danh sách object

Kết hợp class với [list](/docs/python/list), code xử lý cả đợt quái trông rất gọn gàng:

```python
wave = [
    Enemy("Slime", 30),
    Enemy("Bat", 15),
    Enemy("Orc", 120, gold=40),
]

for enemy in wave:
    enemy.take_damage(20)

survivors = [enemy.describe() for enemy in wave if enemy.is_alive()]
print(survivors)  # ['Slime (10 máu)', 'Orc (100 máu)']
```

Mỗi object tự giữ máu của riêng nó, vòng lặp chỉ việc ra lệnh `enemy.take_damage(20)` mà chẳng cần quản lý mấy mảng rời rạc song song nhau.

## In object dễ đọc hơn với `__str__`

Mặc định `print(slime)` chỉ in ra địa chỉ bộ nhớ kiểu `<__main__.Enemy object at 0x000001...>`. Cài thêm method `__str__` để quyết định chuỗi hiển thị khi in object ra terminal:

```python
class AssetItem:
    def __init__(self, name: str, size_kb: int):
        self.name = name
        self.size_kb = size_kb

    def __str__(self) -> str:
        return f"{self.name} ({self.size_kb} KB)"

icon = AssetItem("sword_icon.png", 64)
print(icon)  # sword_icon.png (64 KB)
```

Một mẹo nhỏ cho Python hiện đại: nếu class của bạn chủ yếu chỉ để chứa dữ liệu (như cấu hình, bản ghi asset, tọa độ), Python 3 có sẵn `@dataclass` trong thư viện chuẩn giúp tự sinh `__init__`, `__repr__` và phép so sánh `==` cực kỳ đỡ tốn tay:

```python
from dataclasses import dataclass

@dataclass
class AssetItem:
    name: str
    size_kb: int

icon = AssetItem("sword_icon.png", 64)
print(icon)  # AssetItem(name='sword_icon.png', size_kb=64)
```

Còn khi class cần logic khởi tạo phức tạp hoặc nhiều hành vi nghiệp vụ, cứ viết `__init__` bình thường như ở trên là rõ ràng nhất.

## Bài tập

Viết class `Player` có `name`, `hp` (mặc định `100`) và `gold` (mặc định `0`). Thêm method `loot(enemy)` để nhặt toàn bộ vàng của quái nếu quái đã chết, đồng thời đặt `enemy.gold = 0` để không nhặt trùng hai lần. Dùng lại class `Enemy` ở trên để chạy thử.

<details>
<summary>Xem đáp án</summary>

```python
class Enemy:
    def __init__(self, name: str, hp: int, gold: int = 5):
        self.name = name
        self.hp = hp
        self.gold = gold

    def take_damage(self, amount: int) -> None:
        self.hp = max(0, self.hp - amount)

    def is_alive(self) -> bool:
        return self.hp > 0


class Player:
    def __init__(self, name: str, hp: int = 100, gold: int = 0):
        self.name = name
        self.hp = hp
        self.gold = gold

    def loot(self, enemy: Enemy) -> None:
        if not enemy.is_alive():
            self.gold += enemy.gold
            enemy.gold = 0


aki = Player("Aki")
orc = Enemy("Orc", 60, gold=40)

aki.loot(orc)
print(aki.gold)  # 0 (orc vẫn còn sống)

orc.take_damage(60)
aki.loot(orc)
aki.loot(orc)    # thử nhặt thêm lần nữa
print(aki.gold)  # 40
```

</details>
