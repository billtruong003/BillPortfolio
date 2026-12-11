---
title: "Best Time to Buy and Sell Stock: tối ưu lợi nhuận trong một lượt duyệt"
description: "Giải Best Time to Buy and Sell Stock trong O(n) thời gian và O(1) bộ nhớ: lý do không thể lấy max trừ min, cách giữ giá đáy đã qua và ví dụ C#, Python."
section: "Mảng và bảng băm"
order: 7
difficulty: "Dễ"
tags: ["buy and sell stock", "mảng", "một lần duyệt", "greedy", "phỏng vấn"]
---

Trong các game nhập vai có sàn giao dịch, giá món đồ hiếm như Trứng Rồng lên xuống liên tục theo từng ngày. Giả sử anh em đang viết một bảng phân tích lịch sử giá trong tuần qua để báo cho người chơi biết: nếu chỉ được mua đúng một lần rồi bán ra đúng một lần (tất nhiên phải **mua trước rồi mới được bán**), khoản lời tối đa có thể kiếm được là bao nhiêu vàng? Nếu giá cắm đầu giảm suốt tuần không có cách nào có lãi thì trả về `0`.

```text
Đầu vào: prices = [7, 1, 5, 3, 6, 4]
Đầu ra:  5    (mua ngày 1 với giá 1, bán ngày 4 với giá 6)

Đầu vào: prices = [7, 6, 4, 3, 1]
Đầu ra:  0    (giá giảm liên tục, đứng ngoài không mua là lời nhất)
```

## Cái bẫy đầu tiên: tại sao không lấy `max - min`?

> **Lỗi hay gặp:** nhiều bạn mới đọc lướt qua đề liền lấy ngay số lớn nhất trong mảng trừ đi số nhỏ nhất trong mảng. Với `prices = [7, 1, 5, 3, 6, 4]`, công thức đó ra `7 - 1 = 6`. Sai ở chỗ giá `7` xuất hiện ở ngày 0, **trước** cả khi giá tụt xuống `1` ở ngày 1. Trừ khi nhân vật có cỗ máy thời gian để quay về quá khứ bán hàng, yếu tố **trình tự thời gian** mới là ràng buộc sống còn của bài toán này.

## Điểm xuất phát: thử mọi cặp ngày mua và ngày bán

Nếu bám chặt quy tắc `ngày bán > ngày mua`, cách vét cạn rất thẳng thắn: chọn ngày mua `i`, rồi thử bán vào mọi ngày `j > i`, giữ lại mức chênh lệch lớn nhất.

```csharp tab
int MaxProfit(int[] prices)
{
    int best = 0;
    for (int i = 0; i < prices.Length; i++)
        for (int j = i + 1; j < prices.Length; j++)
            best = Math.Max(best, prices[j] - prices[i]);
    return best;
}
```

```python tab
def max_profit(prices):
    best = 0
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            best = max(best, prices[j] - prices[i])
    return best
```

Độ phức tạp là **O(n²)** thời gian và **O(1)** bộ nhớ. Nếu dữ liệu giá được ghi lại mỗi phút trong suốt một năm (hơn 500.000 điểm dữ liệu), hai vòng lặp này sẽ kéo thành hơn 100 tỷ phép trừ, hoàn toàn bất khả thi.

## Xoay góc nhìn: nếu bán hôm nay, mình ước đã mua ngày nào?

Đây là lúc mẹo tư duy trên bảng phỏng vấn phát huy tác dụng. Đừng cố chọn cùng lúc cả ngày mua lẫn ngày bán nữa. Hãy cố định **ngày bán là hôm nay (`p`)** rồi tự hỏi: *"Nếu buộc phải chốt đơn bán hôm nay, mình muốn đã mua vào lúc nào trong quá khứ để ăn lời dày nhất?"*

Câu trả lời hiển nhiên: mua vào ngày có **giá thấp nhất tính từ đầu cho tới trước hôm nay**.

Điều đó có nghĩa là khi đi một lượt duy nhất từ trái sang phải, anh em chỉ cần nhớ đúng hai con số:

1. `minPrice`: mức giá thấp nhất từng thấy cho tới hiện tại.
2. `best`: khoản lời kỷ lục cao nhất từng đạt được.

Gặp giá `p` của ngày hôm nay: nếu `p` phá đáy mới (`p < minPrice`), ta cập nhật ngay `minPrice = p` (vì hôm nay rẻ hơn mọi ngày trước nên bán hôm nay chắc chắn lỗ, giữ nó làm mốc mua cho các ngày sau). Ngược lại, ta tính thử khoản lời `p - minPrice` và so với `best`.

