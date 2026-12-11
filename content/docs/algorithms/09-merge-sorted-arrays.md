---
title: "Merge Sorted Arrays: gộp hai mảng đã sắp xếp bằng hai con trỏ"
description: "Cách gộp hai mảng đã sắp xếp trong O(n + m) bằng kỹ thuật hai con trỏ, giải thích tính ổn định (stability), lỗi quên phần đuôi và bài tập gộp tại chỗ O(1) bằng C# và Python."
section: "Tìm kiếm và sắp xếp"
order: 9
difficulty: "Dễ"
tags: ["merge sorted arrays", "mảng", "hai con trỏ", "sắp xếp", "phỏng vấn"]
---

Tưởng tượng hai server game cũ sắp gộp chung thành một server mới. Bảng xếp hạng điểm của Server A và Server B vốn đã được sắp xếp tăng dần sẵn từ trước. Nhiệm vụ của anh em là gộp chúng lại thành một bảng xếp hạng chung duy nhất, vẫn giữ nguyên thứ tự tăng dần.

Về mặt bài toán: cho hai mảng số nguyên `a` (độ dài `n`) và `b` (độ dài `m`), cả hai đều đã sắp xếp tăng dần. Hãy trả về một mảng mới chứa tất cả phần tử của `a` và `b` theo thứ tự tăng dần.

```text
Đầu vào: a = [1, 3, 5], b = [2, 4, 6, 8]
Đầu ra:  [1, 2, 3, 4, 5, 6, 8]
```

## Cách nhanh tay nhưng lãng phí: nối lại rồi gọi Sort

