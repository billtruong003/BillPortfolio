---
title: "Top K Frequent Elements: tìm k phần tử phổ biến nhất bằng Sort, Heap và Bucket"
description: "Ba cách giải bài toán Top K Frequent Elements theo từng nấc tối ưu: đếm bằng Hash Map kết hợp Sắp xếp O(n log n), Min-Heap O(n log k) và Bucket Sort O(n) với C# và Python."
section: "Mảng và bảng băm"
order: 22
difficulty: "Trung bình"
tags: ["bảng băm", "top k", "heap", "bucket sort", "phỏng vấn"]
---

Giả sử bạn vận hành một cửa hàng vật phẩm trong game online. Cuối ngày, server ghi lại lịch sử hàng trăm nghìn lượt mua đồ và bạn cần tự động gắn nhãn "Bán chạy nhất" lên đúng `k` món được người chơi mua nhiều nhất.

Phát biểu gọn lại thành bài toán thuật toán: cho một mảng phần tử và số nguyên dương `k`, hãy trả về `k` phần tử xuất hiện nhiều lần nhất (thứ tự trong mảng kết quả không quan trọng, và đề bài đảm bảo đáp án là duy nhất).

```text
Đầu vào: items = ["kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm"], k = 2
Đầu ra:  ["kiếm", "bình máu"]   (kiếm: 3 lần, bình máu: 2 lần, cung: 1 lần)
```

## Bước nền tảng: Đếm tần suất trong O(n)

Nếu dùng hai vòng lặp lồng nhau để đếm xem mỗi món xuất hiện bao nhiêu lần, ta sẽ tốn **O(n^2)** và đếm đi đếm lại cùng một món nhiều lần. Mọi lời giải tốt cho bài Top K đều bắt đầu bằng một bước chung: quét mảng đúng một lượt và cộng dồn số lần xuất hiện vào bảng băm (`Dictionary` hoặc `dict`). Bước này tốn đúng **O(n)**.

> **Lỗi mới học hay dính khi đếm:** Viết thẳng `count[item]++` trong C# hoặc `count[item] += 1` trong Python khi `item` chưa tồn tại trong bảng. Cả hai ngôn ngữ sẽ lập tức ném lỗi (`KeyNotFoundException` ở C#, `KeyError` ở Python). Hãy dùng `count.GetValueOrDefault(item) + 1` (C#) và `count.get(item, 0) + 1` (Python) cho an toàn.

Có xong bảng tần suất rồi, ta có ba nấc tối ưu tăng dần tùy vào quy mô dữ liệu.

## Cách 1: Sắp xếp bảng đếm, O(n + m log m)

Cách trực tiếp và dễ bảo trì nhất: đổ các cặp `(món, số lần)` ra danh sách, sắp xếp giảm dần theo số lần rồi cắt lấy `k` món đầu tiên.

```csharp tab
List<string> TopK(string[] items, int k)
{
    var count = new Dictionary<string, int>();
    foreach (var item in items)
        count[item] = count.GetValueOrDefault(item) + 1;

    var pairs = new List<KeyValuePair<string, int>>(count);
    pairs.Sort((a, b) => b.Value.CompareTo(a.Value));

    var result = new List<string>();
    for (int i = 0; i < k && i < pairs.Count; i++)
        result.Add(pairs[i].Key);
    return result;
}

string[] items = { "kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm" };
Console.WriteLine(string.Join(", ", TopK(items, 2))); // kiếm, bình máu
```

```python tab
def top_k(items, k):
    count = {}
    for item in items:
        count[item] = count.get(item, 0) + 1

    pairs = sorted(count.items(), key=lambda p: p[1], reverse=True)
    return [item for item, _ in pairs[:k]]

items = ["kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm"]
print(", ".join(top_k(items, 2)))  # kiếm, bình máu
```

Mẹo nhỏ: nếu chạy bản C# trên terminal Windows mà thấy chữ tiếng Việt biến thành dấu `?`, thêm dòng `Console.OutputEncoding = System.Text.Encoding.UTF8;` ở đầu file. Còn bên Python, khi đi làm thật bạn có thể gói gọn cả hàm này thành đúng một dòng: `Counter(items).most_common(k)` từ module `collections`.

