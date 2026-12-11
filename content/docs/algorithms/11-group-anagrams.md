---
title: "Group Anagrams: gom nhóm các chuỗi anagram bằng chữ ký Hash Map"
description: "Giải bài phỏng vấn Group Anagrams: từ so sánh từng nhóm O(n² · k log k) tới dùng Dictionary với key sắp xếp O(n · k log k) và key đếm ký tự O(n · k) bằng C# và Python."
section: "Mảng và bảng băm"
order: 11
difficulty: "Trung bình"
tags: ["group anagrams", "chuỗi", "hash map", "anagram", "phỏng vấn"]
---

Ở bài [Valid Anagram](/docs/algorithms/valid-anagram), anh em đã biết cách kiểm tra xem **hai** chuỗi có phải hoán vị chữ cái của nhau hay không. Giờ ta nâng độ khó lên một bậc: nếu trong tay có cả một từ điển gồm hàng chục nghìn từ (chỉ gồm chữ thường `a` đến `z`), làm sao gom toàn bộ các từ là anagram của nhau vào cùng một rổ?

```text
Đầu vào: words = ["eat", "tea", "tan", "ate", "nat", "bat"]
Đầu ra:  [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]
```

Thứ tự các nhóm và thứ tự các từ trong mỗi nhóm không bắt buộc. Trong thực tế làm game xếp chữ, việc gom sẵn từ điển theo kiểu này giúp hệ thống gợi ý phản hồi tức thì: người chơi cầm bộ ô chữ `a, e, t` là lấy ngay ra danh sách `["eat", "tea", "ate"]`.

## Cách vét cạn: đi hỏi từng nhóm một

Hướng dễ nghĩ nhất là duy trì một danh sách `groups`. Với mỗi từ `w`, ta chạy dọc qua các nhóm đã mở, so xem `w` có là anagram với từ đại diện `g[0]` của nhóm đó không. Khớp thì thả `w` vào; đi hết mà chẳng khớp nhóm nào thì mở nhóm mới.

```csharp tab
List<List<string>> GroupAnagrams(string[] words)
{
    var groups = new List<List<string>>();
    foreach (string w in words)
    {
        List<string>? found = null;
        foreach (var g in groups)
        {
            if (SortLetters(g[0]) == SortLetters(w))
            {
                found = g;
                break;
            }
        }
        if (found == null) groups.Add(new List<string> { w });
        else found.Add(w);
    }
    return groups;
}

string SortLetters(string w)
{
    char[] letters = w.ToCharArray();
    Array.Sort(letters);
    return new string(letters);
}
```

```python tab
def group_anagrams(words):
    groups = []
    for w in words:
        for g in groups:
            if sorted(g[0]) == sorted(w):
                g.append(w)
                break
        else:
            groups.append([w])
    return groups
```

(Lưu ý nhỏ ở bản Python: khối `else:` đi kèm vòng `for` chỉ chạy khi vòng lặp đi trọn hết mà không hề gặp lệnh `break`, tức là chưa tìm thấy nhóm nào khớp với `w`.)

Giả sử có `n` từ và độ dài trung bình mỗi từ là `k`. Trong trường hợp xấu nhất khi không từ nào trùng nhóm với từ nào, mỗi từ phải đi so với gần `n` nhóm, và mỗi lần so tốn O(k log k). Tổng độ phức tạp phình lên **O(n² * k log k)**, gặp từ điển vài chục nghìn từ là máy thở không nổi.

## Tư duy "chữ ký chung" (Canonical Key) với Hash Map

Điểm nghẽn của cách trên nằm ở câu hỏi *"từ này giống với nhóm nào trong số các nhóm đã có?"*. Thay vì đi so tay từng nhóm, ta hãy tính thẳng ra **mã định danh (chữ ký) của nhóm** rồi dùng `Dictionary` / `dict` nhảy thẳng tới đúng ngăn chứa nó trong O(1).

Mọi từ là anagram của nhau đều có chung một chữ ký cực kỳ hiển nhiên: **chuỗi thu được sau khi sắp xếp các chữ cái tăng dần**. Ba từ `"eat"`, `"tea"`, `"ate"` khi sắp xếp xong đều biến thành `"aet"`. Ta lấy `"aet"` làm key, còn value là danh sách các từ thuộc nhóm đó.

```csharp tab
List<List<string>> GroupAnagrams(string[] words)
{
    var groups = new Dictionary<string, List<string>>();
    foreach (string w in words)
    {
        char[] letters = w.ToCharArray();
        Array.Sort(letters);
        string key = new string(letters);
        if (!groups.TryGetValue(key, out var list))
        {
            list = new List<string>();
            groups[key] = list;
        }
        list.Add(w);
    }
    return new List<List<string>>(groups.Values);
}
```

```python tab
def group_anagrams(words):
    groups = {}
    for w in words:
        key = "".join(sorted(w))
        groups.setdefault(key, []).append(w)
    return list(groups.values())
```

