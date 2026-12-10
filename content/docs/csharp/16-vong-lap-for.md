---
title: "Vòng lặp for trong C#"
description: "Vòng lặp for trong C#: cú pháp 3 phần, đếm từ 0 tránh lỗi off-by-one, duyệt ngược để xoá phần tử List an toàn, bước nhảy tuỳ chỉnh và cộng dồn."
section: "Điều khiển luồng"
order: 16
tags: ["vòng lặp", "for", "off-by-one", "duyệt ngược"]
---

`for` gom cả ba phần điều khiển vòng lặp (khởi tạo, điều kiện, bước nhảy) lên một dòng duy nhất. Dùng `for` khi biết trước số lượt chạy, cần chỉ số `i`, hoặc cần duyệt ngược. Nếu chỉ biết điều kiện dừng mà không biết số lượt, xem [vòng lặp while](/docs/csharp/vong-lap-while).

## Cấu trúc 3 phần

```csharp
for (int i = 0; i < 5; i++)
{
    Console.WriteLine($"Bắn viên số {i}");
}
// Bắn viên số 0
// Bắn viên số 1
// Bắn viên số 2
// Bắn viên số 3
// Bắn viên số 4
```

Thứ tự thực thi của `for (khởi_tạo; điều_kiện; bước_nhảy)`:

1. `int i = 0` chạy đúng một lần trước khi vào vòng. Phạm vi của `i` nằm gọn trong vòng lặp; gọi `i` ở ngoài báo lỗi CS0103.
2. `i < 5` kiểm tra trước mỗi lượt. Nếu `false`, thoát vòng.
3. Thân vòng lặp chạy.
4. `i++` chạy sau thân vòng, rồi quay lại bước 2.

## Tránh lỗi lệch một (off-by-one)

Mảng và `List<T>` trong C# đánh index từ `0` tới `n - 1`. Lỗi lệch một xảy ra khi trộn hai kiểu đếm, khiến vòng lặp dư hoặc thiếu một lượt mà không hề báo lỗi biên dịch (hoặc văng `IndexOutOfRangeException` khi đọc mảng):

| Mục tiêu | Cách viết chuẩn | Số lượt chạy |
| --- | --- | --- |
| Duyệt `n` phần tử theo index (`0..n-1`) | `for (int i = 0; i < n; i++)` | `n` |
| Đếm số thứ tự hiển thị (`1..n`) | `for (int i = 1; i <= n; i++)` | `n` |
| Duyệt ngược mảng/List từ cuối về đầu | `for (int i = n - 1; i >= 0; i--)` | `n` |

Mẹo kiểm nhanh: nhẩm với `n = 1`. Với `for (int i = 0; i <= 1; i++)`, vòng chạy 2 lần (`0` và `1`), chứng tỏ điều kiện `<=` bị dư 1 lượt.

## Duyệt ngược và xoá phần tử trong `List<T>`

Đếm ngược thường dùng cho countdown hoặc khi cần xoá phần tử khỏi `List<T>` ngay trong lúc duyệt:

```csharp
List<int> enemyHp = new List<int> { 25, 0, 10, 0, 40 };

for (int i = enemyHp.Count - 1; i >= 0; i--)
{
    if (enemyHp[i] <= 0)
    {
        enemyHp.RemoveAt(i);
    }
}

Console.WriteLine($"Còn lại {enemyHp.Count} quái"); // Còn lại 3 quái
```

Tại sao phải chạy ngược? Khi xoá phần tử ở vị trí `i`, mọi phần tử phía sau bị dồn sang trái. Nếu chạy xuôi (`i++`), phần tử ngay sau vị trí vừa xoá bị bỏ qua; còn khi chạy ngược (`i--`), các index bên trái chưa duyệt giữ nguyên vị trí.

Cẩn thận khi viết vòng đếm ngược: quên đổi `i++` thành `i--` (ví dụ `for (int i = 3; i >= 1; i++)`) sẽ khiến `i` tăng mãi cho đến khi tràn số `int`.

## Bước nhảy tuỳ chỉnh và cộng dồn

Bước nhảy có thể là bất kỳ biểu thức cập nhật nào (`+=`, `-=`, `*=`), không nhất thiết chỉ `i++`:

```csharp
for (int level = 5; level <= 20; level += 5)
{
    Console.WriteLine($"Level {level}: mở khoá kỹ năng");
}
// Level 5: mở khoá kỹ năng
// Level 10: mở khoá kỹ năng
// Level 15: mở khoá kỹ năng
// Level 20: mở khoá kỹ năng
```

Khi tính tổng hoặc gom kết quả qua vòng lặp, luôn khai báo biến tích luỹ **bên ngoài** `for` để giá trị không bị reset sau mỗi lượt:

```csharp
int totalExp = 0;
for (int level = 1; level <= 4; level++)
{
    totalExp += level * 100;
}
Console.WriteLine(totalExp); // 1000
```

Cần thoát sớm giữa vòng hoặc bỏ qua một lượt cụ thể thì xem [break và continue](/docs/csharp/break-continue).