Gọi `m` là số loại vật phẩm khác nhau, cách này tốn **O(n + m log m)** thời gian và **O(m)** bộ nhớ.

## Cách 2: Min-Heap kích thước k, O(n + m log k)

Nếu cửa hàng có tới 100.000 loại vật phẩm khác nhau (`m = 100.000`) nhưng bạn chỉ cần lấy đúng Top 5 (`k = 5`), việc sắp xếp toàn bộ 100.000 món hơi phí công.

Ta có thể dùng một **Min-Heap** (hàng đợi ưu tiên luôn đẩy phần tử có tần suất nhỏ nhất lên đầu) và luôn giữ kích thước tối đa đúng `k` phần tử:
- Lần lượt đưa từng món kèm tần suất vào heap.
- Hễ heap vượt quá `k` món, lập tức loại bỏ món đứng đầu (chính là món có tần suất nhỏ nhất trong nhóm đang giữ).

Sau khi duyệt hết bảng đếm, đúng `k` món có tần suất cao nhất sẽ ở lại trong heap! Mỗi thao tác trên heap kích thước `k` chỉ tốn `O(log k)`, nên tổng thời gian rút xuống **O(n + m log k)** và heap chỉ giữ đúng `k` phần tử.

```csharp tab
List<string> TopKHeap(string[] items, int k)
{
    var count = new Dictionary<string, int>();
    foreach (var item in items)
        count[item] = count.GetValueOrDefault(item) + 1;

    var minHeap = new PriorityQueue<string, int>();
    foreach (var (item, freq) in count)
    {
        minHeap.Enqueue(item, freq);
        if (minHeap.Count > k)
            minHeap.Dequeue();
    }

    var result = new List<string>();
    while (minHeap.Count > 0)
        result.Add(minHeap.Dequeue());
    return result;
}

string[] items = { "kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm" };
Console.WriteLine(string.Join(", ", TopKHeap(items, 2))); // bình máu, kiếm
```

```python tab
import heapq

def top_k_heap(items, k):
    count = {}
    for item in items:
        count[item] = count.get(item, 0) + 1

    min_heap = []
    for item, freq in count.items():
        heapq.heappush(min_heap, (freq, item))
        if len(min_heap) > k:
            heapq.heappop(min_heap)

    return [item for _, item in min_heap]

items = ["kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm"]
print(", ".join(top_k_heap(items, 2)))  # bình máu, kiếm
```

## Cách 3: Bucket Sort theo tần suất, đạt hẳn O(n)

Trong phòng phỏng vấn, nếu người hỏi tiếp tục thách thức: "Bạn có làm nhanh hơn O(n log k), đưa về hẳn **O(n)** không?", lúc này kỹ thuật **chia giỏ (Bucket Sort)** sẽ tỏa sáng.

Hãy để ý một giới hạn cực kỳ thú vị: với mảng dài `n`, một vật phẩm xuất hiện nhiều nhất cũng chỉ tới `n` lần. Vậy tần suất của mọi món chắc chắn nằm gọn trong đoạn `[1, n]`.

Ta dựng một mảng gồm `n + 1` cái giỏ (`buckets`), trong đó **giỏ số `f` chứa danh sách các món xuất hiện đúng `f` lần**. Phân loại xong, ta chỉ cần đi ngược từ giỏ `n` về giỏ `1`, nhặt dần cho tới khi đủ `k` món thì dừng!

```csharp tab
List<string> TopK(string[] items, int k)
{
    var count = new Dictionary<string, int>();
    foreach (var item in items)
        count[item] = count.GetValueOrDefault(item) + 1;

    var buckets = new List<string>[items.Length + 1];
    foreach (var (item, times) in count)
        (buckets[times] ??= new List<string>()).Add(item);

    var result = new List<string>();
    for (int f = items.Length; f >= 1 && result.Count < k; f--)
        if (buckets[f] != null)
            foreach (var item in buckets[f])
                if (result.Count < k) result.Add(item);
    return result;
}

string[] items = { "kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm" };
Console.WriteLine(string.Join(", ", TopK(items, 2))); // kiếm, bình máu
```

