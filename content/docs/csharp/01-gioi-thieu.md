---
title: "Giới thiệu C#"
description: "Tổng quan về C# và .NET 8, phạm vi ứng dụng và lý do nên nắm vững C# thuần trước khi viết script Unity."
section: "Bắt đầu"
order: 1
tags: ["giới thiệu", "c#", ".net", "unity"]
---

Hello anh em, lại là Bill đây. Chào mừng mọi người đến với bộ tài liệu C# mà mình soạn riêng cho những bạn đang chuẩn bị bước vào làm game với Unity (hoặc đơn giản là muốn nắm thật chắc nền tảng C# trước khi đi xa hơn).

C# là ngôn ngữ lập trình hướng đối tượng, kiểm tra kiểu tĩnh (statically typed) do Microsoft phát triển, chạy trên nền tảng .NET. Trong mảng phát triển game, đây là ngôn ngữ chính để anh em viết gameplay, UI và cả editor tool cho Unity.

Loạt bài này sẽ đi từ C# thuần chạy trên console (.NET 8, C# 12) để anh em nắm vững ngôn ngữ trước, rồi sau đó làm việc với vòng đời và API của Unity sẽ nhẹ nhàng hơn rất nhiều.

## Phạm vi sử dụng của C#

- **Game:** Unity dùng C# cho toàn bộ script gameplay và Editor tooling. Godot 4 cũng hỗ trợ bản .NET dùng C#.
- **Backend / API:** ASP.NET Core dùng để xây dựng server game, leaderboard, auth API và web service.
- **Desktop & Tooling:** WPF, .NET MAUI, hoặc các CLI tool xử lý asset, chuyển đổi dữ liệu level sang JSON/CSV, tự động hóa build pipeline.

## Cấu trúc một chương trình tối giản

Từ C# 9 trở đi, anh em không cần phải viết khung `class Program` và `static void Main` dài dòng cho file chạy chính nữa. Cách viết thẳng lệnh ra file này gọi là **top-level statements**, và mọi ví dụ chạy độc lập trong bộ tài liệu này đều dùng cú pháp gọn nhẹ đó nha:

```csharp
int hp = 100;
int damage = 35;

hp -= damage;
Console.WriteLine($"Máu còn lại: {hp}"); // Máu còn lại: 65
```

## C# và .NET khác nhau ở đâu

Nhiều bạn mới học hay gộp hai khái niệm này làm một, thực ra chúng tách biệt khá rõ:

- **C#** là ngôn ngữ: cú pháp, hệ thống kiểu, quy tắc biên dịch (bộ tài liệu dùng **C# 12**).
- **.NET** là runtime và thư viện chuẩn: trình biên dịch Roslyn, CLR chạy mã IL, cùng các lớp dựng sẵn như `Console`, `Math`, `Random`, `List<T>` (bộ tài liệu dùng **.NET 8**).

Khi tra cứu tài liệu bên ngoài, anh em nhớ tránh nhầm sang **.NET Framework 4.x** nhé. Đó là nhánh cũ chỉ chạy trên Windows; phiên bản hiện đại bây giờ là **.NET 6 / 8+** (không có chữ "Framework").

## Tại sao nên nắm C# thuần trước khi mở Unity

Trước đây mình thấy rất nhiều bạn học song song cả C# lẫn Unity Engine ngay từ ngày đầu, kết quả là lúc gặp lỗi rất khó khoanh vùng nguyên nhân. Một lỗi `NullReferenceException` có thể do hiểu sai tham chiếu trong C#, hoặc chỉ đơn giản là quên kéo thả reference trong Inspector.

Tách phần ngôn ngữ ra chạy trên console giúp anh em:

- Biên dịch và chạy trong chưa đầy 1 giây, không tốn thời gian chờ domain reload của Unity.
- Tách biệt hoàn toàn lỗi ngôn ngữ khỏi scene, prefab và component lifecycle.
- Tới lúc mở Unity lên, anh em chỉ cần tập trung học thêm các API đặc thù (`MonoBehaviour`, `Update`, `Transform`, `GetComponent`).

Bản chất logic C# ở hai môi trường là một, chỉ khác lớp giao tiếp với hệ thống thôi:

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

Anh em có thể đi tuần tự theo 4 chặng này nhé:

1. Môi trường chạy: [Cài đặt .NET 8 và VS Code](/docs/csharp/cai-dat).
2. Cú pháp cốt lõi: [Cú pháp cơ bản](/docs/csharp/cu-phap), [Output và comment](/docs/csharp/output-va-comment).
3. Dữ liệu và biểu thức: [Biến](/docs/csharp/bien), [Kiểu dữ liệu](/docs/csharp/kieu-du-lieu), [Ép kiểu](/docs/csharp/ep-kieu), [Toán tử](/docs/csharp/toan-tu).
4. Điều khiển luồng: [if else](/docs/csharp/if-else), [vòng lặp for](/docs/csharp/vong-lap-for).
