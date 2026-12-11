---
title: "Fibonacci: đệ quy, ghi nhớ (memo) và vòng lặp"
description: "Học quy hoạch động từ bài toán Fibonacci kinh điển: phân tích cây đệ quy O(2^n), tối ưu bằng memoization (top-down) và vòng lặp O(1) bộ nhớ (bottom-up) với C# và Python."
section: "Quy hoạch động"
order: 12
difficulty: "Dễ"
tags: ["quy hoạch động", "fibonacci", "đệ quy", "memoization", "phỏng vấn"]
---

Nếu bạn từng đi phỏng vấn lập trình, chắc hẳn sẽ hơi bất ngờ khi thấy người phỏng vấn hỏi bài Fibonacci. Đề bài nghe rất quen từ thời sinh viên: dãy bắt đầu bằng `0` và `1`, mỗi số phía sau bằng tổng hai số liền trước, hãy viết hàm trả về số thứ `n`.

```text
Đầu vào: n = 10
Đầu ra:  55   (dãy: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55)
```

Thực ra, người hỏi không kiểm tra xem bạn có biết công thức hay không. Họ dùng bài này như một tấm phim chụp X-quang để xem bạn có nhận ra điểm nghẽn "tính đi tính lại cùng một bài toán con" hay không. Trong game cũng hay gặp bài toán tương tự: chẳng hạn bảng điểm kinh nghiệm (XP) lên cấp tăng theo Fibonacci, level `n` cần `F(n)` lần lượng XP gốc, nên hệ thống cần tính nhanh `F(n)` mà không làm khựng khung hình.

## Bắt đầu từ đệ quy thuần và cái bẫy O(2^n)

Cách tự nhiên nhất là dịch thẳng định nghĩa toán học `F(n) = F(n - 1) + F(n - 2)` sang code. Nhìn rất gọn và dễ đọc:

```csharp tab
long Fib(int n)
{
    if (n <= 1) return n;
    return Fib(n - 1) + Fib(n - 2);
}

Console.WriteLine(Fib(10)); // 55
```

```python tab
def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(10))  # 55
```

Chạy với `n = 10` thì ra kết quả trong chớp mắt. Nhưng thử đẩy lên `n = 45`, máy bạn bắt đầu quay quạt vù vù. Để thấy rõ lý do, mình vẽ thử cây lời gọi của `Fib(5)` lên bảng trắng:

```text
                Fib(5)
               /      \
          Fib(4)      Fib(3)
          /    \      /    \
      Fib(3)  Fib(2) Fib(2) Fib(1)
      /    \
  Fib(2)  Fib(1)
```

Nhìn vào cây là thấy ngay chuyện gì đang xảy ra: `Fib(3)` bị tính lại 2 lần, `Fib(2)` bị tính tới 3 lần. Cứ tăng `n` thêm 1 đơn vị, số lời gọi hàm gần như nhân đôi. Đến `n = 40`, hàm phải chạy hơn 300 triệu lượt gọi.

Về độ phức tạp, cách này tốn thời gian **O(2^n)** và bộ nhớ **O(n)** cho ngăn xếp (call stack) của đệ quy.

## Nâng cấp 1: Đệ quy có ghi nhớ (Memoization)

Ý tưởng ở đây cực kỳ đời thường: cái gì đã tính rồi thì ghi vào sổ tay, lần sau gặp lại chỉ việc mở sổ ra đọc chứ đừng tính lại từ đầu. Kỹ thuật này gọi là **memoization** (ghi nhớ), hay còn gọi là hướng tiếp cận từ trên xuống (top-down).

```csharp tab
long Fib(int n, Dictionary<int, long> memo)
{
    if (n <= 1) return n;
    if (memo.TryGetValue(n, out long cached)) return cached;

    long result = Fib(n - 1, memo) + Fib(n - 2, memo);
    memo[n] = result;
    return result;
}

Console.WriteLine(Fib(50, new Dictionary<int, long>())); // 12586269025
```

```python tab
def fib(n, memo):
    if n <= 1:
        return n
    if n in memo:
        return memo[n]

    memo[n] = fib(n - 1, memo) + fib(n - 2, memo)
    return memo[n]

print(fib(50, {}))  # 12586269025
```

Nhờ có bảng `memo`, mỗi giá trị từ `2` đến `n` chỉ bị tính đúng một lần duy nhất. Thời gian tụt thẳng từ **O(2^n)** xuống **O(n)**, bộ nhớ vẫn là **O(n)** cho cả bảng lưu kết quả lẫn ngăn xếp đệ quy. Trong Python, nếu muốn viết ngắn gọn khi làm thực tế, bạn có thể gắn decorator `@functools.cache` ngay trên đầu hàm `fib(n)` thay cho việc tự truyền `memo`.

