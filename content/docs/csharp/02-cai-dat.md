---
title: "Cài đặt C# với .NET 8 và VS Code"
description: "Cài .NET 8 SDK, VS Code và C# Dev Kit, khởi tạo console app bằng dotnet CLI và xử lý lỗi PATH."
section: "Bắt đầu"
order: 2
tags: ["cài đặt", ".net 8", "vs code", "dotnet"]
---

Để biên dịch và chạy C# thuần trên máy, bạn cần **.NET 8 SDK** và một editor hỗ trợ ngôn ngữ C#. Trong dự án Unity thực tế, nhiều lập trình viên dùng JetBrains Rider hoặc Visual Studio; nhưng để học C# thuần và chạy thử snippet nhanh, **VS Code + .NET CLI** gọn nhẹ và khởi động nhanh hơn.

## 1. Cài .NET 8 SDK

Lưu ý phân biệt hai gói tải trên trang Microsoft:

- **SDK**: bao gồm trình biên dịch, lệnh `dotnet` để build/run và toàn bộ runtime. **Đây là bản cần cài.**
- **Runtime**: chỉ dùng để chạy file thực thi đã build sẵn, không biên dịch được code.

Các bước cài đặt:

1. Truy cập `dotnet.microsoft.com/download`.
2. Chọn **.NET 8.0**, cột **SDK**, đúng kiến trúc máy (Windows x64, macOS Arm64 cho Apple Silicon, hoặc Linux).
3. Chạy bộ cài theo mặc định.

Sau khi cài xong, mở một cửa sổ terminal **mới** (PowerShell trên Windows, Terminal trên macOS/Linux) và kiểm tra:

```bash
dotnet --version
```

Nếu kết quả bắt đầu bằng `8.` (ví dụ `8.0.400`) là đạt yêu cầu. Máy đang có SDK mới hơn như `9.0` vẫn biên dịch tốt mọi ví dụ C# 12 trong loạt bài này.

## 2. Cài VS Code và C# Dev Kit

1. Tải và cài VS Code tại `code.visualstudio.com`.
2. Mở panel Extensions (`Ctrl+Shift+X` trên Windows/Linux, `Cmd+Shift+X` trên macOS).
3. Tìm và cài **C# Dev Kit** của Microsoft. Extension này tự kéo theo bộ **C#** (Roslyn Language Server) để hỗ trợ autocomplete, báo lỗi biên dịch ngay khi gõ và debug.

## 3. Tạo và chạy project console

Mở terminal, di chuyển tới thư mục làm việc rồi khởi tạo project mới:

```bash
dotnet new console -o SlimeHunter
cd SlimeHunter
code .
```

Cấu trúc thư mục vừa tạo có hai file chính:

| File | Vai trò |
| --- | --- |
| `SlimeHunter.csproj` | Cấu hình target framework (`net8.0`), implicit usings và nullable context |
| `Program.cs` | Điểm vào chương trình, nơi viết code |

Mở `Program.cs`, thay nội dung mặc định bằng đoạn kiểm tra ngắn:

```csharp
string heroName = "Aki";
int level = 1;
Console.WriteLine($"{heroName} bắt đầu ở level {level}");
```

Lưu file, mở terminal tích hợp trong VS Code (`` Ctrl+` ``) và chạy:

```bash
dotnet run
```

Kết quả in ra:

```text
Aki bắt đầu ở level 1
```

Lần `dotnet run` đầu tiên sẽ mất vài giây để restore và build; các lần sửa sau nhanh hơn đáng kể.

> **Lỗi hay gặp:** gõ `dotnet` bị báo `'dotnet' is not recognized` (Windows) hoặc `command not found: dotnet` (macOS/Linux). Kiểm tra theo 3 thứ tự:
>
> 1. Đóng toàn bộ cửa sổ terminal và VS Code rồi mở lại để nạp biến môi trường mới.
> 2. Chạy `dotnet --list-sdks`: nếu trống, bạn đã cài nhầm bản Runtime thay vì SDK.
> 3. Trên Windows, kiểm tra `C:\Program Files\dotnet\` đã có trong biến môi trường `PATH` hay chưa (thường khởi động lại máy sẽ tự cập nhật).

## Lưu ý khi chạy `dotnet run`

Nếu nhận thông báo `Couldn't find a project to run`, terminal đang đứng ở thư mục cha thay vì thư mục chứa file `.csproj`. Dùng `cd SlimeHunter` (hoặc truyền đường dẫn qua `dotnet run --project SlimeHunter`) rồi chạy lại.

Sau khi môi trường chạy ổn định, tiếp tục với [Cú pháp C# cơ bản](/docs/csharp/cu-phap).
