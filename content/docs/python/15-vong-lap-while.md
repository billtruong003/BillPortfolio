---
title: "Vòng lặp while trong Python"
description: "Vòng lặp while trong Python 3: lặp theo điều kiện mở, phòng tránh vòng lặp vô tận bằng giới hạn lượt thử, dùng break, continue và hiểu khối while else."
section: "Điều khiển luồng"
order: 15
tags: ["while", "vòng lặp", "break", "continue", "python"]
---

Khi làm script hay game, có những việc bạn biết chắc cần lặp mấy lần (kiểu xử lý 50 tấm ảnh trong thư mục), nhưng cũng có những việc chịu chết không biết trước số lượt: hỏi người dùng tới khi họ gõ đúng mật khẩu, thử gọi lại API khi mạng chập chờn, hay đánh boss tới khi thanh máu về 0. Đó là đất diễn của vòng lặp `while`.

## Cách `while` hoạt động

`while` chạy đi chạy lại một khối lệnh chừng nào điều kiện ngay sau nó còn đánh giá là `True`:

```python
slime_hp = 30
hits = 0

while slime_hp > 0:
    slime_hp = max(0, slime_hp - 12)
    hits += 1
    print(f"Chém! Slime còn {slime_hp} máu")

print(f"Hạ slime sau {hits} đòn")
# Chém! Slime còn 18 máu
# Chém! Slime còn 6 máu
# Chém! Slime còn 0 máu
# Hạ slime sau 3 đòn
```

Mỗi lượt, Python kiểm tra `slime_hp > 0` **trước** rồi mới chạy thân vòng lặp. Nếu ngay từ đầu điều kiện đã là `False` (ví dụ `slime_hp = 0`), thân vòng lặp sẽ không chạy lấy một lần nào.

## Vòng lặp vô tận và cách tự bảo vệ

Chỉ cần quên cập nhật biến nằm trong điều kiện, vòng lặp sẽ quay mãi không bao giờ thoát:

```python
slime_hp = 30
while slime_hp > 0:
    print("Chém!")
    # Quên trừ slime_hp -> chạy mãi không dừng
```

> **Lưu ý:** Khi lỡ chạy trúng vòng lặp vô tận trên terminal, bạn bấm `Ctrl + C` để ngắt cưỡng bức (Python sẽ báo `KeyboardInterrupt` và dừng chương trình).

Trong các script thực tế (như chờ một tiến trình xuất file xong hoặc thử tìm vị trí spawn hợp lệ trên bản đồ), anh em nên tập thói quen gắn thêm một trần giới hạn `max_attempts` để vòng lặp không bao giờ bị kẹt vô hạn vì ngoại lệ bên ngoài:

```python
max_attempts = 5
attempts = 0
connected = False

while not connected and attempts < max_attempts:
    attempts += 1
    print(f"Thử kết nối lần {attempts}...")
    if attempts == 3:  # giả lập lần thứ 3 thành công
        connected = True

print("Thành công!" if connected else "Hết lượt thử")
# Thử kết nối lần 1...
# Thử kết nối lần 2...
# Thử kết nối lần 3...
# Thành công!
```

## Mẫu `while True` kết hợp `break`

Đôi lúc điều kiện dừng nằm tự nhiên ở giữa vòng lặp (chẳng hạn phải đọc dữ liệu người dùng nhập xong mới biết họ có muốn thoát hay không). Thay vì tạo biến cờ lòng vòng, Python rất chuộng mẫu `while True:` đi cùng `break`.

`break` thoát ngay lập tức khỏi vòng lặp hiện tại:

```python
while True:
    choice = input("Chọn chế độ build (debug/release/quit): ").strip().lower()
    if choice == "quit":
        print("Đã hủy")
        break
    if choice in ("debug", "release"):
        print(f"Bắt đầu build bản {choice}...")
        break
    print("Chỉ nhập debug, release hoặc quit nhé")
```

Mẫu này chạy mượt cho các menu CLI đơn giản và các bước xác thực input trước khi cho script chạy tiếp.

## Bỏ qua lượt hiện tại với `continue`

Nếu `break` dừng hẳn cả vòng lặp, thì `continue` chỉ bỏ qua phần còn lại của **lượt hiện tại** và nhảy thẳng lên đầu vòng để xét lượt tiếp theo.

```python
turn = 0
while turn < 6:
    turn += 1
    if turn % 3 == 0:
        print(f"Lượt {turn}: quái bị choáng, bỏ lượt")
        continue
    print(f"Lượt {turn}: quái tấn công")
# Lượt 1: quái tấn công
# Lượt 2: quái tấn công
# Lượt 3: quái bị choáng, bỏ lượt
# Lượt 4: quái tấn công
# Lượt 5: quái tấn công
# Lượt 6: quái bị choáng, bỏ lượt
```

Anh em để ý kỹ dòng `turn += 1` nằm **trước** `continue`. Nếu đặt `turn += 1` xuống cuối thân vòng lặp, ngay khi `continue` chạy thì `turn` sẽ không bao giờ tăng nữa, biến thành một vòng lặp vô tận rất khó phát hiện. Ở ví dụ trên mà để `turn += 1` ở cuối, vòng lặp còn kẹt ngay từ lượt 0 vì `0 % 3 == 0`.

## Khối `else` đi kèm `while`

Python có một cú pháp hơi lạ mắt so với C# hay JavaScript: `while ... else`. Khối `else` chỉ chạy khi vòng lặp kết thúc bình thường (điều kiện thành `False`), và **không** chạy nếu vòng lặp bị ngắt giữa chừng bằng `break`.

```python
attempts = 0
target = 7

while attempts < 3:
    attempts += 1
    guess = attempts * 3  # thử 3, 6, 9
    if guess == target:
        print("Mở khóa thành công!")
        break
else:
    print("Hết lượt thử, khóa đã bị niêm phong")
# Hết lượt thử, khóa đã bị niêm phong
```

Bạn không bắt buộc phải dùng `while ... else` mỗi ngày, nhưng biết nó tồn tại sẽ giúp bạn đọc code của người khác không bị khựng lại tự hỏi "sao không có `if` mà lại có `else`".

## Khi nào chọn `while`, khi nào chọn `for`

Nguyên tắc chọn rất đơn giản: đã có sẵn danh sách cần duyệt hoặc biết trước số lượt lặp thì ưu tiên [vòng lặp for](/docs/python/vong-lap-for) cho gọn và ít nguy cơ kẹt vô tận. Chỉ dùng `while` khi điểm dừng phụ thuộc vào trạng thái thay đổi lúc chạy.

## Bài tập

Nhân vật có `100` vàng, mỗi lượt quay gacha tốn `30` vàng. Dùng `while` để quay cho tới khi không đủ tiền quay tiếp. Giả sử đúng lượt thứ `2` thì quay trúng `"Kiếm hiếm"` và dừng quay ngay lập tức. In ra từng lượt quay và số vàng còn lại sau cùng.

<details>
<summary>Xem đáp án</summary>

```python
gold = 100
spins = 0

while gold >= 30:
    gold -= 30
    spins += 1
    print(f"Quay lần {spins}")
    if spins == 2:
        print("Trúng Kiếm hiếm!")
        break

print(f"Vàng còn lại: {gold}")
# Quay lần 1
# Quay lần 2
# Trúng Kiếm hiếm!
# Vàng còn lại: 40
```

</details>
