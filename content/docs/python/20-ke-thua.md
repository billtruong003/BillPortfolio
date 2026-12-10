---
title: "Kế thừa trong Python"
description: "Kế thừa trong Python 3: tạo class con từ class cha, override method, dùng super() đúng cách, kiểm tra kiểu bằng isinstance() và phân biệt kế thừa với composition."
section: "Hướng đối tượng"
order: 20
tags: ["kế thừa", "super", "override", "isinstance", "oop", "python"]
---

Khi dự án lớn dần, bạn sẽ thấy nhiều [class](/docs/python/class-va-object) dùng chung tới 80% code giống nhau. Ví dụ Slime, cung thủ và Boss đều có tên, máu, nhận sát thương giống hệt nhau, chỉ khác đòn đánh hoặc cơ chế chuyển giai đoạn. Hoặc trong pipeline xử lý asset, bộ xuất ảnh và bộ xuất âm thanh đều cùng cần đọc đường dẫn, tạo thư mục đích và ghi log.

Thay vì copy-paste phần chung sang từng class rồi mỏi tay đi sửa từng chỗ, kế thừa (inheritance) cho phép bạn gom phần chung vào một **class cha**, còn các **class con** chỉ việc viết thêm phần khác biệt.

## Tạo class con

Đặt tên class cha vào cặp ngoặc tròn ngay sau tên class con:

```python
class Enemy:
    def __init__(self, name: str, hp: int):
        self.name = name
        self.hp = hp

    def take_damage(self, amount: int) -> None:
        self.hp = max(0, self.hp - amount)

    def attack(self) -> str:
        return f"{self.name} lao tới cắn"


class Slime(Enemy):
    pass


slime = Slime("Slime xanh", 30)
slime.take_damage(10)
print(slime.hp)        # 20
print(slime.attack())  # Slime xanh lao tới cắn
```

`pass` báo cho Python biết khối lệnh này cố tình để trống. Dù không viết thêm dòng nào, `Slime` vẫn thừa hưởng trọn vẹn `__init__`, `take_damage` và `attack` từ `Enemy`.

## Override: tùy biến hành vi ở class con

Khi class con định nghĩa lại một method trùng tên với class cha, Python sẽ ưu tiên chạy bản của class con. Kỹ thuật này gọi là **override**:

```python
class Archer(Enemy):
    def attack(self) -> str:
        return f"{self.name} bắn một mũi tên"


archer = Archer("Cung thủ Goblin", 40)
print(archer.attack())  # Cung thủ Goblin bắn một mũi tên
```

Giá trị lớn nhất của override là tính đa hình (polymorphism): đoạn code xử lý cả đợt quái không cần hỏi `if type == "Slime"` hay `elif type == "Archer"`, cứ gọi thẳng `enemy.attack()` và mỗi loại tự biết phải làm gì:

```python
wave = [Slime("Slime", 30), Archer("Cung thủ", 40)]
for enemy in wave:
    print(enemy.attack())
# Slime lao tới cắn
# Cung thủ bắn một mũi tên
```

## Mở rộng logic bằng `super()`

Giả sử class `Boss` cần thêm thuộc tính `phase` và `phase_hp`. Nếu bạn viết lại `__init__` trong `Boss` mà chỉ gán `self.phase = 1`, hàm `__init__` của `Enemy` sẽ bị thay thế hoàn toàn khiến `self.name` và `self.hp` không bao giờ tồn tại (truy cập `boss.hp` là dính ngay `AttributeError`).

Để giữ lại phần khởi tạo của class cha rồi mới bổ sung phần riêng, hãy gọi `super().__init__(...)`:

```python
class Boss(Enemy):
    def __init__(self, name: str, hp: int, phase_hp: int):
        super().__init__(name, hp)
        self.phase = 1
        self.phase_hp = phase_hp

    def take_damage(self, amount: int) -> None:
        super().take_damage(amount)
        if self.phase == 1 and self.hp <= self.phase_hp:
            self.phase = 2
            print(f"{self.name} nổi giận! Bước sang phase 2")

    def attack(self) -> str:
        if self.phase == 2:
            return f"{self.name} phun lửa khắp sân"
        return super().attack()


boss = Boss("Rồng lửa", 500, phase_hp=200)
print(boss.attack())   # Rồng lửa lao tới cắn
boss.take_damage(350)  # Rồng lửa nổi giận! Bước sang phase 2
print(boss.hp)         # 150
print(boss.attack())   # Rồng lửa phun lửa khắp sân
```

Bạn có thể gọi `super()` trong bất kỳ method nào chứ không chỉ riêng `__init__`. Ở `take_damage`, `Boss` nhờ class cha trừ máu trước rồi mới kiểm tra mốc đổi phase. Ở `attack`, khi còn phase 1 thì mượn luôn đòn mặc định của cha.

## Kiểm tra kiểu với `isinstance()`

`isinstance(obj, Class)` kiểm tra một object có phải là thể hiện của class đó (hoặc một class con kế thừa từ nó) hay không:

```python
print(isinstance(boss, Boss))    # True
print(isinstance(boss, Enemy))   # True
print(isinstance(slime, Boss))   # False
```

Dùng `isinstance()` sạch hơn so với `type(obj) == Enemy` vì nó hiểu được quan hệ kế thừa (`Boss` cũng là một `Enemy`).

## Thực chiến: kế thừa hay composition?

Một lỗi thiết kế rất phổ biến lúc mới học OOP là đụng cái gì cũng đem kế thừa, tạo ra cây class 5-6 tầng sâu hoắm, mỗi lần sửa một dòng ở gốc lại run tay sợ gãy cả đám con cháu.

Bill hay dùng một câu kiểm tra rất đơn giản để quyết định:

| Mối quan hệ đọc thành tiếng Việt | Cách thiết kế phù hợp | Ví dụ |
| --- | --- | --- |
| "X **là một** Y" (is-a) | Kế thừa `class X(Y)` | `Boss` là một `Enemy`, `PngExporter` là một `AssetExporter` |
| "X **có một** Y" (has-a) | Composition (giữ Y làm thuộc tính của X) | `Player` có một `Weapon`, `GameServer` có một `Logger` |

Giữ cây kế thừa nông (thường 1-2 tầng) và ưu tiên composition khi cần ghép nhiều hành vi độc lập sẽ giúp code Python của anh em dễ bảo trì hơn rất nhiều về sau.

Khi dự án bắt đầu có nhiều class và hàm hơn, nhét tất cả vào một file duy nhất sẽ rất rối. Sang bài [Module và pip trong Python](/docs/python/module-va-pip), mình sẽ tách code sang nhiều file và học cách kéo thêm thư viện ngoài vào dùng.
