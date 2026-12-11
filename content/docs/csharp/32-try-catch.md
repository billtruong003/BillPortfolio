---
title: "Try catch trong C#: xử lý exception"
description: "Xử lý ngoại lệ bằng try, catch, finally trong C#: phân biệt lỗi logic với lỗi I/O, thứ tự bắt exception, giữ stack trace bằng throw; và ghi log đúng cách trong Unity."
section: "Xử lý lỗi"
order: 32
tags: ["try", "catch", "finally", "exception", "xử lý lỗi"]
---

Code biên dịch qua rồi chưa chắc lúc chạy đã êm xuôi đâu anh em. File save bị người chơi sửa hỏng, JSON sai định dạng, hay rớt mạng giữa chừng đều có thể phát sinh lỗi lúc chạy (runtime), trong C# gọi là **exception**. Nếu không được bắt lại, exception sẽ ngắt hàm hiện tại và đẩy ngược lên call stack (ở app console thì thoát chương trình luôn, còn trong Unity sẽ ngắt khung hình của script đó và báo lỗi đỏ ở Console).

## Khi nào nên dùng `try`/`catch` và khi nào không

Một sai lầm mình thấy khá nhiều bạn gặp phải là lấy `try`/`catch` bọc quanh cả những lỗi lập trình hoàn toàn kiểm tra trước được:

- **Không dùng `try`/`catch`** để né `FormatException`, `KeyNotFoundException`, `IndexOutOfRangeException` hay `NullReferenceException`. Thay vào đó hãy chặn ngay từ đầu: dùng `int.TryParse` (xem [nhập dữ liệu](/docs/csharp/nhap-du-lieu)), `TryGetValue` cho [Dictionary](/docs/csharp/dictionary), kiểm tra độ dài [mảng](/docs/csharp/mang) và kiểm tra [null](/docs/csharp/null). Ném và bắt exception tốn hiệu năng và làm luồng code khó theo dõi hơn nhiều.
- **Nên dùng `try`/`catch`** ở ranh giới với thế giới bên ngoài, nơi bạn không kiểm soát chắc chắn được dữ liệu trước khi gọi: đọc/ghi file save (`File.ReadAllText`), parse JSON từ người dùng, gọi HTTP API hoặc tải asset từ ổ đĩa.

## Bắt exception cụ thể và dọn dẹp bằng `finally`

Một khối `try` có thể đi kèm nhiều nhánh `catch` xếp từ cụ thể đến tổng quát. Nếu đặt `catch (Exception)` lên trên một nhánh cụ thể hơn như `catch (IOException)`, C# sẽ báo lỗi biên dịch CS0160 ngay vì nhánh phía dưới không bao giờ chạy tới được.

Khối `finally` luôn luôn chạy dù `try` thành công, văng lỗi hay có lệnh `return` giữa chừng. Đây là chỗ chuẩn nhất để đặt code dọn trạng thái bắt buộc như tắt màn hình loading, mở lại input hoặc đóng tài nguyên:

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

Viết một khối `catch { }` trống trơn để "cho đỡ đỏ console" là thói quen cực kỳ nguy hiểm nha anh em: trước mắt game không crash thật, nhưng file save không lưu được, người chơi mất sạch tiến độ mà tụi mình chẳng có lấy một dòng log nào để điều tra.

Nếu một hàm bắt lỗi nhưng tự nó không xử lý triệt để được, hãy ghi log rồi ném tiếp bằng `throw;` (đừng viết `throw ex;`). `throw;` giữ nguyên stack trace tại đúng dòng gốc gây lỗi, còn `throw ex;` sẽ reset stack trace về ngay dòng `throw` khiến lúc debug mất dấu luôn:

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

Khi làm việc trong Unity, anh em hãy dùng `Debug.LogException(ex)` (hoặc `Debug.LogException(ex, this)` để bấm vào dòng log là highlight thẳng tới GameObject bị lỗi) thay vì `Debug.Log(ex.Message)`. `Debug.LogException` hiện đầy đủ loại exception, thông điệp và stack trace bấm mở thẳng sang dòng code trong IDE. Ngoài ra, tránh đặt `try`/`catch` trong `Update()` cho những thao tác bị lỗi lặp lại mỗi frame; mỗi lần exception nổ ra sẽ tạo rác bộ nhớ (GC allocation) và kéo tụt FPS ngay.
