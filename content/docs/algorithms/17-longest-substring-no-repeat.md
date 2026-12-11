---
title: "Longest Substring Without Repeating Characters: kỹ thuật cửa sổ trượt (Sliding Window)"
description: "Tìm chuỗi con liên tiếp dài nhất không lặp ký tự: hiểu trực quan kỹ thuật cửa sổ trượt (Sliding Window) kết hợp Hash Map đạt O(n), tránh bẫy chuỗi 'abba' bằng C# và Python."
section: "Chuỗi"
order: 17
difficulty: "Trung bình"
tags: ["chuỗi", "sliding window", "cửa sổ trượt", "hash map", "phỏng vấn"]
---

Trong nhiều game hành động hoặc đối kháng, hệ thống thường thưởng điểm phong cách cho những chuỗi combo đa dạng: mỗi chiêu thức được ghi lại bằng một ký tự trong nhật ký trận đấu, và ta cần tìm đoạn chiêu thức **liên tiếp** dài nhất không dùng trùng bất kỳ chiêu nào.

Đó chính là bài toán kinh điển trên LeetCode: cho chuỗi `s`, trả về độ dài của chuỗi con liên tiếp (substring) dài nhất mà không có ký tự nào xuất hiện quá một lần.

```text
Đầu vào: s = "abcabcbb"
Đầu ra:  3   (chuỗi "abc")

Đầu vào: s = "pwwkew"
Đầu ra:  3   (chuỗi "wke"; chú ý "pwke" bị nhảy cóc nên không phải chuỗi con liên tiếp)
```

## Thử mọi điểm bắt đầu: Chạy đúng nhưng làm thừa rất nhiều

Nếu chưa quen mẫu Sliding Window, ta thường đặt hai vòng lặp lồng nhau: cố định vị trí bắt đầu `i`, rồi kéo `j` sang phải, bỏ từng ký tự vào một tập `seen`, hễ gặp ký tự trùng thì dừng và chuyển sang `i + 1`.

```csharp tab
int LongestUnique(string s)
{
    int best = 0;
    for (int i = 0; i < s.Length; i++)
    {
        var seen = new HashSet<char>();
        for (int j = i; j < s.Length && seen.Add(s[j]); j++)
            best = Math.Max(best, j - i + 1);
    }
    return best;
}

Console.WriteLine(LongestUnique("abcabcbb")); // 3
```

```python tab
def longest_unique(s):
    best = 0
    for i in range(len(s)):
        seen = set()
        for j in range(i, len(s)):
            if s[j] in seen:
                break
            seen.add(s[j])
            best = max(best, j - i + 1)
    return best

print(longest_unique("abcabcbb"))  # 3
```

Trong C#, `HashSet.Add` rất tiện vì nó trả về `false` nếu phần tử đã có sẵn, dùng làm điều kiện dừng ngay trong vòng `for`. Tuy vậy, cách này mất **O(n^2)** thời gian và **O(k)** bộ nhớ (với `k` là số lượng ký tự khác nhau).

Thử để ý xem ta đang lãng phí ở đâu: giả sử đoạn từ vị trí `0` tới `4` hoàn toàn không trùng, tới vị trí `5` mới bị trùng với vị trí `2`. Cách vét cạn sẽ xóa sạch tập `seen`, quay về vị trí `1` rồi quét lại từ đầu, trong khi đoạn từ `3` tới `5` vốn đã sạch bóng ký tự trùng rồi!

## Trực giác cửa sổ trượt (Sliding Window)

Hãy hình dung một khung cửa sổ đàn hồi `[left, right]` trượt dọc theo chuỗi `s`, luôn giữ đúng một nguyên tắc bất biến: **bên trong khung không bao giờ có ký tự lặp**.

- Mỗi nhịp, bạn kéo mép phải `right` mở rộng thêm một ký tự `c`.
- Dùng một bảng băm `last` ghi nhớ vị trí xuất hiện gần nhất của từng ký tự.
- Nếu `c` đã từng xuất hiện trước đó **và nằm ngay bên trong khung hiện tại**, bạn không cần nhích `left` từng bước một mà nhảy thẳng `left` tới vị trí ngay sau lần xuất hiện cũ (`prev + 1`).

```csharp tab
int LongestUnique(string s)
{
    var last = new Dictionary<char, int>(); // ký tự -> vị trí gần nhất
    int left = 0, best = 0;
    for (int right = 0; right < s.Length; right++)
    {
        char c = s[right];
        if (last.TryGetValue(c, out int prev) && prev >= left)
            left = prev + 1;
        last[c] = right;
        best = Math.Max(best, right - left + 1);
    }
    return best;
}

Console.WriteLine(LongestUnique("abcabcbb")); // 3
Console.WriteLine(LongestUnique("pwwkew"));   // 3
Console.WriteLine(LongestUnique("abba"));     // 2
```

