---
title: "Cú pháp C# cơ bản"
description: "Cấu trúc câu lệnh C#, top-level statements so với Main, dấu chấm phẩy, khối lệnh, phân biệt hoa thường và các mã lỗi biên dịch phổ biến."
section: "Bắt đầu"
order: 3
tags: ["cú pháp", "hello world", "top-level statements"]
---

C# có cú pháp thuộc họ C (gần với C++ và Java) và trình biên dịch rất nghiêm ngặt: thiếu một dấu chấm phẩy hay gõ sai một chữ hoa đều dừng ở bước build trước khi chương trình chạy.

## Cấu trúc một lệnh cơ bản

```csharp
Console.WriteLine("Hello, World!"); // Hello, World!
```

- `Console`: lớp chuẩn quản lý luồng nhập/xuất của cửa sổ dòng lệnh.
- `.WriteLine(...)`: phương thức in nội dung kèm ký tự xuống dòng.
- `"Hello, World!"`: chuỗi ký tự (string literal), bắt buộc đặt trong nháy kép.
- `;`: ký tự kết thúc câu lệnh.

## Top-level statements và phương thức Main

Trong tài liệu cũ (trước C# 9) hoặc một số codebase enterprise, điểm vào chương trình được viết tường minh:

```csharp
class Program
{
    static void Main()
    {
        Console.WriteLine("Hello, World!");
    }
}
```

Với **top-level statements** (C# 9+), trình biên dịch tự sinh lớp `Program` và hàm `Main` ngầm phía sau. Một project chỉ được phép có duy nhất **một** file dùng top-level statements (thường là `Program.cs`).

Trong Unity, bạn sẽ không dùng top-level statements: mọi script gắn lên GameObject đều là một `class` kế thừa `MonoBehaviour` và chạy thông qua các callback như `Awake`, `Start`, `Update`.

## Dấu chấm phẩy và khối lệnh

Trình biên dịch C# không dựa vào xuống dòng để tách lệnh mà chỉ căn cứ vào dấu `;`. Bạn có thể viết nhiều lệnh trên một dòng, nhưng nên giữ mỗi dòng một lệnh để dễ đọc và dễ diff trên Git:

```csharp
int hp = 100;
int mana = 50;
Console.WriteLine(hp);   // 100
Console.WriteLine(mana); // 50
```

Các lệnh cần chạy chung trong một nhánh điều kiện, vòng lặp hoặc hàm được gom trong cặp ngoặc nhọn `{ }` (block):

```csharp
int hp = 0;

if (hp <= 0)
{
    Console.WriteLine("Nhân vật đã gục.");
    Console.WriteLine("Game Over");
}
```

Thụt lề không ảnh hưởng tới hành vi chạy, nhưng giúp kiểm soát phạm vi đóng/mở khối. Trong VS Code, dùng `Shift+Alt+F` (hoặc `Shift+Option+F` trên macOS) để format nhanh toàn file.

## Phân biệt chữ hoa, chữ thường

C# phân biệt hoàn toàn chữ hoa và chữ thường (`case-sensitive`): `score` và `Score` là hai định danh khác nhau.

```csharp
int score = 10;
Console.WriteLine(score); // 10
// console.writeline(score); // Lỗi CS0103: tên 'console' không tồn tại
// Console.WriteLine(Score); // Lỗi CS0103: tên 'Score' không tồn tại
```

## Các mã lỗi cú pháp hay gặp nhất

Khi build lỗi, hãy đọc mã `CSxxxx` và số dòng ngay trong output của compiler:

| Mã lỗi | Ý nghĩa | Nguyên nhân thường gặp |
| --- | --- | --- |
| `CS1002` | `; expected` | Quên dấu `;` ở cuối dòng báo lỗi hoặc cuối dòng ngay phía trên |
| `CS1513` | `} expected` | Thiếu ngoặc đóng `}` cho một khối lệnh hoặc hàm |
| `CS0103` | The name '...' does not exist | Gõ sai chính tả hoặc sai chữ hoa/thường tên biến, tên lớp |

Ghi chú trong mã nguồn (comment) dùng `//` hoặc `/* ... */`, xem chi tiết ở trang [Output và comment](/docs/csharp/output-va-comment).

## Bài tập

Đoạn code dưới đây có 3 lỗi biên dịch. Sửa lại để chương trình build thành công và in ra `Level 5`:

```csharp
int level = 5
console.WriteLine("Level " + Level);
```

<details>
<summary>Xem đáp án</summary>

1. Thêm `;` ở cuối dòng khai báo `level`.
2. Đổi `console` thành `Console` (viết hoa `C`).
3. Đổi `Level` thành `level` cho khớp tên biến đã khai báo.

```csharp
int level = 5;
Console.WriteLine("Level " + level); // Level 5
```

</details>
