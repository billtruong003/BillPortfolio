---
title: "Valid Palindrome: kiểm tra chuỗi đối xứng bằng kỹ thuật hai con trỏ"
description: "Giải Valid Palindrome không tốn thêm bộ nhớ O(1) với kỹ thuật hai con trỏ (Two Pointers), phân tích bẫy tràn chỉ số khi bỏ qua dấu câu bằng C# và Python."
section: "Chuỗi"
order: 5
difficulty: "Dễ"
tags: ["valid palindrome", "chuỗi", "hai con trỏ", "two pointers", "phỏng vấn"]
---

Giả sử trong game có một danh hiệu ẩn tên là "Gương soi", tự động mở khóa khi người chơi đặt tên nhân vật đọc xuôi hay đọc ngược đều giống hệt nhau (ví dụ `"Race, car"` hay `"A man, a plan, a canal: Panama"`). Tất nhiên tên nhân vật ngoài thực tế hay kèm dấu cách, dấu phẩy hoặc viết hoa tùy hứng, nên ta phải bỏ qua toàn bộ ký tự đặc biệt và không phân biệt hoa thường.

Đó chính là đề bài **Valid Palindrome**: cho chuỗi `s`, chỉ giữ lại chữ cái và chữ số, đưa hết về chữ thường, rồi trả về `true` nếu phần còn lại đối xứng.

```text
Đầu vào: s = "A man, a plan, a canal: Panama"
Đầu ra:  true    (sau khi lọc còn "amanaplanacanalpanama")

Đầu vào: s = "race a car"
Đầu ra:  false   ("raceacar" đọc ngược lại thành "racaecar")
```

## Cách làm nhanh gọn nhất: lọc sạch rồi lật ngược

Phản xạ đầu tiên của hầu hết mọi người sẽ là dọn sạch chuỗi trước: nhặt những ký tự là chữ hoặc số, đổi sang chữ thường, bỏ vào một danh sách mới rồi so đối xứng (hoặc đảo ngược chuỗi trong Python rồi so `==`).

```csharp tab
bool IsPalindrome(string s)
{
    var clean = new List<char>();
    foreach (char c in s)
        if (char.IsLetterOrDigit(c))
            clean.Add(char.ToLower(c));
    for (int i = 0; i < clean.Count / 2; i++)
        if (clean[i] != clean[clean.Count - 1 - i])
            return false;
    return true;
}
```

```python tab
def is_palindrome(s):
    clean = [c.lower() for c in s if c.isalnum()]
    return clean == clean[::-1]
```

Cách này chạy trong **O(n)** thời gian, nhìn rất thoáng và cực dễ bảo trì. Nếu đang viết code sản phẩm bình thường mà chuỗi đầu vào ngắn, cách này đã hoàn toàn ổn. Nhưng trong phòng phỏng vấn, sau khi thấy giải pháp này, người hỏi gần như luôn đẩy thêm một nấc: *"Tốc độ O(n) ngon rồi, nhưng bạn đang cấp phát thêm O(n) bộ nhớ cho danh sách `clean` (bên Python còn thêm cả bản đảo ngược `clean[::-1]`). Làm sao giải mà chỉ tốn O(1) bộ nhớ phụ?"*

## Kỹ thuật hai con trỏ (Two Pointers): đọc thẳng trên chuỗi gốc

Thay vì chép chuỗi ra một nơi mới, ta dùng hai biến chỉ số `left` đứng ở đầu chuỗi (`0`) và `right` đứng ở cuối chuỗi (`Length - 1`), rồi cho cả hai bước dần vào giữa để đối chiếu từng cặp ký tự với nhau.

Ở mỗi lượt của vòng lặp `while (left < right)`, chỉ có ba tình huống xảy ra:

- Nếu `s[left]` là dấu câu hay khoảng trắng: bỏ qua nó, nhích `left` lên 1 bước rồi sang lượt mới.
- Nếu `s[right]` là dấu câu hay khoảng trắng: bỏ qua nó, lùi `right` về 1 bước rồi sang lượt mới.
- Khi cả hai đều đang trỏ vào chữ cái hoặc chữ số hợp lệ: đổi về chữ thường rồi so sánh. Khác nhau thì trả `false` lập tức; giống nhau thì cả `left` và `right` cùng tiến thêm một bước vào tâm.

Khi `left` chạm hoặc vượt `right` mà chưa bắt gặp cặp nào lệch nhau, ta chắc chắn chuỗi đối xứng.

```csharp tab
bool IsPalindrome(string s)
{
    int left = 0, right = s.Length - 1;
    while (left < right)
    {
        if (!char.IsLetterOrDigit(s[left])) { left++; continue; }
        if (!char.IsLetterOrDigit(s[right])) { right--; continue; }
        if (char.ToLower(s[left]) != char.ToLower(s[right]))
            return false;
        left++;
        right--;
    }
    return true;
}
```

