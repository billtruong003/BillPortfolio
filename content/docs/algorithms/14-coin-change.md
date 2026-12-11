---
title: "Coin Change: đổi tiền bằng ít đồng xu nhất với Quy hoạch động"
description: "Bài toán Coin Change trong phỏng vấn: tại sao thuật toán tham lam (Greedy) bị sai, cách dựng bảng quy hoạch động O(amount x k) và tránh bẫy tràn số trong C# và Python."
section: "Quy hoạch động"
order: 14
difficulty: "Trung bình"
tags: ["quy hoạch động", "coin change", "bảng dp", "tham lam", "phỏng vấn"]
---

Giả sử bạn đang làm một hệ thống cửa hàng trong game RPG. Khi người chơi bán đồ, máy đổi tiền cần trả đúng `amount` vàng từ một danh sách mệnh giá xu có sẵn (mỗi mệnh giá có số lượng không giới hạn). Để túi đồ người chơi đỡ bị đầy, bạn muốn trả bằng **ít đồng xu nhất có thể**. Nếu không thể ghép ra đúng số tiền, hàm trả về `-1`.

```text
Đầu vào: coins = [1, 2, 5], amount = 11
Đầu ra:  3    (vì 11 = 5 + 5 + 1)

Đầu vào: coins = [2], amount = 3
Đầu ra:  -1   (chỉ có đồng 2 thì không ghép ra số lẻ được)
```

## Cái bẫy đầu tiên: Tham lam (Greedy) không phải lúc nào cũng đúng

Đời thường khi thối tiền, chúng ta hay chọn tờ tiền mệnh giá lớn nhất có thể rồi trừ dần. Với bộ xu `[1, 2, 5]` và `amount = 11`, cách tham lam lấy `5 + 5 + 1` vô tình khớp đáp án tối ưu.

Nhưng đừng để ví dụ đẹp đánh lừa! Thử đổi mệnh giá sang `coins = [1, 3, 4]` và `amount = 6`:
- **Cách tham lam:** vơ ngay đồng `4` trước, còn dư `2`, phải bù hai đồng `1`. Tổng cộng **3** đồng (`4 + 1 + 1`).
- **Đáp án tối ưu thật sự:** dùng hai đồng `3` (`3 + 3`), chỉ tốn đúng **2** đồng.

Chọn phương án nhìn có vẻ ngon nhất ở bước hiện tại có thể khóa chết một tổ hợp đẹp hơn ở phía sau. Đây là lý do bài Coin Change luôn xuất hiện trong các buổi phỏng vấn: người hỏi muốn xem bạn có chủ động đưa ra được phản ví dụ như `[1, 3, 4]` để bác bỏ cách tham lam hay không.

## Khi thử mọi lựa chọn bằng đệ quy thuần

Đã không tham lam được thì ta buộc phải thử từng đồng xu `c`: nếu dùng đồng `c` cho số tiền `a`, phần còn lại là `a - c` lại quay về đúng bài toán ban đầu nhưng quy mô nhỏ hơn.

```csharp tab
int MinCoins(int[] coins, int amount)
{
    if (amount == 0) return 0;
    int best = -1;
    foreach (int c in coins)
    {
        if (c > amount) continue;
        int rest = MinCoins(coins, amount - c);
        if (rest != -1 && (best == -1 || rest + 1 < best))
            best = rest + 1;
    }
    return best;
}

Console.WriteLine(MinCoins(new[] { 1, 3, 4 }, 6)); // 2
```

```python tab
def min_coins(coins, amount):
    if amount == 0:
        return 0
    best = -1
    for c in coins:
        if c > amount:
            continue
        rest = min_coins(coins, amount - c)
        if rest != -1 and (best == -1 or rest + 1 < best):
            best = rest + 1
    return best

print(min_coins([1, 3, 4], 6))  # 2
```

Thuật toán này đúng nhưng cực kỳ chậm. Với `k` mệnh giá, cây đệ quy phình to cỡ **O(k^amount)** vì cùng một số tiền nhỏ bị tính đi tính lại hàng nghìn lần. Chỉ cần `amount = 50` kèm đồng xu mệnh giá `1`, bạn có thể đi pha cốc cà phê quay lại mà chương trình vẫn chưa chạy xong.

## Lời giải chuẩn: Dựng bảng DP từ 0 lên `amount`

Thay vì đệ quy lộn ngược xuống dưới, ta dựng bảng một chiều `dp` kích thước `amount + 1`. Trước khi gõ code, hãy chốt thật chắc ý nghĩa từng ô:

> **`dp[a]` là số đồng xu ít nhất cần dùng để ghép thành đúng số tiền `a`.**

Cách khởi tạo và chuyển trạng thái sẽ tự lộ ra ngay:
- `dp[0] = 0` (cần 0 đồng xu để có số tiền 0).
- Mọi ô còn lại gán sẵn một mốc "vô cực" (chưa ghép được). Ta chỉ cần chọn `inf = amount + 1`, vì ngay cả khi toàn dùng đồng xu `1`, số xu nhiều nhất cũng chỉ tới `amount`.
- Với mỗi số tiền `a` chạy từ `1` tới `amount`, duyệt qua từng mệnh giá `c`. Nếu `c <= a`, thử lấy `c` làm đồng xu cuối cùng: tổng số xu sẽ là `dp[a - c] + 1`. Lấy giá trị nhỏ nhất.

