---
title: "Valid Parentheses: kiểm tra ngoặc đóng mở hợp lệ bằng Stack"
description: "Giải bài Valid Parentheses với Stack (LIFO): lý do xóa cặp lặp chậm O(n²), cách tối ưu O(n), tránh lỗi pop stack rỗng và biến thể độ sâu ngoặc bằng C# và Python."
section: "Chuỗi"
order: 4
difficulty: "Dễ"
tags: ["valid parentheses", "chuỗi", "stack", "phỏng vấn"]
---

Mỗi khi anh em gõ thiếu một dấu `}` trong C# hay đóng nhầm `]` thành `)` trong JSON, trình soạn thảo lập tức gạch chân báo lỗi đỏ chót trước cả khi bấm chạy. Đằng sau tính năng kiểm tra cú pháp đó là một trong những ứng dụng kinh điển nhất của cấu trúc **Stack (ngăn xếp)**.

Bài toán **Valid Parentheses** yêu cầu kiểm tra một chuỗi `s` chỉ gồm sáu ký tự `(`, `)`, `[`, `]`, `{`, `}`. Chuỗi được xem là hợp lệ khi đáp ứng hai điều kiện: mỗi ngoặc mở phải khớp đúng loại ngoặc đóng của nó, và ngoặc nào mở sau thì bắt buộc phải đóng trước.

```text
Đầu vào: s = "()[]{}"   -> true
Đầu vào: s = "{[]}"     -> true
Đầu vào: s = "(]"       -> false  (sai loại ngoặc)
Đầu vào: s = "([)]"     -> false  (đóng chéo thứ tự)
```

Một mẹo nhỏ giúp loại nhanh nhiều test case ngay từ cổng: nếu độ dài chuỗi là **số lẻ**, chắc chắn trả về `false`, vì ngoặc hợp lệ luôn đi theo từng cặp.

## Ý tưởng ngây thơ: cứ thấy cặp dính liền thì xóa

Nếu một chuỗi ngoặc hợp lệ, thế nào bên trong nó cũng phải chứa ít nhất một cặp đóng mở nằm sát rạt nhau: `()`, `[]`, hoặc `{}`. Gỡ cặp đó ra, hai nửa còn lại chập vào nhau và vẫn tạo thành một chuỗi hợp lệ mới. Cứ lặp lại việc gỡ cặp cho tới khi không còn cặp nào dính liền nữa: nếu chuỗi rỗng hoàn toàn thì hợp lệ, ngược lại là sai.

```csharp tab
bool IsValid(string s)
{
    while (s.Contains("()") || s.Contains("[]") || s.Contains("{}"))
        s = s.Replace("()", "").Replace("[]", "").Replace("{}", "");
    return s.Length == 0;
}
```

```python tab
def is_valid(s):
    while "()" in s or "[]" in s or "{}" in s:
        s = s.replace("()", "").replace("[]", "").replace("{}", "")
    return len(s) == 0
```

