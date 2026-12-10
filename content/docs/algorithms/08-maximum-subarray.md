---
title: "Maximum Subarray: tìm đoạn con tổng lớn nhất bằng thuật toán Kadane"
description: "Giải thích trực quan thuật toán Kadane (quy hoạch động cơ bản) cho bài Maximum Subarray: từ vét cạn O(n²) tới O(n), xử lý mảng toàn số âm bằng C# và Python."
section: "Quy hoạch động"
order: 8
difficulty: "Trung bình"
tags: ["maximum subarray", "kadane", "quy hoạch động", "mảng", "phỏng vấn"]
---

Nhiều bạn nghe tới hai chữ "Quy hoạch động" (Dynamic Programming) là tự động thấy ngán, cảm giác như sắp phải ngồi giải toán Olympic. Nhưng thực tế, bài quy hoạch động đầu tiên anh em nên chạm tay vào lại ngắn chưa tới chục dòng code: **Maximum Subarray**, hay còn gắn liền với cái tên **thuật toán Kadane**.

## Hình dung bài toán

Trong một trận đấu đối kháng, mỗi lượt giao tranh người chơi có thể được cộng điểm hoặc bị trừ điểm (số âm). Hệ thống tự động cắt clip highlight muốn tìm ra **một chuỗi lượt liên tiếp** (ít nhất một lượt) có tổng điểm cao nhất để giữ lại làm khoảnh khắc tỏa sáng của trận đấu.

Phát biểu gọn lại: cho mảng số nguyên `nums` (có thể chứa cả số dương, số 0 và số âm), hãy tìm đoạn con **liên tiếp** chứa tối thiểu một phần tử có tổng lớn nhất và trả về tổng đó.

```text
Đầu vào: nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
Đầu ra:  6    (đoạn [4, -1, 2, 1])

Đầu vào: nums = [-3, -1, -2]
Đầu ra:  -1   (bắt buộc chọn ít nhất 1 phần tử, nên chọn [-1])
```

## Bước đệm: thử hết mọi đoạn bằng tổng cộng dồn

Nếu đứng trên bảng trắng mà chưa nghĩ ra Kadane ngay, cách an toàn nhất là cố định điểm bắt đầu `i`, rồi kéo dài dần điểm kết thúc `j` từ `i` đến cuối mảng, cộng dồn từng phần tử vào `sum` và cập nhật kỷ lục `best`.

```csharp tab
int MaxSubArray(int[] nums)
{
    int best = nums[0];
    for (int i = 0; i < nums.Length; i++)
    {
        int sum = 0;
        for (int j = i; j < nums.Length; j++)
        {
            sum += nums[j];
            best = Math.Max(best, sum);
        }
    }
    return best;
}
```

```python tab
def max_sub_array(nums):
    best = nums[0]
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            best = max(best, total)
    return best
```

Cách này chạy trong **O(n²)** thời gian và **O(1)** bộ nhớ. Nó vẫn lặp lại rất nhiều phép tính trên cùng một vùng mảng, và đó là chỗ thuật toán Kadane tỏa sáng.

## Trực giác của Kadane: nối tiếp hay làm lại từ đầu?

Bản chất của quy hoạch động không có gì thần bí: nó chỉ là dùng kết quả tối ưu của bài toán ngay trước đó để tính cho bước hiện tại.

Hãy định nghĩa một biến `cur` mang ý nghĩa thật rõ ràng: **`cur` là tổng lớn nhất của một đoạn con kết thúc đúng tại vị trí hiện tại**.

Khi ta đi tiếp sang phần tử `x`, trước mặt chỉ có đúng hai lựa chọn:

1. **Gắn `x` vào đuôi đoạn tốt nhất ngay trước nó:** tổng mới là `cur + x`.
2. **Dứt khoát cắt bỏ quá khứ, mở một đoạn mới bắt đầu từ chính `x`:** tổng mới là `x`.

Chọn cái nào lớn hơn giữa hai lựa chọn đó! Nói một cách cực kỳ đời thường: nếu tổng đoạn phía trước (`cur`) đang là **số âm**, việc vác nó theo chỉ làm kéo điểm số hiện tại đi xuống; thà bỏ nó đi, bắt đầu lại từ `x` còn hơn. Cuối cùng, giá trị `cur` cao nhất từng chạm tới trên suốt chặng đường chính là đáp án `best`.

```csharp tab
int MaxSubArray(int[] nums)
{
    int cur = nums[0];
    int best = nums[0];
    for (int i = 1; i < nums.Length; i++)
    {
        cur = Math.Max(nums[i], cur + nums[i]);
        best = Math.Max(best, cur);
    }
    return best;
}
```

```python tab
def max_sub_array(nums):
    cur = best = nums[0]
    for i in range(1, len(nums)):
        cur = max(nums[i], cur + nums[i])
        best = max(best, cur)
    return best
```

