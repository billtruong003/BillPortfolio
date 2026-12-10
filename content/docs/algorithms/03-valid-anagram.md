---
title: "Valid Anagram: kiểm tra hai chuỗi hoán vị bằng đếm tần suất"
description: "Cách giải Valid Anagram trong phỏng vấn: so sánh sắp xếp O(n log n) với mảng đếm 26 ký tự O(n), xử lý bẫy Unicode và cài đặt bằng C# và Python."
section: "Chuỗi"
order: 3
difficulty: "Dễ"
tags: ["valid anagram", "chuỗi", "đếm ký tự", "phỏng vấn"]
---

Anh em nào hay chơi mấy game xếp chữ tiếng Anh chắc quen cảnh này: màn chơi phát cho một rổ các ô chữ cái, và khi bạn nộp một từ lên, hệ thống phải kiểm tra xem từ đó có dùng đúng bộ chữ cái vừa phát hay không, không thừa, không thiếu, chỉ được phép xáo trộn vị trí.

Đó chính xác là bài toán **Valid Anagram**. Cho hai chuỗi `s` và `t` gồm các chữ cái thường từ `a` đến `z`. Trả về `true` nếu `t` là hoán vị chữ cái (anagram) của `s`, ngược lại trả về `false`.

```text
Đầu vào: s = "anagram", t = "nagaram"
Đầu ra:  true

Đầu vào: s = "rat", t = "car"
Đầu ra:  false
```

Trước khi làm bất kỳ chuyện gì phức tạp, có một kiểm tra miễn phí anh em luôn nên đặt ngay dòng đầu tiên: **nếu `s` và `t` khác độ dài, trả về `false` luôn**. Hai chuỗi khác số lượng ký tự thì chắc chắn không thể nào là anagram của nhau được.

## Hướng trực diện: sắp xếp cả hai rồi so sánh

Nếu hai chuỗi sở hữu cùng một bộ chữ cái với số lượng y hệt nhau, thì sau khi sắp xếp lại theo thứ tự bảng chữ cái, chúng bắt buộc phải giống nhau từng ký tự. Ví dụ `"rat"` và `"tar"` sau khi sort đều ra `"art"`.

```csharp tab
bool IsAnagram(string s, string t)
{
    if (s.Length != t.Length) return false;
    char[] a = s.ToCharArray();
    char[] b = t.ToCharArray();
    Array.Sort(a);
    Array.Sort(b);
    return new string(a) == new string(b);
}
```

```python tab
def is_anagram(s, t):
    if len(s) != len(t):
        return False
    return sorted(s) == sorted(t)
```

Code cực kỳ ngắn, đọc phát hiểu ngay. Nhưng nhìn kỹ lại thì ta đang làm hơi thừa việc: đề bài chỉ quan tâm **mỗi chữ cái xuất hiện mấy lần**, chứ chẳng hề yêu cầu xếp chúng theo thứ tự A đến Z. Thao tác sắp xếp kéo độ phức tạp thời gian lên **O(n log n)** và tốn **O(n)** bộ nhớ cho các bản sao ký tự.

## Tối ưu xuống O(n): mảng đếm 26 ô

Đã nói tới "mỗi chữ cái xuất hiện mấy lần", thì cách tự nhiên nhất là đếm thẳng luôn. Vì đề đã giới hạn chỉ dùng 26 chữ thường tiếng Anh (`a` đến `z`), ta chỉ cần một mảng cố định 26 số nguyên `counts`, ban đầu toàn số 0.

Cách ánh xạ rất quen thuộc trong C# và Python: lấy mã ký tự trừ đi mã của `'a'`. Chữ `'a'` rơi vào ô `0`, `'b'` vào ô `1`, kéo dài tới `'z'` ở ô `25`.

Mẹo làm cho vòng lặp gọn hơn nữa là ta **duyệt song song cả `s` và `t` trong cùng một lượt**: ký tự bên `s` thì cộng `1`, ký tự bên `t` thì trừ `1`. Nếu hai chuỗi thật sự là anagram, mọi lượt cộng và trừ sẽ tự triệt tiêu nhau, kết thúc vòng lặp cả 26 ô phải về đúng số `0`.

```csharp tab
bool IsAnagram(string s, string t)
{
    if (s.Length != t.Length) return false;
    var counts = new int[26];
    for (int i = 0; i < s.Length; i++)
    {
        counts[s[i] - 'a']++;
        counts[t[i] - 'a']--;
    }
    foreach (int c in counts)
        if (c != 0) return false;
    return true;
}
```

