---
title: "Climbing Stairs: đếm số cách leo cầu thang bằng Quy hoạch động"
description: "Giải bài toán Climbing Stairs kinh điển: cách tư duy ngược từ bước cuối để tìm công thức truy hồi, dựng bảng dp và xử lý biến thể bậc thang bị gãy bằng C# và Python."
section: "Quy hoạch động"
order: 13
difficulty: "Dễ"
tags: ["quy hoạch động", "climbing stairs", "bảng dp", "phỏng vấn"]
---

Hãy tưởng tượng một màn chơi platformer có tháp cầu thang gồm `n` bậc đá. Nhân vật của bạn mỗi lần chỉ có thể nhảy lên `1` bậc hoặc `2` bậc. Game muốn thêm một thành tựu ẩn cho người chơi thử qua tất cả các chuỗi nhảy khác nhau để lên tới đỉnh. Câu hỏi đặt ra: có tổng cộng bao nhiêu cách leo?

```text
Đầu vào: n = 3
Đầu ra:  3   (ba cách: 1+1+1, 1+2, 2+1)

Đầu vào: n = 5
Đầu ra:  8
```

## Đừng liệt kê xuôi, hãy nhìn ngược từ đỉnh

Phản xạ rất tự nhiên khi mới gặp bài này là ngồi nháp từng cách bước từ bậc 0 lên. Với `n = 3` hay `n = 4` thì còn đếm tay được, nhưng lên `n = 20` là rối tung và chắc chắn đếm thiếu.

Mẹo tư duy quy hoạch động ở đây rất đơn giản: **đứng trên đỉnh bậc `n` và hỏi xem ngay trước khi đặt chân tới đây, mình vừa đứng ở đâu?**

Vì mỗi bước chỉ nhảy được 1 hoặc 2 bậc, nên chỉ có đúng hai khả năng:
1. Bước cuối là cú nhảy 1 bậc, nghĩa là trước đó bạn đứng ở bậc `n - 1`.
2. Bước cuối là cú nhảy 2 bậc, nghĩa là trước đó bạn đứng ở bậc `n - 2`.

Hai nhóm cách đi này hoàn toàn tách biệt nhau vì bước cuối khác nhau. Do đó, tổng số cách lên bậc `n` đúng bằng tổng số cách lên bậc `n - 1` cộng với số cách lên bậc `n - 2`:

`ways(n) = ways(n - 1) + ways(n - 2)`

Thêm hai mốc xuất phát: `ways(0) = 1` (đứng yên ở chân cầu thang, không bước gì cũng tính là 1 cách hợp lệ) và `ways(1) = 1`. Nhìn quen không? Đây chính là dãy Fibonacci bị dịch đi đúng một vị trí.

## Từ đệ quy thuần sang bảng DP

Nếu dịch thẳng công thức trên sang đệ quy thuần, bạn sẽ có đoạn code ngắn gọn thế này:

```csharp tab
long Ways(int n)
{
    if (n <= 1) return 1;
    return Ways(n - 1) + Ways(n - 2);
}

Console.WriteLine(Ways(5)); // 8
```

```python tab
def ways(n):
    if n <= 1:
        return 1
    return ways(n - 1) + ways(n - 2)

print(ways(5))  # 8
```

Cũng giống hệt bài Fibonacci, bản đệ quy này bị tính lặp liên tục, chạy chậm theo cấp số mũ **O(2^n)** và tốn **O(n)** bộ nhớ ngăn xếp.

Để khử tính lặp một cách trực quan, ta tạo một mảng `dp` kích thước `n + 1`, trong đó `dp[i]` mang ý nghĩa rất rõ ràng: **số cách khác nhau để đi tới bậc thứ `i`**. Ta điền dần từ bậc `0` lên bậc `n`:

```csharp tab
long Ways(int n)
{
    var dp = new long[n + 1];
    dp[0] = 1;
    for (int i = 1; i <= n; i++)
    {
        dp[i] = dp[i - 1];
        if (i >= 2) dp[i] += dp[i - 2];
    }
    return dp[n];
}

Console.WriteLine(Ways(3)); // 3
Console.WriteLine(Ways(5)); // 8
```

```python tab
def ways(n):
    dp = [0] * (n + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        dp[i] = dp[i - 1]
        if i >= 2:
            dp[i] += dp[i - 2]
    return dp[n]

print(ways(3))  # 3
print(ways(5))  # 8
```