Nếu không suy nghĩ nhiều, anh em chỉ cần nối hai mảng vào nhau rồi ném cho hàm sắp xếp có sẵn của ngôn ngữ xử lý (trong C# 12, cú pháp collection expression `[..a, ..b]` nối mảng rất gọn):

```csharp tab
int[] Merge(int[] a, int[] b)
{
    int[] all = [..a, ..b];
    Array.Sort(all);
    return all;
}
```

```python tab
def merge(a, b):
    return sorted(a + b)
```

Code sạch, chạy đúng, nhưng độ phức tạp thời gian là **O((n + m) log(n + m))**. Cũng giống như lỗi tư duy khi làm [Binary Search](/docs/algorithms/binary-search), cách này bỏ phí hoàn toàn một dữ kiện cực kỳ giá trị: cả `a` lẫn `b` **đã có sẵn thứ tự**.

## Cách tối ưu O(n + m): kéo khóa hai hàng bằng hai con trỏ

Hãy tưởng tượng hai hàng người chơi đứng trước cổng gộp server, mỗi hàng đã xếp từ điểm thấp tới cao. Bạn đóng vai trọng tài đứng ở giữa để gọi từng người bước vào hàng chung.

Lúc nào bạn cũng chỉ cần nhìn đúng **hai người đang đứng đầu hai hàng**: `a[i]` và `b[j]`. Ai nhỏ hơn thì mời bước vào hàng chung trước, rồi nhích con trỏ của hàng đó lên người kế tiếp. Cứ kéo khóa nhịp nhàng như vậy cho tới khi một trong hai hàng hết sạch người.

Lúc đó, toàn bộ những người còn đứng lại ở hàng kia chắc chắn đã xếp theo thứ tự sẵn và đều lớn hơn (hoặc bằng) mọi người ta đã mời vào trước đó. Chỉ việc chép thẳng nguyên phần đuôi đó vào cuối mảng kết quả là xong.

```csharp tab
int[] Merge(int[] a, int[] b)
{
    var result = new int[a.Length + b.Length];
    int i = 0, j = 0, k = 0;
    while (i < a.Length && j < b.Length)
    {
        if (a[i] <= b[j]) result[k++] = a[i++];
        else result[k++] = b[j++];
    }
    while (i < a.Length) result[k++] = a[i++];
    while (j < b.Length) result[k++] = b[j++];
    return result;
}
```

```python tab
def merge(a, b):
    result = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            result.append(a[i])
            i += 1
        else:
            result.append(b[j])
            j += 1
    result.extend(a[i:])
    result.extend(b[j:])
    return result
```

Ở bản C#, biểu thức `result[k++] = a[i++];` là lối viết gọn rất quen thuộc: gán `a[i]` vào `result[k]` trước, xong mới tăng cả `i` và `k` thêm 1.

Cùng dò nhanh quá trình kéo khóa với `a = [1, 3, 5]` và `b = [2, 4, 6, 8]`:

| Bước | `a[i]` | `b[j]` | Chọn | `result` sau bước |
|---|---|---|---|---|
| 1 | `1` | `2` | `1` (từ `a`) | `[1]` |
| 2 | `3` | `2` | `2` (từ `b`) | `[1, 2]` |
| 3 | `3` | `4` | `3` (từ `a`) | `[1, 2, 3]` |
| 4 | `5` | `4` | `4` (từ `b`) | `[1, 2, 3, 4]` |
| 5 | `5` | `6` | `5` (từ `a`) | `[1, 2, 3, 4, 5]` |
| 6 | Hết `a` | `6` | Chép nốt `[6, 8]` từ `b` | `[1, 2, 3, 4, 5, 6, 8]` |

Mỗi phần tử chỉ được đọc và chép đúng một lần, nên thời gian chạy là **O(n + m)** và bộ nhớ phụ là **O(n + m)** cho mảng kết quả.

## Một chi tiết tinh tế: dấu `<=` và tính ổn định (Stability)

Anh em có để ý mình dùng `a[i] <= b[j]` thay vì `a[i] < b[j]` không? Khi gặp hai phần tử bằng giá trị nhau, dấu `<=` ưu tiên lấy phần tử từ mảng đầu tiên (`a`) trước. Trong thuật toán sắp xếp, tính chất bảo toàn thứ tự tương đối của các phần tử bằng nhau gọi là **sắp xếp ổn định (stable sort)**. Ngoài thực tế, điều này rất đáng giá: chẳng hạn hai người chơi cùng đạt 1.000 điểm, người ở Server A đăng ký trước vẫn giữ đúng vị trí đứng trên người Server B.

> **Lỗi hay gặp:** viết xong vòng `while (i < a.Length && j < b.Length)` rồi quên mất hai dòng chép phần đuôi còn sót lại. Vòng lặp chính dừng ngay khi mảng ngắn hơn vừa cạn, nên số `6` và `8` trong ví dụ trên bị bỏ rơi hoàn toàn. Đặc biệt ở C#, chương trình sẽ **không báo lỗi gì cả**, nó chỉ âm thầm trả về `[1, 2, 3, 4, 5, 0, 0]` vì mảng `int[]` mới tạo mặc định điền sẵn số `0`. Kiểu bug im ắng này rất dễ lọt qua mắt nếu không chạy test với hai mảng lệch độ dài.

## Kết nối tới bức tranh lớn hơn khi phỏng vấn

- Thao tác `Merge` này chính là trái tim của thuật toán **Merge Sort**. Nắm vững nó rồi, anh em chỉ cần thêm bước chia đôi mảng bằng đệ quy là tự tay cài được Merge Sort chuẩn chỉnh.
- Khi nhận đề gộp mảng, luôn hỏi rõ một câu: *"Mình được trả về mảng mới, hay phải gộp trực tiếp tại chỗ vào một trong hai mảng?"* Phiên bản gộp tại chỗ cực hay được hỏi trên LeetCode (bài 88), và nó nằm ngay dưới đây.

## Bài tập kinh điển: gộp tại chỗ không tốn thêm bộ nhớ

Cho mảng `nums1` có độ dài `m + n`, trong đó `m` phần tử đầu đã sắp xếp tăng dần, còn `n` ô cuối chứa sẵn số `0` để chừa chỗ. Mảng `nums2` có `n` phần tử đã sắp xếp tăng dần. Hãy gộp `nums2` trực tiếp vào `nums1` **tại chỗ** (in-place) với bộ nhớ phụ O(1).

```text
Đầu vào: nums1 = [1, 2, 3, 0, 0, 0], m = 3, nums2 = [2, 5, 6], n = 3
Kết quả: nums1 = [1, 2, 2, 3, 5, 6]
```

<details>
<summary>Xem đáp án</summary>

Nếu điền từ đầu mảng như bình thường, ta sẽ ghi đè mất các phần tử chưa kịp đọc của `nums1`. Mẹo ăn tiền nằm ở chỗ **điền ngược từ cuối về đầu**: đặt ba con trỏ `i = m - 1`, `j = n - 1`, và `k = m + n - 1`, mỗi bước chọn số **lớn hơn** nhét vào vị trí `k`. Vì phía cuối `nums1` có sẵn đúng `n` ô trống, con trỏ `k` không bao giờ đuổi kịp để đè lên phần tử chưa xét của `nums1`. Và khi `nums2` hết (`j < 0`), phần còn sót lại của `nums1` vốn đã nằm sẵn đúng vị trí rồi, khỏi cần chép thêm. Thời gian O(m + n), bộ nhớ O(1).

```csharp tab
void MergeInPlace(int[] nums1, int m, int[] nums2, int n)
{
    int i = m - 1, j = n - 1, k = m + n - 1;
    while (j >= 0)
    {
        if (i >= 0 && nums1[i] > nums2[j]) nums1[k--] = nums1[i--];
        else nums1[k--] = nums2[j--];
    }
}
```

```python tab
def merge_in_place(nums1, m, nums2, n):
    i, j, k = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[k] = nums1[i]
            i -= 1
        else:
            nums1[k] = nums2[j]
            j -= 1
        k -= 1
```

</details>
