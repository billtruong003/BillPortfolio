---
title: "Biến trong C#"
description: "Khai báo biến, gán lại giá trị, suy luận kiểu với var, hằng số const và quy ước đặt tên biến trong C# và Unity."
section: "Cơ bản"
order: 5
tags: ["biến", "khai báo", "var", "const"]
---

Bắt đầu bước vào phần cơ bản của ngôn ngữ rồi nha. Mở bất kỳ script Unity nào lên, thứ đầu tiên anh em thấy luôn là hàng loạt biến như `hp`, `moveSpeed`, `isAlive`... Bill cũng luôn khuyên các bạn mới nên nắm thật chắc phần biến và quy ước đặt tên ngay từ đầu, vì sau này làm dự án dài sẽ đỡ rối hơn rất nhiều.

Nói ngắn gọn, biến là một vùng nhớ có tên để lưu dữ liệu lúc chương trình chạy. Do C# kiểm tra kiểu tĩnh, mọi biến đều phải xác định rõ kiểu dữ liệu ngay từ lúc biên dịch.

## Khai báo và gán giá trị

Cú pháp chuẩn gồm **kiểu dữ liệu**, **tên biến** và **giá trị khởi tạo**:

```csharp
int hp = 100;
string playerName = "Bill";
float moveSpeed = 5.5f;
bool isAlive = true;
```

Khi muốn cập nhật giá trị về sau, anh em chỉ cần gọi tên biến, đừng viết lại tên kiểu nhé. Nếu khai báo lặp kiểu cùng tên trong cùng phạm vi (ví dụ gõ lại `int hp = 80;`), compiler sẽ báo ngay lỗi `CS0128` (biến cục bộ đã được định nghĩa).

```csharp
int hp = 100;
hp = 80;
hp += 10;
Console.WriteLine(hp); // 90
```

## Suy luận kiểu với `var`

Khi kiểu dữ liệu ở vế phải đã quá rõ ràng rồi, anh em có thể dùng từ khóa `var` để trình biên dịch tự suy luận giúp code đỡ rườm rà:

```csharp
var gold = 250;       // int
var heroName = "Aki"; // string
var jumpForce = 7.5f; // float
```

Lưu ý là `var` **không** phải kiểu động (như `any` hay biến bên Python/JavaScript) đâu nha. Sau dòng `var gold = 250;`, kiểu của `gold` đã chốt cứng là `int`; nếu thử gán `gold = "nhiều";` là báo lỗi biên dịch ngay lập tức.

Kinh nghiệm thực tế: chỉ nên dùng `var` khi nhìn vế phải là biết ngay kiểu gì (như literal, `new List<Enemy>()`, hoặc ép kiểu tường minh). Còn nếu vế phải là một hàm kiểu `var data = GetStats();` thì cứ ghi rõ kiểu ra để đồng đội đọc code đỡ phải rê chuột kiểm tra.

## Hằng số `const`

Dùng `const` cho những giá trị cố định ngay từ lúc biên dịch (giới hạn cấp độ, hằng số vật lý...). Mọi chỗ cố tình gán lại đều bị compiler chặn đứng bằng lỗi `CS0131`:

```csharp
const int MaxHp = 100;
const float Gravity = 9.81f;
// MaxHp = 120; // Lỗi CS0131
```

`const` chỉ dùng được với các kiểu cơ bản (`int`, `float`, `bool`, `string`...) và bắt buộc gán giá trị ngay lúc khai báo. Với những giá trị chỉ biết lúc chạy (ví dụ tạo `new Vector3(...)` hay đọc từ cấu hình) mà vẫn muốn giữ cố định sau khi khởi tạo, các bạn sẽ dùng `readonly` ở phần class sau này.

## Quy tắc và quy ước đặt tên

Quy tắc bắt buộc của trình biên dịch:

- Bắt đầu bằng chữ cái hoặc dấu `_`, không bắt đầu bằng chữ số (`player1` hợp lệ, `1player` lỗi).
- Không chứa khoảng trắng và không trùng từ khóa C# (`int`, `class`, `for`, `return`...).
- Phân biệt hoa thường (`hp` và `HP` là hai biến riêng biệt).

Quy ước anh em sẽ gặp rất đều trong các dự án C# và Unity:

| Phạm vi | Quy ước | Ví dụ |
| --- | --- | --- |
| Biến cục bộ, tham số hàm | `camelCase` | `moveSpeed`, `enemyCount` |
| Field private trong class | `_camelCase` | `_currentHp`, `_rigidbody` |
| Hằng số, Property, Method | `PascalCase` | `MaxHp`, `MoveSpeed` |

## Lưu ý trong Unity

Khi khai báo biến ở cấp class trong một `MonoBehaviour`, nếu anh em muốn chỉnh giá trị trực tiếp trên Inspector mà vẫn giữ tính đóng gói (không để script khác tự ý sửa bừa), hãy dùng `[SerializeField] private` thay vì mở `public` nhé:

```csharp
// Trong Unity MonoBehaviour:
// [SerializeField] private float _moveSpeed = 5.5f;
// [SerializeField] private int _maxHp = 100;
```

Để xem chi tiết từng kiểu dữ liệu và giới hạn bộ nhớ, anh em đi tiếp sang trang [Kiểu dữ liệu](/docs/csharp/kieu-du-lieu) nha.
