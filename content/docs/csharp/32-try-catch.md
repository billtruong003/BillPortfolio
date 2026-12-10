---
title: "Try catch trong C#: xử lý exception"
description: "Xử lý ngoại lệ bằng try, catch, finally trong C#: phân biệt lỗi logic với lỗi I/O, thứ tự bắt exception, giữ stack trace bằng throw; và ghi log đúng cách trong Unity."
section: "Xử lý lỗi"
order: 32
tags: ["try", "catch", "finally", "exception", "xử lý lỗi"]
---

Exception là lỗi phát sinh lúc chạy chương trình (runtime) khi một thao tác không thể hoàn tất bình thường, như đọc file save bị hỏng, parse JSON lỗi hoặc mất kết nối mạng. Nếu không được bắt, exception sẽ làm dừng hàm hiện tại và đẩy ngược lên call stack (trong ứng dụng console sẽ thoát chương trình, còn trong Unity sẽ ngắt khung hình của script đó và in lỗi đỏ ở Console).

## Khi nào nên dùng `try`/`catch` và khi nào không

Sai lầm hay gặp là bọc `try`/`catch` quanh mọi lỗi lập trình có thể phòng tránh trước:

- **Không dùng `try`/`catch`** để né `FormatException`, `KeyNotFoundException`, `IndexOutOfRangeException` hay `NullReferenceException`. Hãy kiểm tra điều kiện trước: dùng `int.TryParse` (xem [nhập dữ liệu](/docs/csharp/nhap-du-lieu)), `TryGetValue` cho [Dictionary](/docs/csharp/dictionary), kiểm tra độ dài [mảng](/docs/csharp/mang) và kiểm tra [null](/docs/csharp/null). Ném và bắt exception tốn hiệu năng và làm code khó đoán.
- **Nên dùng `try`/`catch`** ở ranh giới với thế giới bên ngoài, nơi bạn không kiểm soát được dữ liệu trước khi gọi: đọc/ghi file save (`File.ReadAllText`), parse JSON từ người dùng, gọi HTTP API hoặc tải asset từ ổ đĩa.

## Bắt exception cụ thể và dọn dẹp bằng `finally`

Một khối `try` có thể đi kèm nhiều nhánh `catch` từ cụ thể đến tổng quát. Nếu đặt `catch (Exception)` lên trên một nhánh cụ thể như `catch (IOException)`, C# sẽ báo lỗi biên dịch CS0160 vì nhánh cụ thể không bao giờ chạy tới.

Khối `finally` luôn chạy dù `try` thành công, gặp lỗi hay có lệnh `return` bên trong. Đây là nơi đặt code dọn trạng thái bắt buộc như tắt màn hình loading, mở khóa input hoặc đóng tài nguyên.

```csharp
LoadSaveFile("slot1.json");
// Bật màn hình loading
// Không đọc được file save: File slot1.json không tồn tại
// Tắt màn hình loading

void LoadSaveFile(string path)
{
    Console.WriteLine("Bật màn hình loading");

    try
    {
        if (!File.Exists(path))
        {
            throw new FileNotFoundException($"File {path} không tồn tại");
        }

        string json = File.ReadAllText(path);
        Console.WriteLine($"Đã tải {json.Length} ký tự");
    }
    catch (FileNotFoundException ex)
    {
        Console.WriteLine($"Không đọc được file save: {ex.Message}");
    }
    catch (IOException ex)
    {
        Console.WriteLine($"Lỗi đọc ổ đĩa: {ex.Message}");
    }
    finally
    {
        Console.WriteLine("Tắt màn hình loading");
    }
}
```

## Đừng nuốt lỗi và giữ nguyên stack trace

Bọc code trong `catch { }` rỗng là thói quen cực kỳ nguy hiểm: game không crash trước mắt, nhưng file save không được ghi, người chơi mất toàn bộ tiến độ mà bạn không có một dòng log nào để điều tra.

Nếu một hàm bắt lỗi nhưng không tự phục hồi được, hãy ghi log rồi ném tiếp bằng `throw;` (không viết `throw ex;`). `throw;` giữ nguyên stack trace tại đúng dòng gốc gây lỗi, còn `throw ex;` sẽ reset stack trace về dòng `throw` khiến việc debug khó hơn nhiều.

```csharp
try
{
    SaveGame();
}
catch (IOException ex)
{
    Console.WriteLine($"Lưu game thất bại: {ex.Message}");
    throw;
}

void SaveGame()
{
    throw new IOException("Ổ đĩa đầy");
}
```

### Trong Unity

Trong Unity, dùng `Debug.LogException(ex)` (hoặc `Debug.LogException(ex, this)` để click vào log nhảy tới đúng GameObject) thay vì `Debug.Log(ex.Message)`. `Debug.LogException` in đầy đủ loại exception, thông điệp và stack trace có thể bấm mở thẳng tới dòng code trong IDE. Ngoài ra, tránh đặt `try`/`catch` trong `Update()` cho các thao tác lỗi lặp lại mỗi frame; mỗi lần exception phát sinh sẽ tạo rác bộ nhớ (GC allocation) và kéo tụt FPS.
