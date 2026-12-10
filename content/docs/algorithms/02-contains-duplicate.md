---
title: "Contains Duplicate: kiểm tra phần tử trùng trong mảng với HashSet"
description: "Cách phát hiện giá trị trùng lặp trong mảng: so sánh vét cạn O(n²), sắp xếp O(n log n) và HashSet O(n), kèm lưu ý tránh bẫy List.Contains bằng C# và Python."
section: "Mảng và bảng băm"
order: 2
difficulty: "Dễ"
tags: ["contains duplicate", "mảng", "hash set", "phỏng vấn"]
---

Trong các game online có hệ thống giao dịch hoặc kho đồ, mỗi vật phẩm hiếm thường mang một mã định danh (UID) duy nhất. Nếu một ngày server phát hiện trong rương của người chơi có hai thanh kiếm trùng hệt UID, khả năng rất cao vừa xảy ra lỗi nhân bản đồ (item dupe).

Bài toán **Contains Duplicate** chính là phiên bản rút gọn của bước kiểm tra đó: cho một mảng số nguyên `nums`, trả về `true` nếu có ít nhất một giá trị xuất hiện từ hai lần trở lên, và `false` nếu tất cả phần tử đều độc nhất.

```text
Đầu vào: nums = [1, 2, 3, 1]
Đầu ra:  true    (số 1 xuất hiện hai lần)

Đầu vào: nums = [1, 2, 3, 4]
Đầu ra:  false
```

## So sánh nhanh ba hướng tiếp cận

Trước khi cắm đầu viết code, Bill rất thích đặt các phương án lên bàn cân để thấy rõ sự đánh đổi giữa tốc độ và bộ nhớ:

| Cách làm | Thời gian | Bộ nhớ phụ | Khi nào nên chọn |
|---|---|---|---|
| So sánh mọi cặp (2 vòng lặp) | O(n²) | O(1) | Chỉ dùng để mở đầu giải thích ý tưởng |
| Sắp xếp rồi so cặp kề nhau | O(n log n) | O(1) hoặc O(n) | Khi đề siết chặt bộ nhớ, không cho tạo bảng băm |
| Lưu phần tử đã gặp vào HashSet | O(n) | O(n) | Lựa chọn tiêu chuẩn nhanh nhất cho bài này |

Nếu kho đồ có 100.000 món, cách so mọi cặp sẽ phải chạy khoảng 5 tỉ phép so sánh, đủ để làm server khựng lại ngay lập tức. Hãy xem qua bản vét cạn trước để lấy mốc so sánh:

```csharp tab
bool ContainsDuplicate(int[] nums)
{
    for (int i = 0; i < nums.Length; i++)
        for (int j = i + 1; j < nums.Length; j++)
            if (nums[i] == nums[j])
                return true;
    return false;
}
```

```python tab
def contains_duplicate(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False
```

## Dùng HashSet để chốt câu trả lời trong O(n)

Thay vì lấy từng số đem đi so với cả trăm nghìn số phía sau, ta chỉ cần giữ một tập hợp `seen` ghi lại những gì đã đi qua. Gặp số nào mà thấy nó nằm sẵn trong `seen` là báo `true` và thoát luôn, khỏi cần duyệt hết mảng.

Cấu trúc sinh ra đúng cho việc này là `HashSet<T>` trong C# và `set` trong Python. Cả hai đều chạy trên bảng băm nên thao tác kiểm tra tồn tại và thêm mới đều đạt trung bình **O(1)**.

```csharp tab
bool ContainsDuplicate(int[] nums)
{
    var seen = new HashSet<int>();
    foreach (int x in nums)
    {
        if (!seen.Add(x))
            return true;
    }
    return false;
}
```

```python tab
def contains_duplicate(nums):
    seen = set()
    for x in nums:
        if x in seen:
            return True
        seen.add(x)
    return False
```

Mọi người để ý một chi tiết khá gọn bên C# nhé: hàm `HashSet.Add(x)` trả về `bool`. Nếu `x` chưa tồn tại, nó thêm vào và trả `true`; còn nếu `x` đã có sẵn từ trước, nó trả `false`. Nhờ vậy một dòng `if (!seen.Add(x))` gộp luôn cả kiểm tra lẫn thêm mới, đỡ phải tra bảng băm hai lần.

Chạy nhanh qua ví dụ `[1, 2, 3, 1]`:

