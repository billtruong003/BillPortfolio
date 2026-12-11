---
title: "Two Sum: tìm hai số có tổng bằng mục tiêu bằng Hash Map"
description: "Giải bài phỏng vấn kinh điển Two Sum: từ cách vét cạn O(n²) tới tối ưu O(n) với Dictionary / Hash Map, phân tích lỗi dễ dính và ví dụ C#, Python."
section: "Mảng và bảng băm"
order: 1
difficulty: "Dễ"
tags: ["two sum", "mảng", "hash map", "phỏng vấn"]
---

Nếu hỏi bài thuật toán nào mà gần như 100% dân lập trình từng gặp khi luyện phỏng vấn, câu trả lời chắc chắn là **Two Sum**. Bài này ngắn gọn, dễ hiểu đề, nhưng lại là viên gạch nền cho một tư duy cực kỳ quan trọng: dùng Hash Map để rút ngắn vòng lặp thứ hai từ O(n) xuống O(1).

## Đề bài và hình dung nhanh

Cho một mảng số nguyên `nums` và một số nguyên `target`. Hãy trả về **vị trí (index)** của đúng hai phần tử sao cho tổng của chúng bằng `target`. Đề đảm bảo luôn có duy nhất một cặp thỏa mãn, và anh em không được dùng lại cùng một phần tử hai lần.

```text
Đầu vào: nums = [2, 7, 11, 15], target = 9
Đầu ra:  [0, 1]   (vì nums[0] + nums[1] = 2 + 7 = 9)
```

Hãy tưởng tượng người chơi đang đứng trước quầy shop trong game với đúng 9 xu trong túi và muốn mua trọn hai món đồ cho vừa khít số tiền. Mảng `nums` là bảng giá các món hàng, còn `9` chính là `target`.

## Bước 1 trên bảng phỏng vấn: cứ thử hết mọi cặp

Khi mới đọc đề, phản xạ tự nhiên nhất là lấy từng phần tử `nums[i]` rồi ghép thử với tất cả các phần tử `nums[j]` đứng sau nó. Đúng tổng bằng `target` thì trả về cặp `[i, j]`.

```csharp tab
int[] TwoSum(int[] nums, int target)
{
    for (int i = 0; i < nums.Length; i++)
        for (int j = i + 1; j < nums.Length; j++)
            if (nums[i] + nums[j] == target)
                return new[] { i, j };
    return new int[0];
}
```

```python tab
def two_sum(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []
```

Lời giải này sạch, dễ hiểu và tốn **O(1)** bộ nhớ. Nhưng thời gian chạy là **O(n²)**. Với mảng 10.000 phần tử, máy phải thử gần 50 triệu cặp. Khi anh em viết xong cách này trong buổi phỏng vấn, gần như chắc chắn người hỏi sẽ mỉm cười và nói: *"Ổn rồi đó, giờ làm sao chạy nhanh hơn O(n²) được không?"*

## Bước 2: đảo ngược câu hỏi với Hash Map

Lý do cách trên chậm là vì đứng ở mỗi số `x`, ta phải mất nguyên một vòng lặp bên trong chỉ để đi tìm xem có số `target - x` nào nằm trong mảng không.

Giờ anh em thử đổi góc nhìn một chút nhé. Thay vì đứng ở `x` rồi chạy đi lục lọi phần còn lại của mảng, hãy hỏi ngược lại: **"Số `need = target - x` mình đã từng đi ngang qua trước đó chưa?"**

