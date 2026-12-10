---
title: "Kiểu dữ liệu trong C#"
description: "Bảng tra cứu các kiểu dữ liệu dựng sẵn trong C#: int, long, float, double, decimal, bool, char, string và cách chọn đúng kiểu khi làm game Unity."
section: "Cơ bản"
order: 6
tags: ["kiểu dữ liệu", "int", "float", "decimal", "string"]
---

Mỗi biến trong C# gắn chặt với một kiểu dữ liệu, quyết định kích thước bộ nhớ, miền giá trị và các phép toán hợp lệ. Nếu chưa quen cú pháp khai báo, xem lại trang [Biến](/docs/csharp/bien).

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

`int` là lựa chọn mặc định cho hầu hết số nguyên. Khi giá trị có nguy cơ vượt ngưỡng 2,1 tỷ (ví dụ tổng sát thương hoặc tiền tệ trong game idle), chuyển sang `long` và dùng dấu gạch dưới `_` để phân tách nhóm chữ số cho dễ đọc:

```csharp
int hp = 100;
long totalDamage = 5_000_000_000L;

Console.WriteLine(hp);          // 100
Console.WriteLine(totalDamage); // 5000000000
```

Gán số vượt giới hạn `int` (như `int x = 5_000_000_000;`) sẽ bị trình biên dịch chặn bằng lỗi `CS0266` vì literal lớn tự động mang kiểu `long`.

## Số thực: `float`, `double` và `decimal`

Trong C#, mọi số thập phân viết không hậu tố (như `5.5`) đều có kiểu `double`. Vì vậy, gán `float speed = 5.5;` hoặc `decimal price = 19.99;` sẽ gây lỗi `CS0664`. Bạn cần thêm hậu tố `f` cho `float` và `m` cho `decimal`:

```csharp
float moveSpeed = 5.5f;
double gravity = 9.81;
decimal price = 19.99m;

Console.WriteLine(moveSpeed); // 5.5
Console.WriteLine(gravity);   // 9.81
Console.WriteLine(price);     // 19.99
```

`float` và `double` biểu diễn theo chuẩn nhị phân IEEE 754 nên luôn tồn tại sai số nhỏ ở một số phân số thập phân. Với tiền thật hoặc giá gói nạp, bắt buộc dùng `decimal`:

```csharp
double a = 0.1 + 0.2;
decimal b = 0.1m + 0.2m;

Console.WriteLine(a == 0.3);  // False (a thực chất là 0.30000000000000004)
Console.WriteLine(b == 0.3m); // True
```

Lưu ý hiển thị: trên hệ điều hành đặt locale Việt Nam (`vi-VN`), `Console.WriteLine` sẽ in dấu phẩy thập phân (`5,5` thay vì `5.5`). Các ví dụ trong tài liệu ghi theo định dạng chuẩn quốc tế (`en-US`).

## `bool`, `char` và `string`

- `bool` nhận hai giá trị `true` hoặc `false` (khi in ra console sẽ hiện `True`/`False`, nhưng trong code luôn viết thường). Xem thêm tại [Kiểu bool](/docs/csharp/bool).
- `char` chứa đúng một ký tự trong nháy đơn `'S'`.
- `string` chứa chuỗi ký tự trong nháy kép `"Kiếm gỗ"`.

```csharp
bool hasKey = false;
char rank = 'S';
string weapon = "Kiếm gỗ";

Console.WriteLine($"{rank} | {weapon} | Key: {hasKey}"); // S | Kiếm gỗ | Key: False
```

`'A'` (`char`) và `"A"` (`string`) là hai kiểu khác hẳn nhau; gán `char c = "A";` sẽ báo lỗi `CS0029`. Chi tiết về xử lý văn bản nằm ở trang [Chuỗi](/docs/csharp/chuoi).

## Lưu ý trong Unity

Toàn bộ API toán học và vật lý của Unity (`Vector2`, `Vector3`, `Quaternion`, `Time.deltaTime`, `Mathf`, `Rigidbody`) đều dùng **`float`**, không dùng `double`. Hình thành thói quen thêm hậu tố `f` (`5.5f`, `0.25f`) khi làm việc với thông số gameplay giúp tránh hàng loạt lỗi ép kiểu sau này.

Cách chuyển đổi qua lại giữa các kiểu dữ liệu được trình bày ở trang [Ép kiểu](/docs/csharp/ep-kieu).
