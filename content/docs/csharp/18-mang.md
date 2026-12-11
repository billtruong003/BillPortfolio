---
title: "Mảng (array) trong C#"
description: "Mảng một chiều T[] trong C#: khai báo, truy cập index từ 0 và chỉ số từ cuối ^1, thuộc tính Length, IndexOutOfRangeException và dùng mảng làm buffer trong Unity."
section: "Collection"
order: 18
tags: ["mảng", "array", "index", "Length"]
---

Qua phần Collection rồi đây anh em, lại là Bill đây. Từ bài này trở đi, tụi mình sẽ làm quen với cách gom nhiều dữ liệu cùng loại lại để quản lý cho gọn, thay vì ngồi khai báo rời rạc kiểu `enemy1Hp`, `enemy2Hp`, `enemy3Hp`.

Mảng (`T[]`) là kiểu collection cơ bản nhất: nó lưu một dãy phần tử cùng kiểu nằm liên tiếp trong bộ nhớ với **kích thước cố định** ngay từ lúc tạo. Nếu số lượng phần tử cần thêm bớt liên tục lúc chơi game, anh em chuyển sang dùng [List](/docs/csharp/list) nhé.

## Khai báo và khởi tạo

C# hỗ trợ cả kiểu khởi tạo truyền thống lẫn collection expression (`[...]`, từ C# 12) nhìn khá gọn:

```csharp
int[] enemyHp = { 30, 50, 80 };
string[] heroNames = ["Aki", "Ren", "Mio"]; // C# 12

// Tạo mảng rỗng với kích thước cố định; các ô nhận giá trị mặc định (0, false, null)
int[] scores = new int[5];
Console.WriteLine(scores[0]); // 0
Console.WriteLine(heroNames[1]); // Ren
```

Một khi đã tạo bằng `new int[5]`, mảng luôn có đúng 5 ô. Muốn đổi kích thước thì bắt buộc phải cấp phát mảng mới rồi chép dữ liệu sang, không tự phình ra được đâu nha.

## Truy cập bằng index (bắt đầu từ 0)

Phần tử đầu tiên nằm ở index `0`, phần tử cuối nằm ở `Length - 1`. Từ C# 8 trở đi, có thêm toán tử `^` để đếm ngược từ cuối mảng (`^1` là phần tử cuối cùng), đọc tiện hơn hẳn:

```csharp
int[] enemyHp = { 30, 50, 80 };

Console.WriteLine(enemyHp[0]);                  // 30
Console.WriteLine(enemyHp[enemyHp.Length - 1]); // 80
Console.WriteLine(enemyHp[^1]);                 // 80

enemyHp[1] = 20;
Console.WriteLine(enemyHp[1]);                  // 20
```

## Duyệt mảng với `Length`

`Length` trả về tổng số phần tử trong mảng. Khi đi chung với [vòng lặp for](/docs/csharp/vong-lap-for), anh em nhớ luôn dùng `<` chứ đừng dùng `<=`:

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

Lưu ý chỗ này: đọc hay ghi vào index âm (`enemyHp[-1]`) hoặc index `>= Length` (`enemyHp[3]` trên mảng chỉ có 3 phần tử) thì code vẫn biên dịch qua bình thường, nhưng chạy lên là văng ngay `IndexOutOfRangeException`.

## Khi nào mình ưu tiên mảng trong Unity

Dù `List<T>` linh hoạt hơn nhiều, trong code Unity thực tế mảng vẫn xuất hiện dày đặc, nhất là những chỗ cần giữ hiệu năng sạch sẽ:

- **Dữ liệu cố định:** danh sách điểm tuần tra (waypoints), bảng XP từng cấp, hay 4 ô kỹ năng trên thanh hotbar. Mảng hiện thẳng trên Unity Inspector và không tốn thêm lớp bọc quản lý capacity như `List`.
- **Buffer tái sử dụng để tránh GC mỗi frame:** các API như `Physics.OverlapSphereNonAlloc` hay `Physics.RaycastNonAlloc` nhận vào một mảng cấp sẵn một lần (ví dụ `new Collider[16]`) rồi ghi đè kết quả lên đó từng frame, trả về thêm biến `hitCount` để biết trúng bao nhiêu mục tiêu:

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

Nếu chỉ cần đọc lần lượt từng phần tử mà không quan tâm tới index `i`, anh em qua bài [foreach](/docs/csharp/foreach) để viết cho gọn hơn nhé.
