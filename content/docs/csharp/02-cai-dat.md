---
title: "Cài đặt C# với .NET 8 và VS Code"
description: "Cài .NET 8 SDK, VS Code và C# Dev Kit, khởi tạo console app bằng dotnet CLI và xử lý lỗi PATH."
section: "Bắt đầu"
order: 2
tags: ["cài đặt", ".net 8", "vs code", "dotnet"]
---

Trước khi gõ những dòng code đầu tiên, anh em cần dựng sẵn môi trường chạy C# trên máy đã nhé. Trong các dự án Unity thực tế, Bill thường dùng JetBrains Rider hoặc Visual Studio; nhưng để học C# thuần và chạy thử mấy đoạn snippet nhanh thì **VS Code + .NET CLI** gọn nhẹ và mở lên nhanh hơn nhiều.

## 1. Cài .NET 8 SDK

Khi lên trang Microsoft tải bộ cài, các bạn chú ý phân biệt hai gói này kẻo tải nhầm nha:

- **SDK**: bao gồm trình biên dịch, lệnh `dotnet` để build/run và toàn bộ runtime. **Đây là bản anh em cần cài.**
- **Runtime**: chỉ dùng để chạy file thực thi đã build sẵn, không biên dịch được code.

Các bước cài đặt:

1. Truy cập `dotnet.microsoft.com/download`.
2. Chọn **.NET 8.0**, cột **SDK**, đúng kiến trúc máy (Windows x64, macOS Arm64 cho Apple Silicon, hoặc Linux).
3. Chạy bộ cài theo mặc định là xong.

Cài xong rồi, anh em mở một cửa sổ terminal **mới** (PowerShell trên Windows, Terminal trên macOS/Linux) rồi gõ lệnh kiểm tra:

```bash
dotnet --version
```

Nếu kết quả bắt đầu bằng `8.` (ví dụ `8.0.400`) là đạt yêu cầu. Máy bạn nào đang có sẵn SDK mới hơn như `9.0` thì cứ yên tâm dùng tiếp, vẫn biên dịch mượt mọi ví dụ C# 12 trong loạt bài này.

## 2. Cài VS Code và C# Dev Kit

1. Tải và cài VS Code tại `code.visualstudio.com`.
2. Mở panel Extensions (`Ctrl+Shift+X` trên Windows/Linux, `Cmd+Shift+X` trên macOS).
3. Tìm và cài **C# Dev Kit** của Microsoft. Extension này sẽ tự kéo theo bộ **C#** (Roslyn Language Server) để hỗ trợ autocomplete, báo lỗi biên dịch ngay lúc gõ và debug.

## 3. Tạo và chạy project console

Mở terminal, di chuyển tới thư mục làm việc quen thuộc của anh em rồi tạo nhanh một project mới:

```bash
dotnet new console -o SlimeHunter
cd SlimeHunter
code .
```

Thư mục vừa sinh ra có hai file chính anh em cần để ý:

| File | Vai trò |
| --- | --- |
| `SlimeHunter.csproj` | Cấu hình target framework (`net8.0`), implicit usings và nullable context |
| `Program.cs` | Điểm vào chương trình, nơi viết code |

Mở `Program.cs`, thay nội dung mặc định bằng đoạn test ngắn này:

```csharp
string heroName = "Aki";
int level = 1;
Console.WriteLine($"{heroName} bắt đầu ở level {level}");
```

Lưu file lại, mở terminal tích hợp trong VS Code (`` Ctrl+` ``) rồi chạy thử:

```bash
dotnet run
```

Kết quả in ra sẽ là:

```text
Aki bắt đầu ở level 1
```

Lần `dotnet run` đầu tiên sẽ mất vài giây để restore và build; các lần sửa sau chạy lại nhanh hơn nhiều.

> **Lỗi hay gặp:** gõ `dotnet` bị báo `'dotnet' is not recognized` (Windows) hoặc `command not found: dotnet` (macOS/Linux). Anh em kiểm tra lần lượt 3 bước này nhé:
>
> 1. Đóng toàn bộ cửa sổ terminal và VS Code rồi mở lại để máy nạp biến môi trường mới.
> 2. Chạy `dotnet --list-sdks`: nếu trống trơn thì khả năng cao là cài nhầm bản Runtime thay vì SDK.
> 3. Trên Windows, kiểm tra xem `C:\Program Files\dotnet\` đã có trong biến môi trường `PATH` hay chưa (thường khởi động lại máy là tự cập nhật).

## Lưu ý khi chạy `dotnet run`

Nếu gặp thông báo `Couldn't find a project to run`, nghĩa là terminal đang đứng ở thư mục cha chứ chưa đi vào thư mục chứa file `.csproj`. Anh em chỉ cần `cd SlimeHunter` (hoặc chỉ thẳng đường dẫn bằng `dotnet run --project SlimeHunter`) rồi chạy lại là được.

Môi trường chạy ngon lành rồi thì anh em mình sang tiếp bài [Cú pháp C# cơ bản](/docs/csharp/cu-phap) nha.
