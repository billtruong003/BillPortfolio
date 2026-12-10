---
title: "Sorting: Bubble Sort, Merge Sort, Quick Sort và hàm sắp xếp có sẵn"
description: "Hiểu bản chất ba thuật toán sắp xếp nền tảng (Bubble Sort, Merge Sort, Quick Sort), tính ổn định (stability), bảng so sánh Big-O và cách dùng Array.Sort hay sorted trong C# và Python."
section: "Tìm kiếm và sắp xếp"
order: 21
difficulty: "Trung bình"
tags: ["sắp xếp", "sorting", "merge sort", "quick sort", "phỏng vấn"]
---

Nói thẳng thắn theo kinh nghiệm đi làm: trong code game hay ứng dụng thực tế, 99% thời gian bạn chỉ cần gọi hàm sắp xếp có sẵn như `Array.Sort` hoặc `sorted()`. Vậy tại sao đi phỏng vấn người ta vẫn hay hỏi về Bubble Sort, Merge Sort và Quick Sort?

Bởi vì sắp xếp là sân chơi hoàn hảo để đánh giá cách bạn hiểu **chia để trị (Divide & Conquer)**, đánh đổi giữa **thời gian và bộ nhớ**, khái niệm **tính ổn định (stability)** và khả năng nhận ra trường hợp xấu nhất (worst case). Lấy ví dụ đơn giản: cuối mỗi trận đấu, server cần sắp xếp lại bảng điểm của người chơi theo thứ tự:

```text
Đầu vào: scores = [5, 2, 9, 1, 5, 6]
Đầu ra:  [1, 2, 5, 5, 6, 9]
```

## 1. Bubble Sort: Chậm nhưng trực quan

Ý tưởng của Bubble Sort rất dễ hình dung: đi dọc mảng, thấy cặp phần tử đứng cạnh nhau bị ngược thứ tự thì đổi chỗ ngay. Sau mỗi lượt quét, số lớn nhất còn lại sẽ "nổi" dần về cuối mảng giống hệt bọt khí nổi lên mặt nước. Nếu có một lượt quét qua hết mảng mà không đổi chỗ lần nào, nghĩa là mảng đã gọn gàng và ta dừng sớm luôn.

```csharp tab
void BubbleSort(int[] a)
{
    for (int end = a.Length - 1; end > 0; end--)
    {
        bool swapped = false;
        for (int i = 0; i < end; i++)
            if (a[i] > a[i + 1])
            {
                (a[i], a[i + 1]) = (a[i + 1], a[i]);
                swapped = true;
            }
        if (!swapped) break;
    }
}

int[] scores = { 5, 2, 9, 1, 5, 6 };
BubbleSort(scores);
Console.WriteLine(string.Join(" ", scores)); // 1 2 5 5 6 9
```

```python tab
def bubble_sort(a):
    for end in range(len(a) - 1, 0, -1):
        swapped = False
        for i in range(end):
            if a[i] > a[i + 1]:
                a[i], a[i + 1] = a[i + 1], a[i]
                swapped = True
        if not swapped:
            break

scores = [5, 2, 9, 1, 5, 6]
bubble_sort(scores)
print(*scores)  # 1 2 5 5 6 9
```

Bubble Sort không tốn thêm bộ nhớ (**O(1)**), nhưng thời gian là **O(n^2)**. Với 10 người chơi thì không sao, nhưng với bảng xếp hạng 100.000 người chơi, nó cần khoảng 5 tỷ phép so sánh, quá chậm để dùng thật.

## 2. Merge Sort: Chia đôi, sắp riêng rồi trộn lại

Muốn phá vỡ giới hạn O(n^2), ta dùng chiến lược chia để trị:
1. Bổ đôi mảng thành nửa trái và nửa phải.
2. Gọi đệ quy sắp xếp từng nửa cho tới khi mỗi mảnh chỉ còn 1 phần tử (mảng 1 phần tử hiển nhiên đã được sắp).
3. Trộn hai nửa đã sắp thành một mảng hoàn chỉnh bằng cách dùng hai con trỏ so hai phần tử đầu của mỗi nửa, bên nào nhỏ hơn thì nhặt trước.

