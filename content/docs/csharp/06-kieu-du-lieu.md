---
title: "Kiểu dữ liệu trong C#"
description: "Bảng tra cứu các kiểu dữ liệu dựng sẵn trong C#: int, long, float, double, decimal, bool, char, string và cách chọn đúng kiểu khi làm game Unity."
section: "Cơ bản"
order: 6
tags: ["kiểu dữ liệu", "int", "float", "decimal", "string"]
---

Mỗi biến trong C# đều gắn chặt với một kiểu dữ liệu cụ thể, quyết định kích thước bộ nhớ, miền giá trị và những phép toán anh em được phép thực hiện trên nó. Bạn nào chưa quen cú pháp khai báo thì ghé lại trang [Biến](/docs/csharp/bien) xem qua trước nhé.

## Bảng tra cứu nhanh

| Kiểu | Kích thước | Miền / Đặc điểm | Hậu tố literal | Dùng phổ biến |
| --- | --- | --- | --- | --- |
| `int` | 4 byte | -2.147.483.648 đến 2.147.483.647 | không cần | HP, level, số lượng item, chỉ số mảng |
| `long` | 8 byte | ±9.22 × 10^18 | `L` | Điểm số game idle, tổng damage, timestamp |
| `float` | 4 byte | ~6-9 chữ số có nghĩa | `f` | Tọa độ, vận tốc, thời gian trong Unity |
| `double` | 8 byte | ~15-17 chữ số có nghĩa | mặc định (hoặc `d`) | Tính toán khoa học, `System.Math` |
| `decimal` | 16 byte | 28-29 chữ số thập phân chính xác | `m` | Tiền tệ, giá gói IAP trong shop |
| `bool` | 1 byte | `true` hoặc `false` | không cần | Cờ trạng thái (`isAlive`, `isGrounded`) |
| `char` | 2 byte | Một ký tự UTF-16 (`'A'`) | nháy đơn | Phím tắt, xếp hạng (`'S'`, `'A'`) |
| `string` | tham chiếu | Chuỗi ký tự bất biến (`"Aki"`) | nháy kép | Tên nhân vật, lời thoại, ID |

## Số nguyên: `int` và `long`

Phần lớn số nguyên anh em cứ mặc định dùng `int`. Chỉ khi nào con số có nguy cơ vượt mốc 2,1 tỷ (như tổng sát thương hoặc tiền tệ trong game idle/clicker), lúc đó hãy đổi sang `long` và chèn thêm dấu gạch dưới `_` để phân tách nhóm số cho dễ nhìn:

```csharp
int hp = 100;
long totalDamage = 5_000_000_000L;

Console.WriteLine(hp);          // 100
Console.WriteLine(totalDamage); // 5000000000
```

Nếu gán số vượt ngưỡng `int` (kiểu `int x = 5_000_000_000;`), trình biên dịch sẽ chặn ngay bằng lỗi `CS0266` vì literal lớn như vậy tự động mang kiểu `long`.

## Số thực: `float`, `double` và `decimal`

Trong C#, mọi số thập phân viết không có hậu tố (như `5.5`) đều mặc định là `double`. Thế nên viết `float speed = 5.5;` hay `decimal price = 19.99;` sẽ gặp lỗi `CS0664` ngay. Anh em nhớ gắn thêm hậu tố `f` cho `float` và `m` cho `decimal` nhé:

```csharp
float moveSpeed = 5.5f;
double gravity = 9.81;
decimal price = 19.99m;

Console.WriteLine(moveSpeed); // 5.5
Console.WriteLine(gravity);   // 9.81
Console.WriteLine(price);     // 19.99
```

`float` và `double` lưu theo chuẩn nhị phân IEEE 754 nên luôn có sai số cực nhỏ ở một vài phân số thập phân. Riêng khi tính tiền thật hoặc giá gói nạp trong shop, các bạn bắt buộc phải dùng `decimal`:

```csharp
double a = 0.1 + 0.2;
decimal b = 0.1m + 0.2m;

Console.WriteLine(a == 0.3);  // False (a thực chất là 0.30000000000000004)
Console.WriteLine(b == 0.3m); // True
```

Một điểm hay làm mọi người bất ngờ: trên máy đặt locale Việt Nam (`vi-VN`), `Console.WriteLine` sẽ in dấu phẩy thập phân (`5,5` thay vì `5.5`). Các ví dụ trong tài liệu này đều ghi theo chuẩn quốc tế (`en-US`) cho thống nhất nha.

## `bool`, `char` và `string`

- `bool` chỉ nhận `true` hoặc `false` (lúc in ra console sẽ hiện `True`/`False`, còn trong code luôn viết thường). Xem thêm tại [Kiểu bool](/docs/csharp/bool).
- `char` chứa đúng một ký tự nằm trong nháy đơn `'S'`.
- `string` chứa chuỗi ký tự nằm trong nháy kép `"Kiếm gỗ"`.

```csharp
bool hasKey = false;
char rank = 'S';
string weapon = "Kiếm gỗ";

Console.WriteLine($"{rank} | {weapon} | Key: {hasKey}"); // S | Kiếm gỗ | Key: False
```

`'A'` (`char`) và `"A"` (`string`) là hai kiểu hoàn toàn khác nhau; gán `char c = "A";` sẽ báo lỗi `CS0029`. Phần xử lý văn bản sâu hơn mình có tách riêng ở trang [Chuỗi](/docs/csharp/chuoi).

## Lưu ý trong Unity

Toàn bộ API toán học và vật lý của Unity (`Vector2`, `Vector3`, `Quaternion`, `Time.deltaTime`, `Mathf`, `Rigidbody`) đều dùng **`float`**, không dùng `double`. Tập thói quen thêm đuôi `f` (`5.5f`, `0.25f`) khi làm việc với thông số gameplay ngay từ bây giờ sẽ giúp anh em né được hàng tá lỗi ép kiểu về sau.

Tiếp theo, mình cùng xem cách chuyển đổi qua lại giữa các kiểu dữ liệu ở trang [Ép kiểu](/docs/csharp/ep-kieu) nhé.
