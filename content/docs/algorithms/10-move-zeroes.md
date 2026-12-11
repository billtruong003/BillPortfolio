---
title: "Move Zeroes: dồn số 0 về cuối mảng tại chỗ bằng con trỏ đọc và ghi"
description: "Kỹ thuật hai con trỏ đọc/ghi (read & write) giải bài Move Zeroes trong O(n) thời gian và O(1) bộ nhớ, giải thích bất biến vòng lặp và tránh lỗi sửa list khi duyệt bằng C# và Python."
section: "Mảng và bảng băm"
order: 10
difficulty: "Dễ"
tags: ["move zeroes", "mảng", "hai con trỏ", "in-place", "phỏng vấn"]
---

Khi chơi game nhập vai, sau vài lượt bán đồ hoặc dùng bình máu, rương đồ thường bị lủng lỗ chỗ bởi các ô trống nằm xen kẽ giữa vật phẩm. Lúc người chơi bấm nút "Dọn rương", game cần dồn toàn bộ món đồ sang bên trái theo **đúng thứ tự ban đầu**, còn các ô trống dồn hết về phía cuối. Vì thao tác này chạy trực tiếp trên mảng kho đồ của người chơi, ta không muốn cấp phát hẳn một mảng mới mỗi lần bấm nút.

Đó là bài toán **Move Zeroes**: cho mảng số nguyên `nums`, hãy di chuyển toàn bộ các số `0` về cuối mảng sao cho các số khác `0` vẫn giữ nguyên thứ tự tương đối. Bắt buộc sửa **tại chỗ (in-place)**, không tạo mảng bản sao.

```text
Đầu vào: nums = [0, 1, 0, 3, 12]
Kết quả: nums = [1, 3, 12, 0, 0]
```

## Vì sao cách dùng mảng phụ không qua được vòng kiểm duyệt

Nếu tạm quên ràng buộc tại chỗ, ai cũng có thể viết cực nhanh trong vài dòng: lọc hết số khác 0 sang một mảng mới, chèn thêm số 0 cho đủ độ dài rồi chép đè ngược lại vào `nums`.

```csharp tab
void MoveZeroes(int[] nums)
{
    var result = new int[nums.Length];
    int k = 0;
    foreach (int x in nums)
        if (x != 0) result[k++] = x;
    Array.Copy(result, nums, nums.Length);
}
```

```python tab
def move_zeroes(nums):
    non_zero = [x for x in nums if x != 0]
    nums[:] = non_zero + [0] * (len(nums) - len(non_zero))
```

Thời gian là **O(n)** nhưng bộ nhớ phụ cũng đội lên **O(n)**, vi phạm trực tiếp yêu cầu in-place của đề.

## Kỹ thuật hai con trỏ cùng chiều: `read` và `write`

Ở bài [Valid Palindrome](/docs/algorithms/palindrome-hai-con-tro), ta đặt hai con trỏ ở hai đầu rồi cho đi ngược chiều vào giữa. Lần này, ta dùng một biến thể khác cực kỳ phổ biến của Two Pointers: **hai con trỏ cùng xuất phát từ đầu mảng và chạy cùng chiều**.

Mỗi con trỏ gánh đúng một trách nhiệm tách biệt:

- `read`: chạy đều qua từng phần tử từ `0` đến cuối mảng để đi tìm những số khác `0`.
- `write`: đứng chờ ở vị trí tiếp theo cần đặt một số khác `0`.

Mỗi khi `read` bắt gặp một số khác `0`, ta **đổi chỗ (swap)** `nums[read]` với `nums[write]`, rồi đẩy `write` tiến lên 1 ô. Điều kỳ diệu nằm ở **bất biến của vòng lặp (loop invariant)**: tại mọi thời điểm, tất cả các ô đứng trước `write` đều là số khác `0` và giữ đúng thứ tự ban đầu, còn đoạn nằm giữa `write` và `read` toàn là số `0`.

```csharp tab
void MoveZeroes(int[] nums)
{
    int write = 0;
    for (int read = 0; read < nums.Length; read++)
    {
        if (nums[read] != 0)
        {
            (nums[write], nums[read]) = (nums[read], nums[write]);
            write++;
        }
    }
}
```

```python tab
def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
```

Mẹo cú pháp nhỏ: trong C# hiện đại, dòng `(nums[write], nums[read]) = (nums[read], nums[write]);` dùng tuple deconstruction để hoán đổi hai giá trị gọn y hệt Python, không cần khai báo biến `temp` nữa.