```python tab
def is_palindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if not s[left].isalnum():
            left += 1
            continue
        if not s[right].isalnum():
            right -= 1
            continue
        if s[left].lower() != s[right].lower():
            return False
        left += 1
        right -= 1
    return True
```

Thử soi từng bước với chuỗi `"Race, car"` (chỉ số từ 0 đến 8 gồm `R a c e , [space] c a r`):

| Bước | `left` | `right` | So sánh | Hành động |
|---|---|---|---|---|
| 1 | `0` (`R`) | `8` (`r`) | `r == r` | Khớp, `left = 1`, `right = 7` |
| 2 | `1` (`a`) | `7` (`a`) | `a == a` | Khớp, `left = 2`, `right = 6` |
| 3 | `2` (`c`) | `6` (`c`) | `c == c` | Khớp, `left = 3`, `right = 5` |
| 4 | `3` (`e`) | `5` (dấu cách) | Bỏ qua | Lùi `right = 4` |
| 5 | `3` (`e`) | `4` (`,`) | Bỏ qua | Lùi `right = 3` |
| 6 | `3` | `3` | Dừng | `left < right` sai, trả về `true` |

Mỗi ký tự trong chuỗi được đi qua tối đa một lần nên thời gian vẫn là **O(n)**, còn bộ nhớ phụ tụt sạch xuống **O(1)** vì ta chỉ giữ đúng hai biến số nguyên `left` và `right`.

## Cẩn thận bẫy tràn chỉ số khi dùng vòng lặp con

> **Lỗi hay gặp:** nhiều bạn không dùng `if ... continue` mà thích viết hai vòng `while` lồng bên trong để nhảy qua toàn bộ dấu câu một lúc, kiểu `while (!char.IsLetterOrDigit(s[left])) left++;`. Nếu gặp chuỗi toàn dấu câu như `",,,"`, `left` sẽ lao thẳng ra ngoài biên mảng và làm chương trình sập với `IndexOutOfRangeException` (C#) hoặc `IndexError` (Python). Nếu viết vòng `while` con, anh em **bắt buộc** phải kẹp thêm điều kiện `left < right` vào trong đó. Cách dùng `continue` ở trên vừa ngắn vừa miễn nhiễm hoàn toàn với lỗi này.

## Lưu ý nhỏ trước khi chốt bài

- Luôn hỏi lại người phỏng vấn định nghĩa "chữ cái": chỉ tính bảng chữ cái tiếng Anh ASCII hay cả Unicode? Hai hàm `char.IsLetterOrDigit` (C#) và `str.isalnum` (Python) đều tính cả chữ có dấu như `ă`, `đ`. Nếu đề yêu cầu chỉ giữ ASCII, ta cần viết hàm kiểm tra phạm vi `'a'..'z'`, `'A'..'Z'`, `'0'..'9'` riêng.
- Nhớ giữ lại hình ảnh "hai con trỏ tiến từ hai đầu vào giữa" trong đầu nhé. Đây là một khuôn mẫu cực kỳ đa năng, lát nữa anh em sẽ còn gặp lại nó ở hàng loạt bài mảng đã sắp xếp, đảo ngược chuỗi hay tính lượng nước đọng (Container With Most Water).

## Bài tập nâng cao: được quyền xóa tối đa một ký tự

Cho chuỗi `s` chỉ gồm chữ cái thường. Bạn được phép xóa **nhiều nhất một** ký tự bất kỳ. Hãy kiểm tra xem chuỗi còn lại có thể trở thành palindrome hay không.

```text
Đầu vào: s = "abca"
Đầu ra:  true    (xóa 'c' hoặc 'b' đều thành chuỗi đối xứng)

Đầu vào: s = "abc"
Đầu ra:  false
```

<details>
<summary>Xem đáp án</summary>

Cứ cho hai con trỏ chạy từ hai đầu vào như bình thường. Ngay tại cặp đầu tiên bị lệch (`s[left] != s[right]`), bạn chỉ còn đúng một quyền "cứu vãn": hoặc là bỏ ký tự bên trái để kiểm tra đoạn `[left + 1, right]`, hoặc là bỏ ký tự bên phải để kiểm tra đoạn `[left, right - 1]`. Nếu một trong hai đoạn con đó đối xứng thì trả `true`. Thời gian O(n), bộ nhớ O(1).

```csharp tab
bool IsRangePalindrome(string s, int left, int right)
{
    while (left < right)
    {
        if (s[left] != s[right]) return false;
        left++;
        right--;
    }
    return true;
}

bool ValidPalindromeRemoveOne(string s)
{
    int left = 0, right = s.Length - 1;
    while (left < right)
    {
        if (s[left] != s[right])
            return IsRangePalindrome(s, left + 1, right) || IsRangePalindrome(s, left, right - 1);
        left++;
        right--;
    }
    return true;
}
```

```python tab
def is_range_palindrome(s, left, right):
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True


def valid_palindrome_remove_one(s):
    left, right = 0, len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return is_range_palindrome(s, left + 1, right) or is_range_palindrome(s, left, right - 1)
        left += 1
        right -= 1
    return True
```

</details>