```python tab
def is_anagram(s, t):
    if len(s) != len(t):
        return False
    counts = [0] * 26
    for a, b in zip(s, t):
        counts[ord(a) - ord("a")] += 1
        counts[ord(b) - ord("a")] -= 1
    return all(c == 0 for c in counts)
```

Thử chạy tay với `s = "rat"` và `t = "tar"` (bảng bên dưới chỉ ghi những ô khác 0 cho dễ theo dõi):

| Bước | Chữ từ `s` (+1) | Chữ từ `t` (-1) | Trạng thái mảng `counts` |
|---|---|---|---|
| 1 | `r` | `t` | `r: 1, t: -1` |
| 2 | `a` | `a` | `r: 1, t: -1` (`a` vừa +1 vừa -1 nên bằng 0) |
| 3 | `t` | `r` | Toàn bộ 26 ô đều bằng `0` |

Kết quả trả về `true`. Độ phức tạp lúc này đẹp hơn hẳn: thời gian **O(n)** và bộ nhớ phụ là **O(1)**, bởi vì kích thước mảng `26` là hằng số cố định dù chuỗi có dài tới vài triệu ký tự.

Riêng với Python, thư viện chuẩn có sẵn `collections.Counter` cho phép anh em viết gọn trong một dòng `Counter(s) == Counter(t)`. Khi làm tool thực tế cứ dùng `Counter` cho sướng tay, còn lúc đi phỏng vấn thì vẫn nên nắm cách tự viết mảng đếm để chứng minh mình hiểu bản chất bên dưới.

## Khi nào mảng 26 ô bị gãy?

> **Lỗi hay gặp:** đem công thức `c - 'a'` đi dùng khi chuỗi đầu vào có chứa chữ in hoa, khoảng trắng hoặc ký tự tiếng Việt có dấu. Chữ `'A'` có mã ASCII nhỏ hơn `'a'` nên cho ra chỉ số âm, còn chữ `'ă'` hay `'đ'` thì vọt xa quá con số 25, khiến C# văng `IndexOutOfRangeException` còn Python báo `IndexError`.

Đây cũng chính là câu hỏi follow-up rất hay gặp trên bàn phỏng vấn: *"Nếu chuỗi chứa ký tự Unicode bất kỳ (emoji, tiếng Việt, tiếng Nhật...) thì sao?"*

Câu trả lời rất nhẹ nhàng: thay mảng 26 ô bằng `Dictionary<char, int>` (C#) hoặc `dict` (Python). Lúc đó thời gian vẫn giữ nguyên **O(n)**, còn bộ nhớ phụ là **O(k)** với `k` là số lượng ký tự phân biệt xuất hiện trong chuỗi.

## Bài tập áp dụng: kiểm tra đủ nguyên liệu chế đồ

Trong hệ thống crafting của game, mỗi loại nguyên liệu được đại diện bằng một chữ cái thường từ `a` đến `z`. Bạn có chuỗi `recipe` (công thức cần chế) và chuỗi `bag` (nguyên liệu đang có trong túi). Hãy trả về `true` nếu trong túi có đủ nguyên liệu để chế đúng công thức đó (mỗi nguyên liệu trong túi chỉ dùng được một lần).

```text
Đầu vào: recipe = "aab", bag = "baa"
Đầu ra:  true

Đầu vào: recipe = "aa", bag = "ab"
Đầu ra:  false
```

<details>
<summary>Xem đáp án</summary>

Đếm số lượng từng nguyên liệu có trong `bag` trước, sau đó đi qua từng ký tự của `recipe` và trừ dần. Hễ ô nào bị tụt xuống âm là biết ngay thiếu nguyên liệu và trả `false` sớm. Thời gian O(n + m) với n, m là độ dài hai chuỗi; bộ nhớ O(1).

```csharp tab
bool CanCraft(string recipe, string bag)
{
    var counts = new int[26];
    foreach (char c in bag) counts[c - 'a']++;
    foreach (char c in recipe)
    {
        counts[c - 'a']--;
        if (counts[c - 'a'] < 0) return false;
    }
    return true;
}
```

```python tab
def can_craft(recipe, bag):
    counts = [0] * 26
    for c in bag:
        counts[ord(c) - ord("a")] += 1
    for c in recipe:
        idx = ord(c) - ord("a")
        counts[idx] -= 1
        if counts[idx] < 0:
            return False
    return True
```

</details>