Kiểm tra từng ô trong bảng với `n = 5`:

| Bậc i | dp[i - 1] | dp[i - 2] | dp[i] |
|---|---|---|---|
| 0 | | | 1 |
| 1 | 1 | không có | 1 |
| 2 | 1 | 1 | 2 |
| 3 | 2 | 1 | 3 |
| 4 | 3 | 2 | 5 |
| 5 | 5 | 3 | 8 |

Độ phức tạp của cách bảng `dp` là **O(n)** thời gian và **O(n)** bộ nhớ. Tất nhiên, nếu muốn ép bộ nhớ xuống **O(1)**, bạn hoàn toàn có thể bỏ mảng `dp` đi và giữ hai biến trượt giống hệt bài Fibonacci, vì mỗi bậc `i` chỉ nhìn lại hai bậc ngay trước nó. Tuy vậy, việc viết bản bảng `dp` rõ ràng giúp bạn rất dễ mở rộng khi đề bài thêm ràng buộc mới.

## Hai lỗi nhỏ rất hay vấp

> **Khởi tạo thiếu một ô:** Khai báo `new long[n]` (hoặc `[0] * n`) thay vì `n + 1`. Do mình đánh số từ bậc `0` đến bậc `n` (tổng cộng `n + 1` vị trí), thiếu một ô sẽ lập tức văng `IndexOutOfRangeException` bên C# hoặc `IndexError` bên Python ngay khi chạm `dp[n]`.

> **Đặt nhầm `dp[0] = 0`:** Nhiều bạn nghĩ "chưa bước gì thì phải là 0 cách chứ". Nếu đặt `dp[0] = 0`, kéo theo `dp[2] = dp[1] + dp[0]` bị thiếu mất cú nhảy 2 bậc thẳng từ mặt đất, làm lệch toàn bộ bảng. `dp[0] = 1` là quy ước nền để công thức cộng hoạt động trơn tru.

## Cách bài này thường bị biến tấu khi phỏng vấn

Khi ngồi phỏng vấn, hiếm khi người hỏi dừng lại ở Climbing Stairs gốc. Họ sẽ lắng nghe xem bạn có diễn đạt mạch lạc ý tưởng "chọn bước cuối cùng" hay không, rồi tung thêm biến thể:
- Cho phép bước 1, 2 hoặc 3 bậc mỗi lần (chỉ cần cộng thêm `dp[i - 3]` khi `i >= 3`).
- Mỗi bậc thang có một chi phí mất máu, tìm đường leo tốn ít máu nhất (Min Cost Climbing Stairs).
- Một vài bậc thang bị gãy, không được giẫm lên.

Hãy thử ngay biến thể thứ ba dưới đây.

## Bài tập: Cầu thang có bậc bị gãy

Cho tổng số bậc `n` và mảng `broken` chứa chỉ số các bậc đã gãy (nhân vật không được đặt chân lên). Đếm số cách leo lên tới đỉnh `n`. Ví dụ với `n = 5` và `broken = [2]`, kết quả là `2` cách: `0 -> 1 -> 3 -> 4 -> 5` và `0 -> 1 -> 3 -> 5`.

<details>
<summary>Xem đáp án gợi ý</summary>

Với bảng `dp`, bậc nào bị gãy thì số cách đứng tại bậc đó bằng `0` (bỏ qua không tính). Khung vòng lặp gần như giữ nguyên.

```csharp tab
long WaysWithBroken(int n, int[] broken)
{
    var isBroken = new HashSet<int>(broken);
    var dp = new long[n + 1];
    dp[0] = 1;
    for (int i = 1; i <= n; i++)
    {
        if (isBroken.Contains(i)) continue;
        dp[i] = dp[i - 1];
        if (i >= 2) dp[i] += dp[i - 2];
    }
    return dp[n];
}

Console.WriteLine(WaysWithBroken(5, new[] { 2 })); // 2
```

```python tab
def ways_with_broken(n, broken):
    is_broken = set(broken)
    dp = [0] * (n + 1)
    dp[0] = 1
    for i in range(1, n + 1):
        if i in is_broken:
            continue
        dp[i] = dp[i - 1]
        if i >= 2:
            dp[i] += dp[i - 2]
    return dp[n]

print(ways_with_broken(5, [2]))  # 2
```

</details>