```csharp tab
int[] MergeSort(int[] a)
{
    if (a.Length <= 1) return a;
    int mid = a.Length / 2;
    int[] left = MergeSort(a[..mid]);
    int[] right = MergeSort(a[mid..]);

    var result = new int[a.Length];
    int i = 0, j = 0, k = 0;
    while (i < left.Length && j < right.Length)
        result[k++] = left[i] <= right[j] ? left[i++] : right[j++];
    while (i < left.Length) result[k++] = left[i++];
    while (j < right.Length) result[k++] = right[j++];
    return result;
}

Console.WriteLine(string.Join(" ", MergeSort(new[] { 5, 2, 9, 1, 5, 6 }))); // 1 2 5 5 6 9
```

```python tab
def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left = merge_sort(a[:mid])
    right = merge_sort(a[mid:])

    result = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1
    result.extend(left[i:])
    result.extend(right[j:])
    return result

print(*merge_sort([5, 2, 9, 1, 5, 6]))  # 1 2 5 5 6 9
```

Mảng bị chẻ đôi khoảng `log n` tầng, mỗi tầng tốn tổng cộng `n` bước trộn, nên Merge Sort cam kết thời gian **O(n log n)** ngay cả trong trường hợp xấu nhất. Cái giá phải trả là bộ nhớ phụ **O(n)** để tạo mảng trộn.

> **Chi tiết nhỏ quyết định tính ổn định:** Hãy nhìn kỹ điều kiện `left[i] <= right[j]`. Nếu bạn gõ thiếu dấu `=` thành `<`, mảng kết quả vẫn tăng dần, nhưng hai người chơi có cùng số điểm có thể bị đảo ngược thứ tự đứng trước sau so với ban đầu. Giữ nguyên trật tự tương đối của các phần tử bằng nhau gọi là sắp xếp **ổn định (stable)**, và đúng dấu `<=` là thứ bảo vệ tính chất đó.

## 3. Quick Sort: Chọn chốt (Pivot) rồi chia ba nhóm

Quick Sort cũng chia để trị, nhưng thay vì chia đôi mù quáng theo vị trí giữa, nó chọn một giá trị làm **chốt (pivot)** rồi phân mảng thành 3 nhóm: nhỏ hơn chốt, bằng chốt, và lớn hơn chốt. Sau đó đệ quy sắp xếp nhóm nhỏ và nhóm lớn rồi nối lại.

Đoạn code dưới đây viết theo kiểu tạo danh sách mới để bạn nhìn thấy ngay tinh thần của Quick Sort; trong thư viện chuẩn, Quick Sort được cài đặt bằng cách đổi chỗ trực tiếp ngay trên mảng (in-place) để tiết kiệm bộ nhớ xuống chỉ còn **O(log n)** cho ngăn xếp đệ quy.

```csharp tab
List<int> QuickSort(List<int> a)
{
    if (a.Count <= 1) return a;
    int pivot = a[a.Count / 2];
    var result = QuickSort(a.FindAll(x => x < pivot));
    result.AddRange(a.FindAll(x => x == pivot));
    result.AddRange(QuickSort(a.FindAll(x => x > pivot)));
    return result;
}

Console.WriteLine(string.Join(" ", QuickSort(new List<int> { 5, 2, 9, 1, 5, 6 }))); // 1 2 5 5 6 9
```

```python tab
def quick_sort(a):
    if len(a) <= 1:
        return a
    pivot = a[len(a) // 2]
    less = [x for x in a if x < pivot]
    equal = [x for x in a if x == pivot]
    greater = [x for x in a if x > pivot]
    return quick_sort(less) + equal + quick_sort(greater)

print(*quick_sort([5, 2, 9, 1, 5, 6]))  # 1 2 5 5 6 9
```

Trung bình Quick Sort chạy cực nhanh với **O(n log n)** nhờ khả năng tận dụng bộ nhớ đệm CPU (cache locality) rất tốt ở bản in-place. Tuy nhiên, nếu chẳng may chọn chốt trúng ngay giá trị nhỏ nhất hoặc lớn nhất ở mọi bước (ví dụ luôn lấy phần tử đầu của một mảng đã sắp sẵn), mỗi lần chia chỉ tách được đúng 1 phần tử và thời gian tụt về **O(n^2)**.

