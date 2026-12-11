---
title: "Cú pháp Python cơ bản"
description: "Nắm vững cú pháp Python 3: quy tắc thụt lề thay ngoặc nhọn, cách sửa lỗi IndentationError và TabError, in dữ liệu với print() và viết comment chuẩn."
section: "Bắt đầu"
order: 3
tags: ["cú pháp python", "thụt lề", "indentationerror", "print", "comment"]
---

Với những bạn chuyển từ C# hoặc JavaScript sang Python, cú sốc nhẹ đầu tiên thường nằm ở chỗ: cặp ngoặc nhọn `{ }` biến đi đâu mất rồi? Trong Python, khoảng trắng ở đầu dòng không phải để căn chỉnh cho đẹp mắt, mà nó chính là một phần của cú pháp để xác định cấu trúc chương trình.

## Thụt lề quyết định khối lệnh

Mỗi khi một dòng kết thúc bằng dấu hai chấm `:`, Python hiểu rằng bạn đang mở ra một khối lệnh mới. Tất cả những dòng nằm bên trong khối đó bắt buộc phải thụt vào cùng một mức:

```python
hp = 20

if hp < 30:
    print("Máu yếu rồi!")
    print("Tự động dùng bình hồi máu")
print("Tiếp tục vòng lặp game")
```

Ở đoạn trên, hai dòng `print` đầu tiên thụt vào 4 dấu cách nên thuộc về nhánh `if`. Chúng chỉ chạy khi `hp < 30`. Dòng cuối quay lại sát lề trái nên luôn được thực thi bất kể lượng máu là bao nhiêu. Nếu bạn đổi `hp = 20` thành `hp = 80`, chỉ có dòng cuối được in ra.

Quy chuẩn chung của toàn bộ cộng đồng Python là **4 dấu cách** cho mỗi cấp thụt lề. Trong VS Code, khi mở file `.py`, nhấn phím `Tab` sẽ tự động chèn đúng 4 dấu cách nên anh em không cần ngồi bấm phím Space thủ công đâu.

## Xử lý `IndentationError` và `TabError`

Vì thụt lề mang ý nghĩa cú pháp, chỉ cần lệch một chút là Python từ chối chạy ngay từ lúc đọc file. Có ba lỗi rất dễ gặp:

**Quên thụt vào sau dấu `:`:**

```python
if hp < 30:
print("Máu yếu rồi!")
# IndentationError: expected an indented block after 'if' statement on line 1
```

**Tự dưng thụt vào khi không mở khối nào:**

```python
gold = 100
    print(gold)
# IndentationError: unexpected indent
```

**Các dòng trong cùng một khối thụt không đều nhau:**

```python
if hp < 30:
    print("Máu yếu rồi!")
      print("Uống bình máu đi")
# IndentationError: unexpected indent
```

Ngoài ra, lúc chép code từ tài liệu trên mạng về, đôi khi file của bạn bị trộn lẫn cả ký tự Tab thật lẫn dấu cách. Nhìn bằng mắt thường trên màn hình có vẻ thẳng tắp, nhưng lúc chạy Python lại báo `TabError: inconsistent use of tabs and spaces in indentation`. Gặp ca này, anh em chỉ cần nhấn `Ctrl+Shift+P` trong VS Code, gõ **Convert Indentation to Spaces** rồi Enter là sạch sẽ ngay.

## In kết quả và gỡ lỗi nhanh với `print()`

Khi viết tool hoặc script tự động hóa, `print()` là công cụ bạn gọi thường xuyên nhất để theo dõi tiến trình. Khi truyền nhiều giá trị cách nhau bằng dấu phẩy, `print()` tự động nối chúng lại bằng một dấu cách:

```python
asset_name = "hero_idle.png"
size_kb = 248
print("Đang xử lý:", asset_name, "Dung lượng:", size_kb, "KB")
# Đang xử lý: hero_idle.png Dung lượng: 248 KB
```

Anh em có thể tinh chỉnh ký tự ngăn cách bằng `sep` và ký tự kết thúc dòng bằng `end`:

```python
print("Kiếm", "Khiên", "Cung", sep=" | ")  # Kiếm | Khiên | Cung

print("Đang nén texture", end="...")
print("xong!")
# Đang nén texture...xong!
```

Mặc định, mỗi lệnh `print()` tự động xuống dòng (`end="\n"`). Đổi `end="..."` giúp hai lần in nối liền trên cùng một dòng, rất hay dùng khi làm thanh trạng thái đơn giản trên terminal.

## Viết comment sao cho có ích

Mọi nội dung nằm sau dấu `#` trên cùng một dòng đều được Python bỏ qua. Bạn có thể đặt comment trên một dòng riêng hoặc nằm ở cuối dòng code:

```python
# Giữ tỉ lệ gốc của Blender (1 đơn vị = 1 mét) trước khi xuất sang Unity
scale_factor = 1.0
damage = 12 * 2  # Đòn chí mạng nhân đôi sát thương cơ bản
```

Python không có cặp ký hiệu comment nhiều dòng kiểu `/* ... */` như C#. Khi muốn tạm vô hiệu hóa cả một đoạn code trong VS Code, anh em chỉ cần bôi đen đoạn đó rồi bấm `Ctrl+/`, trình soạn thảo sẽ tự thêm hoặc gỡ dấu `#` cho từng dòng.

Một thói quen tốt khi làm việc nhóm là dùng comment để giải thích **vì sao** mình viết như vậy, chứ đừng diễn dịch lại những gì dòng code đã nói quá rõ:

- Comment thừa: `hp = hp - 10  # trừ 10 máu`
- Comment có giá trị: `hp = hp - 10  # sát thương chuẩn từ bẫy gai, bỏ qua chỉ số giáp`

## Mỗi dòng một lệnh và cách ngắt dòng dài

Python không dùng dấu `;` để kết thúc câu lệnh; xuống dòng là hết một lệnh. Tuy nhiên, nếu một phép tính hoặc danh sách tham số quá dài, anh em hoàn toàn có thể ngắt xuống nhiều dòng miễn là chúng nằm gọn bên trong cặp ngoặc tròn `()`, ngoặc vuông `[]` hoặc ngoặc nhọn `{}`:

```python
total_gold = (
    120
    + 45
    + 300
)
print(total_gold)  # 465
```

Cách viết này dễ đọc hơn nhiều so với việc dùng dấu gạch chéo ngược `\` ở cuối dòng.

## Thử tay sửa lỗi thụt lề

Đoạn script kiểm tra lên cấp dưới đây đang bị lệch thụt lề ở hai chỗ. Anh em thử nhìn nhanh xem cần sửa dòng nào để chương trình chạy trơn tru và in ra `"Lên cấp!"` cùng `"Level mới: 6"`:

```python
exp = 120
level = 5
if exp >= 100:
level = level + 1
    print("Lên cấp!")
  print("Level mới:", level)
```

<details>
<summary>Xem đáp án</summary>

```python
exp = 120
level = 5
if exp >= 100:
    level = level + 1
    print("Lên cấp!")           # Lên cấp!
    print("Level mới:", level)  # Level mới: 6
```

Cả ba dòng bên trong khối `if` cần thẳng hàng ở mức 4 dấu cách. Nếu muốn dòng `"Level mới:"` luôn in ra kể cả khi chưa đủ điểm kinh nghiệm, bạn kéo nó sát lề trái thay vì để lửng lơ ở mức 2 dấu cách.

</details>

Nắm chắc luật thụt lề rồi, giờ mình bước sang phần cơ bản của ngôn ngữ với bài [Biến trong Python](/docs/python/bien) nhé.