Chạy tay với `[0, 1, 0, 3, 12]` để nhìn rõ các số `0` tự trượt dần về cuối:

| `read` | `nums[read]` | `write` trước bước | Hành động | Mảng sau bước |
|---|---|---|---|---|
| 0 | `0` | 0 | Bỏ qua | `[0, 1, 0, 3, 12]` |
| 1 | `1` | 0 | Đổi ô 0 và ô 1, `write = 1` | `[1, 0, 0, 3, 12]` |
| 2 | `0` | 1 | Bỏ qua | `[1, 0, 0, 3, 12]` |
| 3 | `3` | 1 | Đổi ô 1 và ô 3, `write = 2` | `[1, 3, 0, 0, 12]` |
| 4 | `12` | 2 | Đổi ô 2 và ô 4, `write = 3` | `[1, 3, 12, 0, 0]` |

Thời gian chạy đạt **O(n)** và bộ nhớ phụ chỉ đúng **O(1)**.

## Hai cái bẫy ngôn ngữ rất dễ dính

> **Lỗi hay gặp 1 (vừa duyệt vừa xóa):** bên Python, một số bạn viết `for x in nums: if x == 0: nums.remove(x)` rồi nối số 0 vào cuối. Khi xóa phần tử ngay trong lúc lặp, toàn bộ các phần tử phía sau bị trượt lùi về trước một ô khiến vòng `for` nhảy cóc qua phần tử tiếp theo, nên với `[0, 0, 1]` số `0` thứ hai sẽ bị bỏ sót. Bên C# thì runtime chặn thẳng tay: sửa `List` trong lúc chạy `foreach` sẽ ném `InvalidOperationException: Collection was modified`.

> **Lỗi hay gặp 2 (gán lại biến cục bộ ở Python):** viết `nums = non_zero + zeros` bên trong hàm không hề sửa mảng gốc của người gọi, nó chỉ trỏ tên biến cục bộ `nums` sang một list mới. Muốn sửa trực tiếp nội dung list gốc trong Python, anh em phải gán từng ô `nums[i] = ...` hoặc gán slice `nums[:] = ...`.

## Tối ưu nhỏ ghi điểm trên bàn phỏng vấn

- Khi giải thích code, hãy chủ động phát biểu **bất biến vòng lặp**: *"sau mỗi bước, đoạn `[0, write)` luôn chứa các phần tử khác 0 đúng thứ tự, còn đoạn `[write, read]` chứa toàn số 0"*. Nói được câu này chứng tỏ bạn không đoán mò mà chứng minh được code chắc chắn đúng.
- Nếu người phỏng vấn hỏi: *"Mảng đầu vào hầu như không có số 0 nào, làm sao giảm số lần ghi bộ nhớ thừa?"* Hãy thêm đúng một điều kiện `if (read != write)` trước khi swap! Khi chưa gặp số 0 nào, `read` và `write` luôn bằng nhau nên máy sẽ không phải tự đổi chỗ một phần tử với chính nó.

## Bài tập cùng khuôn: lọc bỏ một giá trị khỏi mảng

Trong game, người chơi muốn vứt sạch toàn bộ món đồ rác có mã `val` ra khỏi kho đồ `nums` tại chỗ. Hãy viết hàm xóa mọi phần tử bằng `val` ngay trên mảng `nums` và trả về số lượng phần tử còn giữ lại `k`. Miễn sao `k` ô đầu tiên chứa đúng các phần tử khác `val`, phần nằm sau vị trí `k` mang giá trị gì không quan trọng.

```text
Đầu vào: nums = [3, 2, 2, 3], val = 3
Đầu ra:  2   (và 2 ô đầu của nums là [2, 2])
```

<details>
<summary>Xem đáp án</summary>

Vẫn là cặp con trỏ `read` và `write` quen thuộc. Thậm chí lần này còn nhẹ hơn Move Zeroes: vì đề không quan tâm phần đuôi sau chỉ số `k`, ta chỉ cần ghi đè `nums[write] = nums[read]` chứ không cần swap. Thời gian O(n), bộ nhớ O(1).

```csharp tab
int RemoveElement(int[] nums, int val)
{
    int write = 0;
    for (int read = 0; read < nums.Length; read++)
    {
        if (nums[read] != val)
        {
            nums[write] = nums[read];
            write++;
        }
    }
    return write;
}
```

```python tab
def remove_element(nums, val):
    write = 0
    for read in range(len(nums)):
        if nums[read] != val:
            nums[write] = nums[read]
            write += 1
    return write
```

</details>