> **Lỗi lặp vô tận khi chia nhóm:** Nhiều bạn bỏ qua nhóm `equal` rồi gộp chung vào nhóm nhỏ bằng `x <= pivot`. Hãy tưởng tượng mảng đầu vào toàn số giống nhau như `[5, 5, 5, 5]`: nhóm `less` sẽ ôm trọn lại cả 4 số `5`, gọi đệ quy mãi không bao giờ nhỏ đi cho tới khi nổ `RecursionError` (Python) hoặc `StackOverflowException` (C#).

## Bảng so sánh nhanh và thực tế khi dùng hàm có sẵn

| Thuật toán | Trung bình | Xấu nhất | Bộ nhớ thêm | Ổn định (Stable) |
|---|---|---|---|---|
| Bubble Sort | O(n^2) | O(n^2) | O(1) | Có |
| Merge Sort | O(n log n) | O(n log n) | O(n) | Có |
| Quick Sort (bản in-place) | O(n log n) | O(n^2) | O(log n) | Không |

Trong dự án thật, cứ dùng thư viện chuẩn vì chúng đã được các kỹ sư tối ưu rất sâu (thường kết hợp nhiều thuật toán lai với nhau):
- **C#:** `Array.Sort(arr)` và `list.Sort()` dùng IntroSort (lai giữa Quick Sort, Heap Sort và Insertion Sort), chạy đảm bảo **O(n log n)** nhưng **không ổn định**. Nếu cần giữ nguyên thứ tự các phần tử bằng nhau, hãy dùng `OrderBy(...)` của LINQ.
- **Python:** `sorted(a)` (tạo danh sách mới) và `a.sort()` (sắp tại chỗ) đều dùng Timsort (lai Merge Sort và Insertion Sort), vừa chạy **O(n log n)** vừa **ổn định**, đặc biệt nhanh trên dữ liệu gần như đã sắp sẵn.

Chỉ khi nào dữ liệu có miền giá trị cực hẹp (ví dụ điểm thi chỉ là số nguyên từ `0` đến `100`), bạn mới nên tự viết **Counting Sort** (đếm tần suất từng mức điểm) để đạt hẳn **O(n)** thay vì O(n log n).

## Lưu ý khi vào phòng phỏng vấn

- Nếu bài phỏng vấn chỉ cần sắp xếp mảng như một bước phụ (ví dụ trước khi chạy Two Pointers), cứ gọi thẳng hàm có sẵn và nói rõ độ phức tạp là O(n log n). Đừng mất 15 phút tự code lại Quick Sort khi không ai yêu cầu.
- Khi bị hỏi so sánh Merge Sort với Quick Sort, hãy nhấn vào 3 điểm: **bộ nhớ phụ**, **đảm bảo trường hợp xấu nhất**, và **tính ổn định**.

## Bài tập: Sắp xếp bảng xếp hạng nhiều tiêu chí

Sử dụng hàm sắp xếp có sẵn của C# hoặc Python để sắp xếp danh sách người chơi theo **điểm giảm dần**. Nếu hai người bằng điểm nhau, xếp theo **tên tăng dần** theo bảng chữ cái.

```text
Đầu vào: (Lan, 50), (An, 80), (Minh, 50)
Đầu ra:  An 80, Lan 50, Minh 50
```

<details>
<summary>Xem đáp án gợi ý</summary>

```csharp tab
var players = new List<(string Name, int Score)>
{
    ("Lan", 50), ("An", 80), ("Minh", 50),
};
players.Sort((a, b) => a.Score != b.Score
    ? b.Score.CompareTo(a.Score)
    : string.CompareOrdinal(a.Name, b.Name));

foreach (var p in players)
    Console.WriteLine($"{p.Name} {p.Score}");
// An 80
// Lan 50
// Minh 50
```

```python tab
players = [("Lan", 50), ("An", 80), ("Minh", 50)]
players.sort(key=lambda p: (-p[1], p[0]))

for name, score in players:
    print(name, score)
# An 80
# Lan 50
# Minh 50
```

</details>