Cách này trông khá khéo, nhưng hiệu năng lại yếu: độ phức tạp thời gian rơi vào **O(n²)**. Hãy thử với trường hợp xấu nhất là chuỗi lồng sâu `((((....))))`. Mỗi lượt vòng `while` chỉ xóa được đúng một cặp ở chính giữa, trong khi mỗi lần gọi `Replace` lại phải quét toàn bộ chuỗi và cấp phát một chuỗi mới (vì `string` trong cả C# lẫn Python đều bất biến).

## Vì sao Stack khớp bài này như in?

Quay lại quy luật cốt lõi của đề bài: **"ngoặc nào mở sau cùng phải được đóng đầu tiên"**. Trong khoa học máy tính, cơ chế vào sau ra trước (LIFO, Last In First Out) chính là định nghĩa của **Stack**, giống y như chồng đĩa rửa bát ở nhà, bạn đặt cái nào lên trên cùng thì lát nữa phải nhấc cái đó ra trước.

Quy trình duyệt chuỗi từ trái sang phải lúc này cực kỳ thẳng thắn:

1. Gặp ngoặc mở (`(`, `[`, `{`): đẩy thẳng vào stack để "nhớ" là nó đang chờ được đóng.
2. Gặp ngoặc đóng (`)`, `]`, `}`): lấy phần tử trên đỉnh stack ra kiểm tra. Nếu stack đang rỗng (tức là đóng thừa) hoặc ngoặc lấy ra không cùng cặp với ngoặc đóng hiện tại, trả về `false` ngay.
3. Đi hết chuỗi: kiểm tra stack có **rỗng hoàn toàn** không. Nếu vẫn còn sót phần tử tức là có ngoặc mở bị bỏ quên chưa đóng.

```csharp tab
bool IsValid(string s)
{
    if (s.Length % 2 != 0) return false;
    var pairs = new Dictionary<char, char> { [')'] = '(', [']'] = '[', ['}'] = '{' };
    var stack = new Stack<char>();
    foreach (char c in s)
    {
        if (pairs.TryGetValue(c, out char open))
        {
            if (stack.Count == 0 || stack.Pop() != open)
                return false;
        }
        else
        {
            stack.Push(c);
        }
    }
    return stack.Count == 0;
}
```

```python tab
def is_valid(s):
    if len(s) % 2 != 0:
        return False
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c in pairs:
            if not stack or stack.pop() != pairs[c]:
                return False
        else:
            stack.append(c)
    return not stack
```

Bên Python không cần import lớp Stack riêng, kiểu `list` dựng sẵn với `append()` và `pop()` ở cuối mảng đã là một stack chạy O(1) rồi.

Mình cùng theo dõi stack biến đổi ra sao với chuỗi `"{[]}"`:

| Bước | Ký tự | Xử lý | Stack sau bước |
|---|---|---|---|
| 1 | `{` | Ngoặc mở, đẩy vào | `{` |
| 2 | `[` | Ngoặc mở, đẩy vào | `{ [` |
| 3 | `]` | Ngoặc đóng, pop ra `[`, khớp cặp | `{` |
| 4 | `}` | Ngoặc đóng, pop ra `{`, khớp cặp | Rỗng |

Hết vòng lặp, stack rỗng tinh tươm nên trả về `true`. Ngược lại với `"([)]"`, đến ký tự `)` ở bước 3, đỉnh stack đang là `[` chứ không phải `(`, hàm lập tức cắt ngang và trả về `false`.

Mỗi ký tự được đẩy vào stack tối đa một lần và lấy ra tối đa một lần, nên thời gian chạy chỉ là **O(n)**. Bộ nhớ phụ là **O(n)** trong trường hợp tệ nhất khi cả chuỗi toàn là ngoặc mở kiểu `"((((("`.

## Hai chỗ dễ dính lỗi runtime nhất

> **Lỗi hay gặp:** gọi thẳng `stack.Pop()` mà quên kiểm tra xem stack có đang rỗng hay không. Chỉ cần gặp chuỗi đầu vào là `")"` hoặc `"())"`, C# lập tức ném `InvalidOperationException: Stack empty`, còn Python báo `IndexError: pop from empty list`. Lỗi thứ hai là quên kiểm tra `stack.Count == 0` ở dòng `return` cuối cùng: chuỗi `"(("` sẽ chạy mượt qua hết vòng `foreach` rồi trả `true` sai bét.

## Một câu hỏi phụ rất hay gặp lúc phỏng vấn

Giả sử người phỏng vấn hỏi tiếp: *"Nếu đề bài chỉ có duy nhất một loại ngoặc `(` và `)` thôi, anh có cách nào giảm bộ nhớ xuống O(1) không?"*

Câu trả lời là **có**. Khi chỉ có một loại ngoặc, bạn không cần nhớ "ngoặc mở gần nhất thuộc loại nào", chỉ cần nhớ **số lượng ngoặc đang mở** bằng một biến đếm `openCount`. Gặp `(` thì tăng 1, gặp `)` thì giảm 1; hễ `openCount` bị âm ở bất kỳ thời điểm nào là sai, và kết thúc chuỗi thì `openCount` phải bằng 0. Nói ra được điểm này cho thấy anh em thực sự hiểu vì sao ta phải dùng tới Stack khi có nhiều loại ngoặc.

## Thử sức với biến thể

Cho một chuỗi chỉ gồm `(` và `)` và đảm bảo đã hợp lệ. Hãy tìm **độ sâu lồng nhau lớn nhất** của các cặp ngoặc. Nếu liên tưởng sang làm game, hãy nghĩ tới một chuỗi combo lồng nhiều tầng, mỗi tầng lồng sâu hơn lại nhân thêm hệ số điểm.

```text
Đầu vào: s = "(()(()))"
Đầu ra:  3

Đầu vào: s = "()()"
Đầu ra:  1
```

<details>
<summary>Xem đáp án</summary>

Áp dụng đúng mẹo biến đếm cho một loại ngoặc vừa bàn ở trên: tăng `depth` khi gặp `(` và cập nhật kỷ lục `best`, giảm `depth` khi gặp `)`. Thời gian O(n), bộ nhớ O(1).

```csharp tab
int MaxDepth(string s)
{
    int depth = 0, best = 0;
    foreach (char c in s)
    {
        if (c == '(')
        {
            depth++;
            best = Math.Max(best, depth);
        }
        else
        {
            depth--;
        }
    }
    return best;
}
```

```python tab
def max_depth(s):
    depth = best = 0
    for c in s:
        if c == "(":
            depth += 1
            best = max(best, depth)
        else:
            depth -= 1
    return best
```

</details>