```python tab
def longest_unique(s):
    last = {}  # ký tự -> vị trí gần nhất
    left = best = 0
    for right, c in enumerate(s):
        if c in last and last[c] >= left:
            left = last[c] + 1
        last[c] = right
        best = max(best, right - left + 1)
    return best

print(longest_unique("abcabcbb"))  # 3
print(longest_unique("pwwkew"))    # 3
print(longest_unique("abba"))      # 2
```

Mình chạy tay qua chuỗi `"pwwkew"` để nhìn rõ khung cửa sổ co giãn ra sao:

| right | Ký tự | Vị trí cũ | left sau bước | Khung hiện tại | best |
|---|---|---|---|---|---|
| 0 | p | chưa có | 0 | p | 1 |
| 1 | w | chưa có | 0 | pw | 2 |
| 2 | w | 1 | 2 | w | 2 |
| 3 | k | chưa có | 2 | wk | 2 |
| 4 | e | chưa có | 2 | wke | 3 |
| 5 | w | 2 | 3 | kew | 3 |

Vì `right` chỉ đi tới một lần từ đầu đến cuối và `left` chỉ tiến chứ không bao giờ lùi, toàn bộ thuật toán chạy gọn trong **O(n)** thời gian và **O(k)** bộ nhớ.

> **Cạm bẫy kinh điển mang tên `"abba"`:** Rất nhiều bạn quên điều kiện `prev >= left` (tức `last[c] >= left`). Hãy xem chuyện gì xảy ra với chuỗi `"abba"`: khi gặp chữ `b` thứ hai ở chỉ số `2`, `left` nhảy lên `2`. Tới chỉ số `3`, bạn gặp lại chữ `a` vốn nằm ở chỉ số `0` (đã trôi ra ngoài khung từ lâu). Nếu không kiểm tra `prev >= left`, lệnh `left = 0 + 1` sẽ kéo ngược `left` về `1`, vô tình ôm lại cả hai chữ `b` vào khung `"bba"` và trả sai thành `3` thay vì `2`!

## Điểm cộng khi trình bày trong phỏng vấn

- Trước khi code các bài Sliding Window, hãy nói rõ câu điều kiện bất biến: "Trong đoạn `[left, right]` luôn không có ký tự lặp". Từ đó tự giải thích khi nào kéo `right` và khi nào đẩy `left`.
- Hỏi thêm người phỏng vấn về tập ký tự đầu vào: nếu chuỗi chỉ chứa chữ cái thường `a` tới `z` hoặc bảng mã ASCII (128 ký tự), bạn có thể thay `Dictionary` bằng mảng cố định `int[128]` khởi tạo `-1` để tra cứu cực nhanh và không tốn chi phí băm.

## Bài tập luyện tay: Tối đa 2 loại ký tự

Tìm độ dài chuỗi con liên tiếp dài nhất chứa **tối đa 2** loại ký tự khác nhau. Ví dụ với `"eceba"`, đáp án là `3` (tương ứng chuỗi `"ece"`).

<details>
<summary>Xem đáp án gợi ý</summary>

Dùng bảng băm đếm số lần xuất hiện của từng ký tự đang nằm trong cửa sổ. Mỗi khi số loại ký tự (`count.Count` hay `len(count)`) vượt quá `2`, ta thu hẹp `left` dần sang phải và giảm bộ đếm cho tới khi chỉ còn lại tối đa `2` loại.

```csharp tab
int LongestTwoKinds(string s)
{
    var count = new Dictionary<char, int>();
    int left = 0, best = 0;
    for (int right = 0; right < s.Length; right++)
    {
        count[s[right]] = count.GetValueOrDefault(s[right]) + 1;
        while (count.Count > 2)
        {
            char gone = s[left++];
            if (--count[gone] == 0) count.Remove(gone);
        }
        best = Math.Max(best, right - left + 1);
    }
    return best;
}

Console.WriteLine(LongestTwoKinds("eceba")); // 3
```

```python tab
def longest_two_kinds(s):
    count = {}
    left = best = 0
    for right, c in enumerate(s):
        count[c] = count.get(c, 0) + 1
        while len(count) > 2:
            gone = s[left]
            left += 1
            count[gone] -= 1
            if count[gone] == 0:
                del count[gone]
        best = max(best, right - left + 1)
    return best

print(longest_two_kinds("eceba"))  # 3
```

</details>