Bên Python, `groups.setdefault(key, [])` làm trọn hai việc: nếu `key` đã có thì trả về list đang lưu, chưa có thì tạo list rỗng gắn vào `key` rồi trả về, rất gọn và tương đương đoạn `TryGetValue` bên C#.

Theo dõi bảng `groups` lớn lên qua từng từ:

| Từ `w` | Chữ ký `key` | Bảng `groups` sau bước |
|---|---|---|
| `"eat"` | `"aet"` | `aet: [eat]` |
| `"tea"` | `"aet"` | `aet: [eat, tea]` |
| `"tan"` | `"ant"` | `aet: [eat, tea]`, `ant: [tan]` |
| `"ate"` | `"aet"` | `aet: [eat, tea, ate]`, `ant: [tan]` |
| `"nat"` | `"ant"` | `aet: [eat, tea, ate]`, `ant: [tan, nat]` |
| `"bat"` | `"abt"` | Thêm `abt: [bat]` |

Lúc này mỗi từ chỉ phải sắp xếp chữ cái đúng một lần và tra bảng băm một lần. Thời gian giảm mạnh xuống **O(n * k log k)**, còn bộ nhớ là **O(n * k)** để lưu toàn bộ các từ và khóa.

## Cái bẫy kiểu dữ liệu khi làm key cho Hash Map

> **Lỗi hay gặp:** tiện tay lấy thẳng mảng ký tự đã sắp xếp làm key cho Dictionary mà quên chuyển sang kiểu bất biến. Bên Python, dùng `sorted(w)` (kiểu `list`) làm key sẽ nổ ngay `TypeError: unhashable type: 'list'`. Nhưng bên C# còn nguy hiểm hơn vì **không hề báo lỗi**: `Dictionary<char[], List<string>>` mặc định so sánh key theo **địa chỉ tham chiếu**, nên hai mảng `char[]` đều chứa `['a', 'e', 't']` vẫn bị coi là hai key khác nhau và mỗi từ bị tách thành một nhóm riêng lẻ. Luôn đổi key về `string` (C#) hoặc `str` / `tuple` (Python) trước khi đưa vào bảng băm.

## Nâng cấp thêm một nấc khi phỏng vấn

Sau khi anh em hoàn thiện cách sort key ở trên, người phỏng vấn rất hay hỏi tiếp: *"Làm sao bỏ luôn phần `log k` để đưa thời gian xuống `O(n * k)`?"*

Câu trả lời nối thẳng về bài Valid Anagram: thay vì sắp xếp từng từ, ta **đếm tần suất 26 chữ cái** trong O(k) rồi biến bộ 26 con số đó thành chữ ký key. Cách này tỏ ra đặc biệt hiệu quả khi các chuỗi đầu vào rất dài. Khuôn mẫu "chuẩn hóa đối tượng về một chữ ký duy nhất rồi gom nhóm bằng Dictionary" này cũng cực kỳ đa dụng trong dự án thực tế: từ gom người chơi theo cụm cấp độ, gom vật phẩm theo thuộc tính, cho tới phát hiện các màn chơi có bố cục trùng nhau.

## Bài tập thực hành: viết lại bản O(n * k)

Áp dụng đúng gợi ý vừa bàn, anh em hãy cài đặt lại `GroupAnagrams` sử dụng chữ ký là **mảng đếm 26 chữ cái** thay vì sắp xếp ký tự. Các từ chỉ gồm chữ thường từ `a` đến `z`.

```text
Đầu vào: words = ["eat", "tea", "tan", "ate", "nat", "bat"]
Đầu ra:  [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]
```

<details>
<summary>Xem đáp án</summary>

Với mỗi từ, đếm số lần xuất hiện vào mảng 26 phần tử. Bên Python chỉ cần ép `tuple(counts)` là dùng làm key được ngay. Bên C#, ghép 26 con số thành chuỗi có dấu phân cách bằng `string.Join(",", counts)`. Đừng bao giờ bỏ dấu phẩy phân cách, vì nếu nối liền không dấu, tần suất `(1, 11)` và `(11, 1)` đều ghép thành chuỗi `"111"` gây đụng độ key sai lệch. Thời gian O(n * k), bộ nhớ O(n * k).

```csharp tab
List<List<string>> GroupAnagrams(string[] words)
{
    var groups = new Dictionary<string, List<string>>();
    foreach (string w in words)
    {
        var counts = new int[26];
        foreach (char c in w) counts[c - 'a']++;
        string key = string.Join(",", counts);
        if (!groups.TryGetValue(key, out var list))
        {
            list = new List<string>();
            groups[key] = list;
        }
        list.Add(w);
    }
    return new List<List<string>>(groups.Values);
}
```

```python tab
def group_anagrams(words):
    groups = {}
    for w in words:
        counts = [0] * 26
        for c in w:
            counts[ord(c) - ord("a")] += 1
        groups.setdefault(tuple(counts), []).append(w)
    return list(groups.values())
```

</details>