> **Điểm cần cẩn thận:** Memo giải quyết được chuyện tính trùng lặp, nhưng không giải quyết được độ sâu của đệ quy. Nếu bạn gọi bản memo với `n = 5000` trong Python, chương trình vẫn báo `RecursionError: maximum recursion depth exceeded` vì Python giới hạn mặc định khoảng 1000 tầng đệ quy.

## Nâng cấp 2: Vòng lặp từ dưới lên (Bottom-Up)

Muốn vừa nhanh, vừa không sợ tràn ngăn xếp, lại tiết kiệm bộ nhớ hết mức, ta đảo góc nhìn: thay vì đi từ `n` xuống `0`, mình tính dần từ `0` lên `n`.

Quan sát kỹ một chút, để tính số tiếp theo bạn chỉ cần giữ đúng hai số ngay trước nó. Vậy không cần cả mảng dài `n` phần tử, chỉ cần hai biến `a` và `b` cuốn chiếu lên là xong.

```csharp tab
long Fib(int n)
{
    long a = 0, b = 1;
    for (int i = 0; i < n; i++)
        (a, b) = (b, a + b);
    return a;
}

Console.WriteLine(Fib(10)); // 55
```

```python tab
def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a

print(fib(10))  # 55
```

Mình chạy tay thử với `n = 6` để kiểm tra từng nhịp cập nhật:

| Sau vòng thứ | a | b |
|---|---|---|
| 0 (khởi tạo) | 0 | 1 |
| 1 | 1 | 1 |
| 2 | 1 | 2 |
| 3 | 2 | 3 |
| 4 | 3 | 5 |
| 5 | 5 | 8 |
| 6 | 8 | 13 |

Kết quả trả về `a = 8`. Độ phức tạp bây giờ cực đẹp: thời gian **O(n)** và bộ nhớ chỉ còn **O(1)**. Tư duy giải từ bài toán con nhỏ nhất rồi ghép dần lên bài toán lớn này chính là linh hồn của quy hoạch động (Dynamic Programming).

> **Cạm bẫy kiểu dữ liệu trong C#:** Đừng dùng `int` cho bài này nếu `n` có thể lớn. Chỉ tới `F(47) = 2971215073` là đã vượt ngưỡng `int.MaxValue`, giá trị bị tràn sang số âm mà chương trình chẳng hề báo lỗi. Dùng `long` giúp bạn chạy an toàn tới `F(92)`. Python không gặp chuyện này vì kiểu `int` tự mở rộng kích thước theo độ lớn của số.

## Góc phỏng vấn: Nói gì để ghi điểm?

- Đừng nhảy thẳng vào vòng lặp 4 dòng rồi im lặng. Cứ bắt đầu bằng bản đệ quy, tự vẽ nhanh cây lời gọi của `Fib(5)` để chỉ ra nhánh bị tính lặp, rồi mới đề xuất memo và cuối cùng tối ưu sang vòng lặp. Cách dẫn dắt mạch lạc như vậy luôn tạo ấn tượng rất tốt.
- Chủ động phân biệt hai thuật ngữ **top-down** (đệ quy + memo) và **bottom-up** (vòng lặp), đồng thời hỏi lại giới hạn của `n` để chọn kiểu số (`long`, `BigInteger` hay lấy dư theo modulo).

## Thử tay với biến thể: Tribonacci

Dãy Tribonacci có ba giá trị khởi đầu: `T(0) = 0`, `T(1) = 1`, `T(2) = 1`. Từ đó về sau, mỗi số bằng tổng **ba** số liền trước. Bạn hãy viết hàm tính `T(n)` bằng vòng lặp O(1) bộ nhớ (ví dụ `T(4) = 4` vì dãy là `0, 1, 1, 2, 4`).

<details>
<summary>Xem đáp án gợi ý</summary>

```csharp tab
long Trib(int n)
{
    long a = 0, b = 1, c = 1;
    for (int i = 0; i < n; i++)
        (a, b, c) = (b, c, a + b + c);
    return a;
}

Console.WriteLine(Trib(4)); // 4
```

```python tab
def trib(n):
    a, b, c = 0, 1, 1
    for _ in range(n):
        a, b, c = b, c, a + b + c
    return a

print(trib(4))  # 4
```

</details>
