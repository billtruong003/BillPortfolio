---
title: "Cú pháp C# cơ bản"
description: "Cấu trúc câu lệnh C#, top-level statements so với Main, dấu chấm phẩy, khối lệnh, phân biệt hoa thường và các mã lỗi biên dịch phổ biến."
section: "Bắt đầu"
order: 3
tags: ["cú pháp", "hello world", "top-level statements"]
---

Cài xong môi trường rồi thì giờ anh em mình cùng ngó qua cú pháp C# nhé. C# thuộc họ C (khá gần với C++ và Java) và trình biên dịch của nó rất nghiêm ngặt: thiếu một dấu chấm phẩy hay gõ sai một chữ hoa thôi là build dừng ngay trước khi chương trình kịp chạy.

## Cấu trúc một lệnh cơ bản

```csharp
Console.WriteLine("Hello, World!"); // Hello, World!
```

Bóc tách nhanh từng phần trong dòng trên:

- `Console`: lớp chuẩn quản lý luồng nhập/xuất của cửa sổ dòng lệnh.
- `.WriteLine(...)`: phương thức in nội dung kèm ký tự xuống dòng.
- `"Hello, World!"`: chuỗi ký tự (string literal), bắt buộc đặt trong nháy kép.
- `;`: ký tự kết thúc câu lệnh.

## Top-level statements và phương thức Main

Khi đọc tài liệu cũ (trước C# 9) hoặc vào một số codebase enterprise, các bạn sẽ thấy điểm vào chương trình được viết tường minh như thế này:

```csharp
class Program
{
    static void Main()
    {
        Console.WriteLine("Hello, World!");
    }
}
```

Với **top-level statements** (C# 9+), trình biên dịch tự sinh lớp `Program` và hàm `Main` ngầm phía sau giúp mình luôn. Lưu ý là một project chỉ được phép có duy nhất **một** file dùng top-level statements (thường là `Program.cs`).

Còn khi sang Unity, anh em sẽ không dùng top-level statements đâu nhé: mọi script gắn lên GameObject đều là một `class` kế thừa `MonoBehaviour` và chạy thông qua các callback như `Awake`, `Start`, `Update`.

## Dấu chấm phẩy và khối lệnh

Trình biên dịch C# không dựa vào xuống dòng để tách lệnh mà chỉ nhìn vào dấu `;`. Anh em vẫn có thể viết nhiều lệnh trên một dòng, nhưng cứ giữ mỗi dòng một lệnh để dễ đọc và dễ xem diff trên Git nha:

```csharp
int hp = 100;
int mana = 50;
Console.WriteLine(hp);   // 100
Console.WriteLine(mana); // 50
```

Những lệnh cần chạy chung trong một nhánh điều kiện, vòng lặp hoặc hàm thì gom trong cặp ngoặc nhọn `{ }` (block):

```csharp
int hp = 0;

if (hp <= 0)
{
    Console.WriteLine("Nhân vật đã gục.");
    Console.WriteLine("Game Over");
}
```

Thụt lề không ảnh hưởng tới kết quả chạy, nhưng giúp anh em nhìn rõ khối nào đóng mở ở đâu. Trong VS Code, cứ bấm `Shift+Alt+F` (hoặc `Shift+Option+F` trên macOS) để format nhanh toàn file cho sạch mắt.

## Phân biệt chữ hoa, chữ thường

C# phân biệt hoàn toàn chữ hoa và chữ thường (`case-sensitive`): `score` và `Score` là hai định danh hoàn toàn khác nhau.

```csharp
int score = 10;
Console.WriteLine(score); // 10
// console.writeline(score); // Lỗi CS0103: tên 'console' không tồn tại
// Console.WriteLine(Score); // Lỗi CS0103: tên 'Score' không tồn tại
```

## Các mã lỗi cú pháp hay gặp nhất

Lúc build gặp lỗi, anh em cứ tập thói quen đọc mã `CSxxxx` và số dòng ngay trong output của compiler trước tiên nhé:

| Mã lỗi | Ý nghĩa | Nguyên nhân thường gặp |
| --- | --- | --- |
| `CS1002` | `; expected` | Quên dấu `;` ở cuối dòng báo lỗi hoặc cuối dòng ngay phía trên |
| `CS1513` | `} expected` | Thiếu ngoặc đóng `}` cho một khối lệnh hoặc hàm |
| `CS0103` | The name '...' does not exist | Gõ sai chính tả hoặc sai chữ hoa/thường tên biến, tên lớp |

Ghi chú trong mã nguồn (comment) dùng `//` hoặc `/* ... */`, mình sẽ nói kỹ hơn ở trang [Output và comment](/docs/csharp/output-va-comment) nhé.

## Bài tập

Đoạn code dưới đây đang có 3 lỗi biên dịch. Anh em thử tự sửa lại để chương trình build thành công và in ra `Level 5` nha:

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