```csharp tab
int MaxProfit(int[] prices)
{
    int minPrice = int.MaxValue;
    int best = 0;
    foreach (int p in prices)
    {
        if (p < minPrice)
            minPrice = p;
        else
            best = Math.Max(best, p - minPrice);
    }
    return best;
}
```

```python tab
def max_profit(prices):
    min_price = float("inf")
    best = 0
    for p in prices:
        if p < min_price:
            min_price = p
        else:
            best = max(best, p - min_price)
    return best
```

Ta khởi tạo `minPrice` bằng `int.MaxValue` (C#) hoặc `float("inf")` (Python) để chắc chắn giá của ngày đầu tiên luôn nhỏ hơn nó và lập tức trở thành mức đáy ban đầu, kể cả khi mảng truyền vào rỗng cũng không lo lỗi truy cập `prices[0]`.

Chạy tay qua bảng giá `[7, 1, 5, 3, 6, 4]` để kiểm chứng:

| Ngày | Giá `p` | Đáy `minPrice` sau bước | Lời nếu bán hôm nay | Kỷ lục `best` |
|---|---|---|---|---|
| 0 | `7` | `7` | Cập nhật đáy | `0` |
| 1 | `1` | `1` | Cập nhật đáy | `0` |
| 2 | `5` | `1` | `5 - 1 = 4` | `4` |
| 3 | `3` | `1` | `3 - 1 = 2` | `4` |
| 4 | `6` | `1` | `6 - 1 = 5` | `5` |
| 5 | `4` | `1` | `4 - 1 = 3` | `5` |

Chốt đáp án bằng `5`. Ta đã hạ độ phức tạp thời gian xuống **O(n)** trong khi giữ nguyên bộ nhớ phụ **O(1)** mà không cần tới bất kỳ Hash Map hay mảng phụ nào.

## Mối liên hệ thú vị và mẹo trình bày

- Khi đứng trước interviewer, hãy diễn đạt bằng đúng câu hỏi *"giả sử mình bán vào ngày `j`, vậy ngày mua tối ưu trước đó là ngày nào?"*. Câu nói này lập tức giải thích rõ lý do bạn rút gọn được một bài toán hai biến `(i, j)` về một vòng lặp duy nhất.
- Một góc nhìn cực hay để nối sang bài kế tiếp ([Maximum Subarray](/docs/algorithms/maximum-subarray)): nếu anh em tính mảng hiệu giá giữa hai ngày liên tiếp (`prices[i] - prices[i - 1]`), thì bài toán tìm cặp ngày mua bán lời nhất thực chất tương đương 100% với việc tìm đoạn con liên tiếp có tổng lớn nhất trên mảng chênh lệch đó.

## Bài tập mở rộng: được mua bán nhiều lần

Vẫn bảng giá `prices` đó, nhưng giờ luật chơi thoải mái hơn: anh em được phép mua và bán **bao nhiêu lần tùy thích**, miễn là tại một thời điểm chỉ cầm tối đa một món hàng (phải bán món cũ xong mới được mua món mới). Tổng tiền lời lớn nhất kiếm được là bao nhiêu?

```text
Đầu vào: prices = [7, 1, 5, 3, 6, 4]
Đầu ra:  7    (mua 1 bán 5 lời 4, mua 3 bán 6 lời 3)

Đầu vào: prices = [1, 2, 3, 4, 5]
Đầu ra:  4    (mua 1 bán 5 lời 4)
```

<details>
<summary>Xem đáp án</summary>

Bí quyết rất gọn: cứ thấy ngày hôm sau giá cao hơn ngày hôm trước thì gom luôn phần chênh lệch đó vào túi. Đừng lo chuyện có nên giữ qua nhiều ngày liên tiếp tăng giá hay không, bởi vì một con sóng tăng liên tục từ `1 -> 2 -> 3 -> 4 -> 5` có tổng lời `(2 - 1) + (3 - 2) + (4 - 3) + (5 - 4) = 4`, bằng y hệt mua ở `1` rồi bán ở `5`. Thời gian O(n), bộ nhớ O(1).

```csharp tab
int MaxProfitManyTrades(int[] prices)
{
    int total = 0;
    for (int i = 1; i < prices.Length; i++)
        if (prices[i] > prices[i - 1])
            total += prices[i] - prices[i - 1];
    return total;
}
```

```python tab
def max_profit_many_trades(prices):
    total = 0
    for i in range(1, len(prices)):
        if prices[i] > prices[i - 1]:
            total += prices[i] - prices[i - 1]
    return total
```

</details>