Mình chạy tay qua mảng ví dụ `[-2, 1, -3, 4, -1, 2, 1, -5, 4]` để thấy Kadane ra quyết định ở từng chỉ số `i`:

| `i` | `x = nums[i]` | Nối tiếp (`cur + x`) | Quyết định (`cur` mới) | Kỷ lục `best` |
|---|---|---|---|---|
| 0 | `-2` | Khởi tạo | `-2` | `-2` |
| 1 | `1` | `-1` | `1` (bỏ đoạn âm cũ, làm mới) | `1` |
| 2 | `-3` | `-2` | `-2` (vẫn lớn hơn `-3`) | `1` |
| 3 | `4` | `2` | `4` (bỏ đoạn âm cũ, làm mới) | `4` |
| 4 | `-1` | `3` | `3` (nối tiếp, giữ đà) | `4` |
| 5 | `2` | `5` | `5` (nối tiếp) | `5` |
| 6 | `1` | `6` | `6` (nối tiếp) | `6` |
| 7 | `-5` | `1` | `1` (nối tiếp) | `6` |
| 8 | `4` | `5` | `5` (nối tiếp) | `6` |

Chốt kết quả bằng `6`. Mảng chỉ bị duyệt qua đúng một lượt nên độ phức tạp thời gian là **O(n)**, và vì chỉ lưu hai biến `cur`, `best` thay vì cả mảng DP, bộ nhớ phụ chỉ tốn **O(1)**.

## Lỗi sai kinh điển với mảng toàn số âm

> **Lỗi hay gặp:** khởi tạo `int best = 0; int cur = 0;` theo thói quen. Nếu đầu vào là mảng toàn số âm như `[-3, -1, -2]`, biến `best` sẽ chẳng bao giờ chịu cập nhật và hàm trả về `0`. Đáp án `0` đồng nghĩa với việc chọn một đoạn rỗng, vi phạm trực tiếp yêu cầu "ít nhất một phần tử". Hãy luôn khởi tạo cả `cur` và `best` bằng `nums[0]`, rồi bắt đầu vòng lặp từ `i = 1`.

## Cách trình bày cho ghi điểm trước interviewer

- Trước khi gõ code, hãy nói rõ bằng lời định nghĩa trạng thái quy hoạch động của `cur`: *"tổng lớn nhất của đoạn con kết thúc tại chỉ số `i`"*. Người phỏng vấn muốn thấy bạn biết cách đặt trạng thái để từ đó suy ra công thức, chứ không chỉ chép lại thuộc lòng dòng `Math.Max(nums[i], cur + nums[i])`.
- Nhớ hỏi xác nhận trường hợp biên: *"Mảng đầu vào có bao giờ rỗng không?"* Đoạn code trên giả sử mảng có tối thiểu 1 phần tử; nếu đề cho phép mảng rỗng, anh em chỉ cần thêm dòng kiểm tra đầu hàm theo thỏa thuận với người hỏi.

## Bài tập thực chiến: trả về luôn điểm đầu và điểm cuối

Để hệ thống cắt video highlight thực sự biết phải cắt từ lượt nào tới lượt nào, hãy sửa hàm Kadane sao cho nó trả về cặp chỉ số `[start, end]` của đoạn con có tổng lớn nhất.

```text
Đầu vào: nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]
Đầu ra:  [3, 6]   (ứng với đoạn [4, -1, 2, 1])
```

<details>
<summary>Xem đáp án</summary>

Thay vì viết gọn bằng `Math.Max`, ta tách rõ nhánh `if (cur < 0)` (vốn tương đương với `nums[i] > cur + nums[i]`) để đánh dấu lại mốc `start = i` mỗi khi bắt đầu một đoạn mới. Hễ `cur > best`, ta lưu lại cả `bestStart = start` lẫn `bestEnd = i`. Thời gian O(n), bộ nhớ O(1).

```csharp tab
int[] MaxSubArrayRange(int[] nums)
{
    int cur = nums[0], best = nums[0];
    int start = 0, bestStart = 0, bestEnd = 0;
    for (int i = 1; i < nums.Length; i++)
    {
        if (cur < 0)
        {
            cur = nums[i];
            start = i;
        }
        else
        {
            cur += nums[i];
        }
        if (cur > best)
        {
            best = cur;
            bestStart = start;
            bestEnd = i;
        }
    }
    return new[] { bestStart, bestEnd };
}
```

```python tab
def max_sub_array_range(nums):
    cur = best = nums[0]
    start = best_start = best_end = 0
    for i in range(1, len(nums)):
        if cur < 0:
            cur = nums[i]
            start = i
        else:
            cur += nums[i]
        if cur > best:
            best = cur
            best_start, best_end = start, i
    return [best_start, best_end]
```

</details>
