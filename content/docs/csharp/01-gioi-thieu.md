---
title: "Giới thiệu C#"
description: "Tổng quan về C# và .NET 8, phạm vi ứng dụng và lý do nên nắm vững C# thuần trước khi viết script Unity."
section: "Bắt đầu"
order: 1
tags: ["giới thiệu", "c#", ".net", "unity"]
---

C# là ngôn ngữ lập trình hướng đối tượng, kiểm tra kiểu tĩnh (statically typed) do Microsoft phát triển, chạy trên nền tảng .NET. Trong phát triển game, đây là ngôn ngữ chính để viết gameplay, UI và editor tool cho Unity.

Loạt tài liệu này đi qua C# thuần chạy trên console (.NET 8, C# 12) để bạn nắm chắc ngôn ngữ trước khi làm việc với vòng đời và API của Unity.

## Phạm vi sử dụng của C#

- **Game:** Unity dùng C# cho toàn bộ script gameplay và Editor tooling. Godot 4 cũng hỗ trợ bản .NET dùng C#.
- **Backend / API:** ASP.NET Core dùng để xây dựng server game, leaderboard, auth API và web service.
- **Desktop & Tooling:** WPF, .NET MAUI, hoặc các CLI tool xử lý asset, chuyển đổi dữ liệu level sang JSON/CSV, tự động hóa build pipeline.

## Cấu trúc một chương trình tối giản

Từ C# 9 trở đi, bạn không cần khai báo `class Program` và `static void Main` cho file chạy chính. Cách viết thẳng lệnh ra file này gọi là **top-level statements**, và mọi ví dụ chạy độc lập trong bộ tài liệu này đều dùng cú pháp đó:

```csharp
int hp = 100;
int damage = 35;

hp -= damage;
Console.WriteLine($"Máu còn lại: {hp}"); // Máu còn lại: 65
```

## C# và .NET khác nhau ở đâu

Hai khái niệm này tách biệt rõ:

- **C#** là ngôn ngữ: cú pháp, hệ thống kiểu, quy tắc biên dịch (bộ tài liệu dùng **C# 12**).
- **.NET** là runtime và thư viện chuẩn: trình biên dịch Roslyn, CLR chạy mã IL, cùng các lớp dựng sẵn như `Console`, `Math`, `Random`, `List<T>` (bộ tài liệu dùng **.NET 8**).

Khi tra cứu tài liệu bên ngoài, hãy tránh nhầm sang **.NET Framework 4.x**. Đó là nhánh cũ chỉ chạy trên Windows; phiên bản hiện đại là **.NET 6 / 8+** (không có chữ "Framework").

## Tại sao nên nắm C# thuần trước khi mở Unity

Khi học song song cả ngôn ngữ lẫn Unity Engine, rất khó khoanh vùng nguyên nhân lỗi. Một lỗi `NullReferenceException` có thể xuất phát từ việc hiểu sai tham chiếu C#, hoặc chỉ vì bạn quên gán reference trong Inspector.

Tách phần ngôn ngữ ra console giúp:

- Biên dịch và chạy trong chưa đầy 1 giây, không tốn thời gian domain reload của Unity.
- Tách biệt hoàn toàn lỗi ngôn ngữ khỏi scene, prefab và component lifecycle.
- Khi chuyển sang Unity, bạn chỉ cần học thêm các API đặc thù (`MonoBehaviour`, `Update`, `Transform`, `GetComponent`).

Logic C# ở hai môi trường là một, chỉ khác lớp giao tiếp với hệ thống:

```csharp
// C# thuần (.NET Console)
int hp = 100;
hp -= 20;
Console.WriteLine(hp); // 80
```

```csharp
// Script trong Unity (bên trong một MonoBehaviour)
// hp -= 20;
// Debug.Log(hp);
```

## Lộ trình đọc tài liệu

1. Môi trường chạy: [Cài đặt .NET 8 và VS Code](/docs/csharp/cai-dat).
2. Cú pháp cốt lõi: [Cú pháp cơ bản](/docs/csharp/cu-phap), [Output và comment](/docs/csharp/output-va-comment).
3. Dữ liệu và biểu thức: [Biến](/docs/csharp/bien), [Kiểu dữ liệu](/docs/csharp/kieu-du-lieu), [Ép kiểu](/docs/csharp/ep-kieu), [Toán tử](/docs/csharp/toan-tu).
4. Điều khiển luồng: [if else](/docs/csharp/if-else), [vòng lặp for](/docs/csharp/vong-lap-for).