```python tab
def top_k(items, k):
    count = {}
    for item in items:
        count[item] = count.get(item, 0) + 1

    buckets = [[] for _ in range(len(items) + 1)]
    for item, times in count.items():
        buckets[times].append(item)

    result = []
    for f in range(len(items), 0, -1):
        for item in buckets[f]:
            if len(result) < k:
                result.append(item)
    return result

items = ["kiếm", "bình máu", "kiếm", "cung", "bình máu", "kiếm"]
print(", ".join(top_k(items, 2)))  # kiếm, bình máu
```

Nhìn các giỏ với mảng ví dụ có độ dài `n = 6`:

| Giỏ tần suất f | Các món trong giỏ | Hành động khi quét ngược |
|---|---|---|
| 6, 5, 4 | trống | bỏ qua |
| 3 | kiếm | nhặt (được 1 món) |
| 2 | bình máu | nhặt (đủ 2 món, dừng luôn) |
| 1 | cung | không cần xem tới |

Không hề có bước sắp xếp nào ở đây: tạo `n + 1` giỏ, thả mỗi món vào đúng 1 giỏ, rồi quét ngược qua tối đa `n` giỏ. Tổng thời gian đạt chuẩn **O(n)**, bộ nhớ **O(n)**.

> **Lỗi off-by-one quen thuộc:** Khai báo mảng `buckets` kích thước `n` thay vì `n + 1`. Khi toàn bộ đầu vào chỉ gồm một món duy nhất lặp lại `n` lần, chỉ số tần suất bằng đúng `n` sẽ làm văng `IndexOutOfRangeException` (C#) hoặc `IndexError` (Python).

## Lộ trình trả lời ghi điểm khi phỏng vấn

1. Trình bày mạch lạc cả ba nấc: **Hash Map + Sort** (O(n log n)) -> **Min-Heap** (O(n log k), cực tốt khi `k << n` hoặc xử lý luồng dữ liệu lớn) -> **Bucket Sort** (O(n) khi tần suất bị chặn bởi `n`).
2. Luôn hỏi thêm tình huống bằng nhau (tie-breaking): "Nếu hai món có cùng số lần xuất hiện thì chọn món nào trước?". Câu trả lời sẽ quyết định bạn cần thêm tiêu chí phụ khi so sánh.

## Bài tập: Top K từ xuất hiện nhiều nhất trong kênh chat

Cho mảng các từ trong khung chat trận đấu và số `k`, hãy trả về `k` từ xuất hiện nhiều nhất. Nếu hai từ có cùng số lần xuất hiện, từ nào đứng trước theo **thứ tự bảng chữ cái** sẽ được ưu tiên. Ví dụ `["gg", "ez", "gg", "nt", "ez", "wp"]` với `k = 3` trả về `["ez", "gg", "nt"]`.

<details>
<summary>Xem đáp án gợi ý</summary>

```csharp tab
List<string> TopWords(string[] words, int k)
{
    var count = new Dictionary<string, int>();
    foreach (var w in words)
        count[w] = count.GetValueOrDefault(w) + 1;

    var keys = new List<string>(count.Keys);
    keys.Sort((a, b) => count[a] != count[b]
        ? count[b].CompareTo(count[a])
        : string.CompareOrdinal(a, b));
    return keys.GetRange(0, Math.Min(k, keys.Count));
}

string[] chat = { "gg", "ez", "gg", "nt", "ez", "wp" };
Console.WriteLine(string.Join(", ", TopWords(chat, 3))); // ez, gg, nt
```

```python tab
def top_words(words, k):
    count = {}
    for w in words:
        count[w] = count.get(w, 0) + 1
    keys = sorted(count, key=lambda w: (-count[w], w))
    return keys[:k]

chat = ["gg", "ez", "gg", "nt", "ez", "wp"]
print(", ".join(top_words(chat, 3)))  # ez, gg, nt
```

</details>
