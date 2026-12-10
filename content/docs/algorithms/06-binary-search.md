---
title: "Binary Search: tìm nhị phân O(log n) và hai lỗi kinh điển"
description: "Học Binary Search trên mảng đã sắp xếp: tư duy chặt đôi O(log n), cách né tràn số int trong C# và vòng lặp vô hạn, kèm bài tập Lower Bound bằng C# và Python."
section: "Tìm kiếm và sắp xếp"
order: 6
difficulty: "Dễ"
tags: ["binary search", "tìm nhị phân", "mảng", "phỏng vấn"]
---

Hãy hình dung bảng xếp hạng của một tựa game có đúng một triệu người chơi, đã sắp xếp sẵn theo điểm số từ thấp tới cao. Khi người chơi gõ vào một mốc điểm cụ thể để tìm xem có ai đang đứng đúng mốc đó hay không, rõ ràng bạn không muốn server đi dò từng dòng một từ hạng 1 tới hạng 1.000.000.

Đề bài **Binary Search** phát biểu rất gọn: cho mảng số nguyên `nums` đã sắp xếp tăng dần (các phần tử đôi một khác nhau) và số `target`. Nếu tìm thấy `target`, trả về chỉ số của nó; không thấy thì trả về `-1`.

```text
Đầu vào: nums = [-1, 0, 3, 5, 9, 12], target = 9
Đầu ra:  4

Đầu vào: nums = [-1, 0, 3, 5, 9, 12], target = 2
Đầu ra:  -1
```

## Mốc cơ sở: duyệt tuần tự bỏ phí thông tin quý nhất

Nếu anh em viết một vòng `for` quét từ đầu đến cuối mảng:

```csharp tab
int Search(int[] nums, int target)
{
    for (int i = 0; i < nums.Length; i++)
        if (nums[i] == target)
            return i;
    return -1;
}
```

```python tab
def search(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1
```

Lời giải này chạy trong **O(n)** thời gian và **O(1)** bộ nhớ. Vấn đề duy nhất là nó đối xử với mảng đã sắp xếp y hệt một mảng lộn xộn, ném đi dữ kiện đắt giá nhất mà đề bài đã cho sẵn.

## Tư duy chặt đôi: O(log n)

Khi dữ liệu đã có thứ tự, ta không cần kiểm tra từng ô một. Cứ đứng nhìn thẳng vào phần tử chính giữa `mid` của đoạn đang xét `[lo, hi]`:

- Nếu `nums[mid] == target`: trúng phóc, trả về `mid` luôn.
- Nếu `nums[mid] < target`: vì mảng tăng dần, toàn bộ nửa bên trái từ `lo` tới `mid` đều chắc chắn nhỏ hơn `target`. Ta gạch bỏ luôn nửa trái bằng cách kéo `lo = mid + 1`.
- Nếu `nums[mid] > target`: ngược lại, cả nửa bên phải từ `mid` tới `hi` đều quá lớn. Ta gạch bỏ nửa phải bằng cách kéo `hi = mid - 1`.

Cứ mỗi nhịp kiểm tra, phạm vi tìm kiếm co lại còn đúng một nửa. Với một triệu phần tử, chỉ cần khoảng 20 bước là ra kết quả.

```csharp tab
int Search(int[] nums, int target)
{
    int lo = 0, hi = nums.Length - 1;
    while (lo <= hi)
    {
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) lo = mid + 1;
        else hi = mid - 1;
    }
    return -1;
}
```

```python tab
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
```

Chạy tay hai trường hợp trên mảng `[-1, 0, 3, 5, 9, 12]` để nhìn rõ cách hai biên khép lại:

Trường hợp tìm thấy (`target = 9`):

| Bước | `lo` | `hi` | `mid` | `nums[mid]` | Kết luận |
|---|---|---|---|---|---|
| 1 | `0` | `5` | `2` | `3` | `3 < 9`, bỏ nửa trái, đặt `lo = 3` |
| 2 | `3` | `5` | `4` | `9` | Khớp đúng `9`, trả về `4` |

Trường hợp không tồn tại (`target = 2`):

- Bước 1: `lo = 0, hi = 5, mid = 2`, `nums[2] = 3 > 2` nên thu hẹp `hi = 1`.
- Bước 2: `lo = 0, hi = 1, mid = 0`, `nums[0] = -1 < 2` nên đẩy `lo = 1`.
- Bước 3: `lo = 1, hi = 1, mid = 1`, `nums[1] = 0 < 2` nên đẩy `lo = 2`.
- Lúc này `lo = 2 > hi = 1`, đoạn tìm kiếm rỗng, vòng lặp thoát và trả về `-1`.

