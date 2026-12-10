---
title: "Biến trong C#"
description: "Khai báo biến, gán lại giá trị, suy luận kiểu với var, hằng số const và quy ước đặt tên biến trong C# và Unity."
section: "Cơ bản"
order: 5
tags: ["biến", "khai báo", "var", "const"]
---

Biến là một vùng nhớ được đặt tên để lưu trữ dữ liệu trong quá trình chương trình chạy. Vì C# kiểm tra kiểu tĩnh, mọi biến đều phải có kiểu dữ liệu xác định ngay tại thời điểm biên dịch.

## Khai báo và gán giá trị

Cú pháp chuẩn gồm **kiểu dữ liệu**, **tên biến** và **giá trị khởi tạo**:

```csharp
int hp = 100;
string playerName = "Bill";
float moveSpeed = 5.5f;
bool isAlive = true;
```

Khi cập nhật giá trị về sau, chỉ dùng tên biến, không viết lại tên kiểu. Khai báo lặp kiểu cùng tên trong cùng phạm vi (ví dụ viết lại `int hp = 80;`) sẽ gây lỗi biên dịch `CS0128` (biến cục bộ đã được định nghĩa).

```csharp
int hp = 100;
hp = 80;
hp += 10;
Console.WriteLine(hp); // 90
```

## Suy luận kiểu với `var`

Khi kiểu dữ liệu đã hiển nhiên từ vế phải, từ khóa `var` cho phép trình biên dịch tự suy luận kiểu giúp code gọn hơn:

```csharp
var gold = 250;       // int
var heroName = "Aki"; // string
var jumpForce = 7.5f; // float
```

`var` **không** phải kiểu động (như `any` hay biến trong Python/JavaScript). Sau dòng `var gold = 250;`, kiểu của `gold` cố định là `int`; gán `gold = "nhiều";` sẽ báo lỗi biên dịch ngay lập tức.

Chỉ nên dùng `var` khi kiểu ở vế phải dễ nhận ra (literal, `new List<Enemy>()`, hoặc ép kiểu tường minh). Nếu vế phải là lời gọi hàm không rõ kiểu trả về như `var data = GetStats();`, ghi rõ kiểu giúp người đọc không phải rê chuột kiểm tra.

## Hằng số `const`

Dùng `const` cho giá trị cố định ngay tại lúc biên dịch (giới hạn cấp độ, hệ số cố định). Mọi thao tác gán lại đều bị compiler chặn với lỗi `CS0131`:

```csharp
const int MaxHp = 100;
const float Gravity = 9.81f;
// MaxHp = 120; // Lỗi CS0131
```

`const` chỉ dùng được cho kiểu cơ bản (`int`, `float`, `bool`, `string`...) và bắt buộc khởi tạo ngay. Với các giá trị chỉ biết lúc chạy (ví dụ tạo `new Vector3(...)` hay đọc từ cấu hình) nhưng không muốn đổi sau khi khởi tạo, bạn sẽ dùng `readonly` ở phần class.

## Quy tắc và quy ước đặt tên

Quy tắc bắt buộc của trình biên dịch:

- Bắt đầu bằng chữ cái hoặc dấu `_`, không bắt đầu bằng chữ số (`player1` hợp lệ, `1player` lỗi).
- Không chứa khoảng trắng và không trùng từ khóa C# (`int`, `class`, `for`, `return`...).
- Phân biệt hoa thường (`hp` và `HP` là hai biến riêng biệt).

Quy ước phổ biến trong các dự án C# và Unity:

| Phạm vi | Quy ước | Ví dụ |
| --- | --- | --- |
| Biến cục bộ, tham số hàm | `camelCase` | `moveSpeed`, `enemyCount` |
| Field private trong class | `_camelCase` | `_currentHp`, `_rigidbody` |
| Hằng số, Property, Method | `PascalCase` | `MaxHp`, `MoveSpeed` |

## Lưu ý trong Unity

Khi khai báo biến ở cấp độ class trong một `MonoBehaviour`, nếu muốn chỉnh giá trị trực tiếp trong cửa sổ Inspector mà vẫn giữ tính đóng gói (không để script khác tự ý sửa bừa), hãy dùng `[SerializeField] private` thay vì `public`:

```csharp
// Trong Unity MonoBehaviour:
// [SerializeField] private float _moveSpeed = 5.5f;
// [SerializeField] private int _maxHp = 100;
```

Để xem chi tiết từng kiểu dữ liệu và giới hạn bộ nhớ, tiếp tục ở trang [Kiểu dữ liệu](/docs/csharp/kieu-du-lieu).