```csharp tab
int CoinChange(int[] coins, int amount)
{
    int inf = amount + 1;
    var dp = new int[amount + 1];
    Array.Fill(dp, inf);
    dp[0] = 0;

    for (int a = 1; a <= amount; a++)
        foreach (int c in coins)
            if (c <= a && dp[a - c] + 1 < dp[a])
                dp[a] = dp[a - c] + 1;

    return dp[amount] == inf ? -1 : dp[amount];
}

Console.WriteLine(CoinChange(new[] { 1, 2, 5 }, 11)); // 3
Console.WriteLine(CoinChange(new[] { 2 }, 3));        // -1
```

```python tab
def coin_change(coins, amount):
    inf = amount + 1
    dp = [inf] * (amount + 1)
    dp[0] = 0

    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and dp[a - c] + 1 < dp[a]:
                dp[a] = dp[a - c] + 1

    return -1 if dp[amount] == inf else dp[amount]

print(coin_change([1, 2, 5], 11))  # 3
print(coin_change([2], 3))         # -1
```

Mình trải bảng `dp` sau khi chạy xong với `coins = [1, 2, 5]` và `amount = 11`:

| a | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| dp[a] | 0 | 1 | 1 | 2 | 2 | 1 | 2 | 2 | 3 | 3 | 2 | 3 |

Nhìn vào ô cuối `a = 11`:
- Nếu đồng cuối là `1`: cần `dp[10] + 1 = 3`.
- Nếu đồng cuối là `2`: cần `dp[9] + 1 = 4`.
- Nếu đồng cuối là `5`: cần `dp[6] + 1 = 3`.

Nhỏ nhất là `3`. Còn nếu một số tiền nào đó không thể ghép từ bất kỳ mệnh giá nào (như `coins = [2]`, `amount = 3`), ô `dp[amount]` vẫn giữ nguyên giá trị `inf` ban đầu, cuối hàm kiểm tra thấy bằng `inf` thì trả `-1`.

Độ phức tạp: thời gian **O(amount x k)** với `k` là số loại đồng xu, bộ nhớ **O(amount)** cho mảng `dp`.

> **Bẫy tràn số kinh điển ở C#:** Đừng đặt `inf = int.MaxValue`. Khi ô `dp[a - c]` đang mang giá trị `int.MaxValue`, phép tính `dp[a - c] + 1` sẽ tràn vòng về số âm cực nhỏ (`-2147483648`). Phép so sánh `<` lập tức tưởng đó là phương án tối ưu hơn và phá hỏng cả bảng `dp`. Dùng `amount + 1` vừa an toàn tuyệt đối vừa gọn gàng.

## Nhớ nhanh trước khi vào phòng phỏng vấn

1. Luôn nêu phản ví dụ `[1, 3, 4]` với `amount = 6` để chứng minh vì sao tham lam không dùng được.
2. Nói rõ định nghĩa trạng thái "`dp[a]` là số xu ít nhất để tạo ra số tiền `a`" trước khi đặt tay gõ code. Trạng thái rõ ràng thì công thức chuyển sẽ tự khớp.

## Bài tập mở rộng: Đếm số cách ghép tiền

Lần này không tìm số xu ít nhất nữa, mà đếm **tổng số cách** ghép ra đúng số tiền `amount`. Lưu ý không tính thứ tự, tức là `2 + 1` và `1 + 2` chỉ tính là một cách. Ví dụ `coins = [1, 2, 5]`, `amount = 5` phải trả về `4` (`5`, `2+2+1`, `2+1+1+1`, `1+1+1+1+1`).

<details>
<summary>Xem đáp án gợi ý</summary>

Điểm cốt lõi của bài này nằm ở **thứ tự hai vòng lặp**: vòng ngoài duyệt từng đồng xu `c`, vòng trong mới duyệt số tiền `a`. Làm như vậy đảm bảo ta xét hết mọi tổ hợp dùng đồng `1` trước, rồi mới thêm đồng `2`, rồi mới tới đồng `5`, nhờ đó không bao giờ đếm trùng hoán vị `1+2` và `2+1`. Nếu đảo ngược hai vòng lặp, kết quả với ví dụ trên sẽ vọt lên `9` thay vì `4`.

```csharp tab
long CountWays(int[] coins, int amount)
{
    var dp = new long[amount + 1];
    dp[0] = 1;
    foreach (int c in coins)
        for (int a = c; a <= amount; a++)
            dp[a] += dp[a - c];
    return dp[amount];
}

Console.WriteLine(CountWays(new[] { 1, 2, 5 }, 5)); // 4
```

```python tab
def count_ways(coins, amount):
    dp = [0] * (amount + 1)
    dp[0] = 1
    for c in coins:
        for a in range(c, amount + 1):
            dp[a] += dp[a - c]
    return dp[amount]

print(count_ways([1, 2, 5], 5))  # 4
```

</details>