Độ phức tạp: thời gian **O(log n)**, bộ nhớ **O(1)**.

## Hai lỗi kinh điển khiến dev lâu năm cũng từng vấp

Binary Search nhìn thì chỉ có 10 dòng code, nhưng thực tế lại là một trong những thuật toán dễ viết bug nhất vì hai cái bẫy dưới đây.

> **Bẫy 1 (tràn số nguyên trong C#):** viết `int mid = (lo + hi) / 2;`. Kiểu `int` 32-bit chỉ chứa tối đa `2.147.483.647`. Khi mảng cực lớn và cả `lo` lẫn `hi` nằm quá một tỷ, phép cộng `lo + hi` bị tràn số (overflow) quay vòng thành số âm, dẫn tới lỗi `IndexOutOfRangeException`. Viết `lo + (hi - lo) / 2` cho ra cùng giá trị toán học nhưng không bao giờ bị tràn. Python dùng số nguyên độ lớn tùy ý nên không dính lỗi này, nhưng cứ giữ thói quen viết giống nhau cho chắc tay.

> **Bẫy 2 (vòng lặp vô hạn):** dùng điều kiện `while (lo <= hi)` nhưng bên trong lại cập nhật `lo = mid` hoặc `hi = mid`. Khi đoạn tìm kiếm co về còn đúng 1 phần tử (`lo == hi`) mà giá trị không khớp, `mid` sẽ bằng chính `lo`, việc gán `lo = mid` không làm đoạn nhỏ đi chút nào và chương trình treo vĩnh viễn. Nguyên tắc sống còn: khi dùng đoạn đóng `[lo, hi]` với `while (lo <= hi)`, cả hai nhánh đều phải **nhảy qua `mid`** (`lo = mid + 1` và `hi = mid - 1`).

## Lời khuyên khi dùng Binary Search thực tế và lúc phỏng vấn

- **Thống nhất quy ước đoạn tìm kiếm:** ngay từ dòng đầu tiên, hãy chọn rõ mình đang dùng đoạn đóng `[lo, hi]` (khởi tạo `hi = n - 1`, vòng `lo <= hi`) hay đoạn nửa mở `[lo, hi)` (khởi tạo `hi = n`, vòng `lo < hi`) và bám chặt một kiểu từ đầu tới cuối. Hầu hết bug lệch một đơn vị (off-by-one) đều sinh ra do trộn lẫn hai quy ước này.
- **Biết hàm thư viện chuẩn:** khi làm dự án thật, C# có `Array.BinarySearch` (lưu ý nếu không tìm thấy nó trả về số âm biểu diễn vị trí chèn, chứ không cố định là `-1`), còn Python có module `bisect` (`bisect_left`, `bisect_right`). Tuy nhiên khi đi phỏng vấn, interviewer luôn muốn thấy bạn tự cài đặt sạch sẽ từ con số 0.

## Bài tập mở rộng: tìm vị trí chèn đầu tiên (Lower Bound)

Bảng `exp` lưu lượng điểm kinh nghiệm cần thiết để lên từng cấp, đã sắp xếp tăng dần. Hãy tìm chỉ số **đầu tiên** mà `exp[i] >= target`. Nếu mọi phần tử đều nhỏ hơn `target`, trả về độ dài mảng. Đây là bài nền cho rất nhiều biến thể Binary Search ở mức Trung bình.

```text
Đầu vào: exp = [100, 300, 600, 1000], target = 450
Đầu ra:  2   (vì exp[2] = 600 là mức đầu tiên >= 450)

Đầu vào: exp = [100, 300, 600, 1000], target = 5000
Đầu ra:  4
```

<details>
<summary>Xem đáp án</summary>

Với bài toán tìm ranh giới như Lower Bound, quy ước đoạn nửa mở `[lo, hi)` cực kỳ mượt. Khi `exp[mid] >= target`, vị trí `mid` hoàn toàn có thể là đáp án ta cần, nên ta giữ nó lại bằng `hi = mid` thay vì `mid - 1`. Vòng lặp dừng khi `lo == hi`, và đó chính là đáp án. Thời gian O(log n), bộ nhớ O(1).

```csharp tab
int LowerBound(int[] exp, int target)
{
    int lo = 0, hi = exp.Length;
    while (lo < hi)
    {
        int mid = lo + (hi - lo) / 2;
        if (exp[mid] < target) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}
```

```python tab
def lower_bound(exp, target):
    lo, hi = 0, len(exp)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if exp[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return lo
```

</details>
