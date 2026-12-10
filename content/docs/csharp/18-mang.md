---
title: "Mảng (array) trong C#"
description: "Mảng một chiều T[] trong C#: khai báo, truy cập index từ 0 và chỉ số từ cuối ^1, thuộc tính Length, IndexOutOfRangeException và dùng mảng làm buffer trong Unity."
section: "Collection"
order: 18
tags: ["mảng", "array", "index", "Length"]
---

Mảng (`T[]`) lưu một dãy phần tử cùng kiểu nằm liên tiếp trong bộ nhớ với **kích thước cố định** ngay từ lúc khởi tạo. Nếu số lượng phần tử cần thêm bớt liên tục, hãy chuyển sang [List](/docs/csharp/list).

## Khai báo và khởi tạo

C# hỗ trợ cả cú pháp khởi tạo truyền thống lẫn collection expression (`[...]`, từ C# 12):

```csharp
int[] enemyHp = { 30, 50, 80 };
string[] heroNames = ["Aki", "Ren", "Mio"]; // C# 12

// Tạo mảng rỗng với kích thước cố định; các ô nhận giá trị mặc định (0, false, null)
int[] scores = new int[5];
Console.WriteLine(scores[0]); // 0
Console.WriteLine(heroNames[1]); // Ren
```

Một khi đã tạo với `new int[5]`, mảng luôn có đúng 5 ô. Muốn đổi kích thước buộc phải cấp phát mảng mới và sao chép dữ liệu sang.

## Truy cập bằng index (bắt đầu từ 0)

Phần tử đầu tiên nằm ở index `0`, phần tử cuối nằm ở `Length - 1`. Từ C# 8, toán tử `^` cho phép đếm ngược từ cuối mảng (`^1` là phần tử cuối cùng):

```csharp
int[] enemyHp = { 30, 50, 80 };

Console.WriteLine(enemyHp[0]);                  // 30
Console.WriteLine(enemyHp[enemyHp.Length - 1]); // 80
Console.WriteLine(enemyHp[^1]);                 // 80

enemyHp[1] = 20;
Console.WriteLine(enemyHp[1]);                  // 20
```

## Duyệt mảng với `Length`

`Length` trả về tổng số phần tử. Kết hợp với [vòng lặp for](/docs/csharp/vong-lap-for), luôn dùng `<` thay vì `<=`:

```csharp
int[] enemyHp = { 30, 50, 80 };

for (int i = 0; i < enemyHp.Length; i++)
{
    Console.WriteLine($"Quái {i}: {enemyHp[i]} máu");
}
// Quái 0: 30 máu
// Quái 1: 50 máu
// Quái 2: 80 máu
```

Đọc hoặc ghi vào index âm (`enemyHp[-1]`) hoặc index `>= Length` (`enemyHp[3]` trên mảng 3 phần tử) đều biên dịch qua bình thường nhưng làm chương trình ném `IndexOutOfRangeException` lúc chạy.

## Khi nào ưu tiên mảng trong Unity

Dù `List<T>` linh hoạt hơn, mảng vẫn xuất hiện rất nhiều trong code Unity hiệu năng cao:

- **Dữ liệu cố định:** danh sách điểm tuần tra (waypoints), bảng XP từng cấp, 4 ô kỹ năng trên thanh hotbar. Mảng hiển thị trực tiếp trong Unity Inspector và không tốn thêm lớp bọc quản lý capacity như `List`.
- **Buffer tái sử dụng để tránh GC mỗi frame:** các API như `Physics.OverlapSphereNonAlloc` hay `Physics.RaycastNonAlloc` nhận vào một mảng cấp phát sẵn một lần (ví dụ `new Collider[16]`) và ghi đè kết quả lên đó từng frame, kết hợp với biến `hitCount` trả về:

```csharp
// Minh hoạ mẫu tái sử dụng buffer cố định thay vì cấp phát mới mỗi lượt
int[] hitIds = new int[4];
int hitCount = 2;
hitIds[0] = 101;
hitIds[1] = 204;

// Chỉ duyệt tới hitCount, không duyệt tới hitIds.Length
for (int i = 0; i < hitCount; i++)
{
    Console.WriteLine($"Trúng mục tiêu ID: {hitIds[i]}");
}
// Trúng mục tiêu ID: 101
// Trúng mục tiêu ID: 204
```

Khi chỉ cần đọc lần lượt tất cả phần tử mà không cần index, dùng [foreach](/docs/csharp/foreach) để gọn code hơn.