| Bước | Đang xét | Tập `seen` trước đó | Kết quả |
|---|---|---|---|
| 1 | `1` | `{}` | Chưa có, thêm `1` |
| 2 | `2` | `{1}` | Chưa có, thêm `2` |
| 3 | `3` | `{1, 2}` | Chưa có, thêm `3` |
| 4 | `1` | `{1, 2, 3}` | Đã tồn tại, trả về `true` ngay lập tức |

Độ phức tạp dừng ở **O(n)** thời gian và **O(n)** bộ nhớ.

## Phiên bản viết một dòng: tiện nhưng có đánh đổi

Nhiều anh em quen Python hay C# hiện đại sẽ nghĩ ngay tới cách ném cả mảng vào tập hợp rồi so độ dài:

```csharp tab
bool ContainsDuplicate(int[] nums) => new HashSet<int>(nums).Count != nums.Length;
```

```python tab
def contains_duplicate(nums):
    return len(set(nums)) != len(nums)
```

Code nhìn cực kỳ gọn mắt, nhưng có một điểm trừ nhỏ: nó **không dừng sớm (early exit)**. Giả sử mảng dài một triệu phần tử mà ngay vị trí 0 và vị trí 1 đã trùng nhau rồi, vòng lặp `foreach` ở trên thoát sau đúng 2 bước, còn cách một dòng này vẫn cặm cụi đổ hết một triệu phần tử vào `set` rồi mới so độ dài. Nói được chi tiết này trong buổi phỏng vấn là cộng điểm tinh tế ngay.

> **Lỗi hay gặp:** đổi `HashSet<int>` thành `List<int>` (C#) hoặc `set()` thành `[]` (Python) mà tưởng kết quả hiệu năng vẫn như nhau. Code vẫn chạy ra đúng đáp án, nhưng `List.Contains` và `x in list` là O(n), nên cả hàm âm thầm rơi ngược về **O(n²)**. Chỉ gõ nhầm đúng tên kiểu dữ liệu là mất sạch công sức tối ưu.

## Gợi ý mở rộng khi trao đổi với người phỏng vấn

Nếu người hỏi muốn ép bộ nhớ xuống mức tối thiểu, anh em hãy đề xuất hướng sắp xếp mảng rồi duyệt một lượt kiểm tra `nums[i] == nums[i - 1]`. Lúc đó nhớ hỏi ngược lại một câu rất quan trọng: *"Mình có được phép thay đổi trực tiếp mảng đầu vào không?"* Nếu không được sửa mảng gốc, anh em buộc phải copy ra mảng mới trước khi sort, và lúc đó bộ nhớ lại quay về O(n) chứ không còn là O(1) nữa.

## Bài tập luyện tay

Nâng cấp đề bài lên một chút nhé: trả về `true` nếu tồn tại hai vị trí khác nhau `i` và `j` sao cho `nums[i] == nums[j]` **và** khoảng cách giữa chúng không vượt quá `k` (`|i - j| <= k`). Trong game, tình huống này giống như kiểm tra xem người chơi có spam lại đúng một kỹ năng trong vòng `k` lượt gần nhất hay không.

```text
Đầu vào: nums = [1, 2, 3, 1], k = 3
Đầu ra:  true    (hai số 1 nằm ở vị trí 0 và 3, cách nhau 3)

Đầu vào: nums = [1, 2, 3, 1, 2, 3], k = 2
Đầu ra:  false
```

<details>
<summary>Xem đáp án</summary>

Thay vì dùng `HashSet` chỉ nhớ "đã gặp hay chưa", ta nâng cấp sang `Dictionary` / `dict` để nhớ **vị trí xuất hiện gần nhất** của mỗi giá trị. Khi gặp lại giá trị đó ở vị trí `i`, chỉ cần lấy `i - lastIndex[x]` so với `k`. Thời gian O(n), bộ nhớ O(n).

```csharp tab
bool ContainsNearbyDuplicate(int[] nums, int k)
{
    var lastIndex = new Dictionary<int, int>();
    for (int i = 0; i < nums.Length; i++)
    {
        if (lastIndex.TryGetValue(nums[i], out int j) && i - j <= k)
            return true;
        lastIndex[nums[i]] = i;
    }
    return false;
}
```

```python tab
def contains_nearby_duplicate(nums, k):
    last_index = {}
    for i, x in enumerate(nums):
        if x in last_index and i - last_index[x] <= k:
            return True
        last_index[x] = i
    return False
```

</details>