Để trả lời câu hỏi "đã gặp chưa, và nếu rồi thì nó nằm ở vị trí nào?" trong tích tắc O(1), ta chỉ cần một cuốn sổ ghi nhớ, chính là `Dictionary` (C#) hoặc `dict` (Python). Key lưu giá trị của số đã gặp, Value lưu vị trí của nó trong mảng.

```csharp tab
int[] TwoSum(int[] nums, int target)
{
    var seen = new Dictionary<int, int>(); // giá trị -> vị trí
    for (int i = 0; i < nums.Length; i++)
    {
        int need = target - nums[i];
        if (seen.TryGetValue(need, out int j))
            return new[] { j, i };
        seen[nums[i]] = i;
    }
    return new int[0];
}
```

```python tab
def two_sum(nums, target):
    seen = {}  # giá trị -> vị trí
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:
            return [seen[need], i]
        seen[x] = i
    return []
```

Mình chạy tay từng nhịp với `nums = [2, 7, 11, 15]` và `target = 9` cho dễ hình dung:

| Bước | Đang xét | Cần tìm (`target - x`) | Bảng `seen` trước lúc kiểm tra | Hành động |
|---|---|---|---|---|
| 1 | `2` (index 0) | `7` | `{}` | Chưa thấy `7`, ghi `2 -> 0` vào `seen` |
| 2 | `7` (index 1) | `2` | `{2: 0}` | Thấy `2` ở vị trí 0, trả về `[0, 1]` |

Mỗi phần tử chỉ bị chạm qua đúng một lần, nên độ phức tạp thời gian tụt mạnh xuống **O(n)**. Đổi lại, ta tốn tối đa **O(n)** bộ nhớ cho bảng `seen`. Đây là ví dụ kinh điển nhất của bài học "đổi bộ nhớ lấy tốc độ".

## Cái bẫy nhỏ nhưng chết người: kiểm tra trước, lưu sau

> **Lỗi hay gặp:** rất nhiều bạn quen tay lưu `seen[nums[i]] = i` ngay đầu vòng lặp rồi mới đi kiểm tra `target - nums[i]`. Thử chạy tay với `nums = [3, 2, 4]` và `target = 6` là thấy bug ngay: lúc đứng ở số `3` (index 0), bạn lưu `3 -> 0` trước, xong đi tìm `6 - 3 = 3`, máy lập tức tìm ra chính nó trong bảng và trả về `[0, 0]`, trong khi đáp án đúng phải là `[1, 2]`. Nhớ nguyên tắc bất di bất dịch ở bài này: **hỏi bảng trước, chưa có thì mới lưu sau**.

## Kinh nghiệm thực chiến trên bàn phỏng vấn

- Đừng nhảy thẳng vào Hash Map như thể mình đã thuộc lòng đề. Cứ nêu nhanh hướng vét cạn O(n²), chỉ ra điểm nghẽn nằm ở thao tác tìm `target - x`, rồi mới đề xuất dùng Hash Map. Người phỏng vấn đánh giá rất cao mạch suy luận đi từ bài toán tới giải pháp.
- Nên chủ động hỏi thêm hai câu làm rõ đề: mảng có chứa số âm hoặc số trùng nhau không, và mảng đã được sắp xếp chưa? Nếu người hỏi bảo *"mảng đã sắp xếp tăng dần sẵn rồi"*, anh em có thể dùng kỹ thuật **hai con trỏ** đặt ở hai đầu mảng để giải trong O(n) mà chỉ tốn đúng **O(1)** bộ nhớ.

## Bài tập mở rộng

Thay vì tìm hai số có tổng bằng `target`, anh em thử viết hàm trả về `true` nếu trong mảng có hai phần tử ở hai vị trí khác nhau sao cho **hiệu** của chúng đúng bằng `k` (ví dụ `nums = [1, 5, 3]`, `k = 2` trả về `true` vì `5 - 3 = 2`).

<details>
<summary>Xem đáp án</summary>

Tư duy giống hệt Two Sum, chỉ khác là với mỗi số `x`, cặp ghép hợp lệ có thể là `x - k` hoặc `x + k`. Vì đề chỉ hỏi có tồn tại hay không chứ không cần trả về vị trí, dùng `HashSet` / `set` là đủ gọn. Thời gian O(n), bộ nhớ O(n).

```csharp tab
bool HasPairWithDiff(int[] nums, int k)
{
    var seen = new HashSet<int>();
    foreach (int x in nums)
    {
        if (seen.Contains(x - k) || seen.Contains(x + k)) return true;
        seen.Add(x);
    }
    return false;
}
```

```python tab
def has_pair_with_diff(nums, k):
    seen = set()
    for x in nums:
        if x - k in seen or x + k in seen:
            return True
        seen.add(x)
    return False
```

</details>
