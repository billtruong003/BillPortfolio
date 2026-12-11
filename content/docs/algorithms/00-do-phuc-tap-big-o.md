---
title: "Độ phức tạp Big-O: cách đọc tốc độ thuật toán từ con số 0"
description: "Hiểu trực quan độ phức tạp Big-O: O(1), O(n), O(n²), O(log n), cách nhẩm nhanh vòng lặp, đánh đổi bộ nhớ lấy tốc độ và lưu ý khi phỏng vấn bằng C# và Python."
section: "Nền tảng"
order: 0
tags: ["big-o", "độ phức tạp thuật toán", "cấu trúc dữ liệu", "phỏng vấn"]
---

Hello anh em, lại là Bill đây. Nếu mọi người bắt đầu ôn thuật toán để chuẩn bị phỏng vấn, hoặc đơn giản là muốn viết code game và backend mượt hơn khi dữ liệu phình to, thì **Big-O** là khái niệm đầu tiên anh em nên nắm thật chắc.

Nhiều bạn mới nghe tới "độ phức tạp thuật toán" hay tưởng nó nặng về toán học lắm. Thật ra tư duy đằng sau Big-O rất đời thường: nó chỉ là cách trả lời một câu hỏi duy nhất. Khi đầu vào phình lên gấp 10 lần hay 1.000 lần (số quái trên bản đồ, số vật phẩm trong kho, số người chơi trên bảng xếp hạng), số bước máy phải làm sẽ tăng theo kiểu nào?

Big-O **không đo bằng giây**, bởi vì cùng một đoạn code mà chạy trên máy xịn sẽ nhanh hơn máy yếu. Thay vào đó, nó đo tốc độ tăng trưởng của số phép tính theo kích thước đầu vào `n`.

## Quy tắc đầu tiên: bỏ râu ria, giữ phần lớn nhất

Lúc mới học, anh em hay cố đếm chi li kiểu "hàm này tốn đúng `3n + 5` bước". Khi đi làm hay đứng trước bảng phỏng vấn, không ai đếm như vậy cả. Thử tưởng tượng `n = 1.000.000`: con số `+ 5` lúc này như muối bỏ biển, còn hệ số `3` cũng không thay đổi bản chất đường tăng trưởng.

Vì vậy Big-O vứt hết hằng số lẫn các số hạng nhỏ, chỉ giữ lại thành phần tăng nhanh nhất:

- `3n + 5` rút gọn thành **O(n)**
- `n² + 100n + 20` rút gọn thành **O(n²)**
- `500` bước cố định (không phụ thuộc `n`) rút gọn thành **O(1)**

## Bốn mốc Big-O anh em sẽ gặp mỗi ngày

Thay vì học thuộc một danh sách dài công thức, mọi người chỉ cần cảm được 4 mức phổ biến nhất dưới đây là đủ xử lý phần lớn bài phỏng vấn cơ bản.

### O(1): một phát ăn ngay

Dù mảng có 10 con quái hay 10 triệu con quái, việc lấy máu của con quái ở vị trí `index`, hoặc tra số vàng của người chơi theo ID trong bảng băm, đều tốn đúng một bước. Thời gian chạy không đổi.

```csharp tab
int GetHp(int[] hps, int index)
{
    return hps[index];
}
```

```python tab
def get_hp(hps, index):
    return hps[index]
```

### O(n): đi ngang qua từng phần tử

Muốn biết con quái nào đang yếu máu nhất trong đàn, anh em bắt buộc phải nhìn qua từng con ít nhất một lượt. Số quái tăng gấp đôi thì thời gian duyệt tăng gấp đôi.

```csharp tab
int MinHp(int[] hps)
{
    int min = hps[0];
    foreach (int hp in hps)
        if (hp < min) min = hp;
    return min;
}
```

```python tab
def min_hp(hps):
    lowest = hps[0]
    for hp in hps:
        if hp < lowest:
            lowest = hp
    return lowest
```

### O(n²): vòng lặp lồng vòng lặp

Giả sử anh em cần kiểm tra xem có bao nhiêu cặp quái đang đứng gần nhau trong phạm vi `range`. Với mỗi con quái, ta lại quét toàn bộ các con đứng sau nó để tính khoảng cách. Hai vòng lặp lồng vào nhau khiến số bước tăng theo bình phương: tăng số quái gấp đôi là số phép tính đội lên gấp bốn.

```csharp tab
int CountClosePairs(int[] xs, int range)
{
    int count = 0;
    for (int i = 0; i < xs.Length; i++)
        for (int j = i + 1; j < xs.Length; j++)
            if (Math.Abs(xs[i] - xs[j]) <= range) count++;
    return count;
}
```

```python tab
def count_close_pairs(xs, range_):
    count = 0
    for i in range(len(xs)):
        for j in range(i + 1, len(xs)):
            if abs(xs[i] - xs[j]) <= range_:
                count += 1
    return count
```

Tinh ý một chút, anh em sẽ thấy vòng trong chỉ chạy khoảng `n² / 2` lần vì `j` bắt đầu từ `i + 1`. Nhưng theo quy tắc bỏ hằng số `1/2`, độ phức tạp vẫn là **O(n²)**.

### O(log n): mỗi nhịp chặt đi một nửa

Trò đoán số từ 1 tới 1.000.000 là ví dụ dễ hiểu nhất. Sau mỗi lần đoán, bạn chỉ cần nghe gợi ý "lớn hơn" hoặc "nhỏ hơn". Nếu luôn chọn đúng số ở giữa, mỗi lượt bạn gạch bỏ được nguyên một nửa không gian tìm kiếm. Với một triệu con số, anh em chỉ cần chưa tới 20 lượt đoán là ra đáp án. Đó chính là nền tảng của [Binary Search](/docs/algorithms/binary-search).

```csharp tab
int CountHalvings(int n)
{
    int steps = 0;
    while (n > 1)
    {
        n /= 2;
        steps++;
    }
    return steps;
}
```

```python tab
def count_halvings(n):
    steps = 0
    while n > 1:
        n //= 2
        steps += 1
    return steps
```

Thử gọi `CountHalvings(1000000)`, hàm chỉ trả về đúng `19`. Nhanh đến mức đáng kinh ngạc.

## Cảm giác thực tế khi `n = 1.000.000`

Đọc ký hiệu trừu tượng đôi khi khó thấy độ chênh lệch. Hãy giả sử CPU thực hiện được khoảng 100 triệu phép tính đơn giản mỗi giây, rồi đặt các mốc Big-O cạnh nhau khi `n` đạt một triệu:

| Độ phức tạp | Số bước ước tính | Thời gian cảm nhận |
|---|---|---|
| O(1) | 1 | Tức thì |
| O(log n) | Khoảng 20 | Tức thì |
| O(n) | 1.000.000 | Khoảng 0,01 giây |
| O(n log n) | Khoảng 20.000.000 | Khoảng 0,2 giây |
| O(n²) | 1.000.000.000.000 | Gần 3 tiếng đồng hồ |

Nhìn dòng cuối cùng là anh em hiểu ngay vì sao người phỏng vấn luôn nhíu mày khi thấy giải pháp O(n²). Ở quy mô dữ liệu lớn, sự khác biệt giữa O(n) và O(n²) không chỉ là nhanh hơn một chút, mà là giữa việc game chạy mượt 60 FPS với việc treo cứng hoàn toàn.

## Cách nhẩm nhanh Big-O từ code

Khi đọc lại lời giải của chính mình, mọi người cứ bám bốn mẹo nhỏ này là nhẩm ra ngay:

- Hai vòng lặp chạy **nối tiếp** nhau thì **cộng**: `O(n) + O(n)` vẫn là `O(n)`.
- Hai vòng lặp **lồng** vào nhau thì **nhân**: `O(n) * O(n)` thành `O(n²)`.
- Vòng lặp nào chia đôi hoặc nhân đôi biến chạy mỗi lượt sẽ là `O(log n)`.
- Một hàm có nhiều khúc khác nhau thì giữ khúc nặng nhất: `O(n + n²)` là `O(n²)`.

## Góc nhìn thực tế: đổi bộ nhớ lấy tốc độ

Trong game, mỗi lần viên đạn chạm trúng một mục tiêu, hệ thống nhận được ID của con quái và cần lấy thông tin máu, giáp của nó để trừ sát thương. Nếu lưu quái trong một `List` rồi duyệt từ đầu tới cuối để tìm ID, mỗi viên đạn tốn O(n). Một khung hình mà có 200 viên đạn và 5.000 con quái trên màn hình là đã ngốn một triệu bước duyệt, tụt FPS thấy rõ.

Chỉ cần tổ chức dữ liệu sang `Dictionary` (C#) hoặc `dict` (Python) ánh xạ theo ID, mỗi lần tra cứu lập tức tụt xuống O(1):

```csharp tab
var monsters = new Dictionary<int, string> { [7] = "Slime", [42] = "Goblin" };
Console.WriteLine(monsters[42]); // Goblin
```

```python tab
monsters = {7: "Slime", 42: "Goblin"}
print(monsters[42])  # Goblin
```

Tất nhiên, không có bữa trưa nào miễn phí. Bộ nhớ (Space Complexity) cũng được đo bằng Big-O. Khi tạo thêm một bảng băm chứa `n` phần tử, anh em đang bỏ ra **O(n) bộ nhớ** để đổi lấy tốc độ tra cứu **O(1)**. Rất nhiều bài thuật toán trong bộ tài liệu này xoay quanh đúng bài toán đánh đổi này.

> **Cái bẫy hay dính nhất:** nhiều bạn cứ đinh ninh `list.Contains(x)` trong C# hay `x in my_list` trong Python chạy trong O(1) vì trông nó chỉ có một dòng. Thực tế, với danh sách tuần tự, máy vẫn phải quét ngầm từ đầu tới cuối, tức là **O(n)**. Nhét dòng đó vào trong một vòng `for` là code âm thầm biến thành **O(n²)** lúc nào không hay. Chỉ có `HashSet`, `Dictionary` (C#) và `set`, `dict` (Python) mới cho tốc độ tra trung bình O(1).

## Thói quen ăn điểm khi đi phỏng vấn

- Vừa viết xong lời giải là chủ động đọc luôn cả **Time Complexity** lẫn **Space Complexity**, đừng chờ interviewer nhắc.
- Luôn định nghĩa rõ `n` đại diện cho cái gì. Nếu đề có hai đầu vào khác nhau (ví dụ hai mảng có độ dài khác nhau), hãy tách rõ thành `n` và `m` kiểu `O(n + m)` hoặc `O(n * m)` thay vì gộp chung hết vào một chữ `n`.

## Tự kiểm tra nhanh

Đoạn code bên dưới kiểm tra xem túi đồ `bag` (`n` món) có chứa món nào nằm trong danh sách đồ cấm `banned` (`m` món) hay không. Anh em thử nhẩm xem độ phức tạp hiện tại là bao nhiêu, rồi sửa lại cho tối ưu hơn nhé.

```csharp tab
bool HasBanned(List<int> bag, List<int> banned)
{
    foreach (int item in bag)
        if (banned.Contains(item)) return true;
    return false;
}
```

```python tab
def has_banned(bag, banned):
    for item in bag:
        if item in banned:
            return True
    return False
```

<details>
<summary>Xem đáp án</summary>

Code gốc có độ phức tạp thời gian là **O(n * m)** vì với mỗi món trong `bag`, lệnh `banned.Contains(item)` (hoặc `item in banned`) phải duyệt qua cả danh sách `banned`.

Cách tối ưu là đổ `banned` vào `HashSet` / `set` trước một lần tốn O(m), rồi duyệt `bag` để tra trong O(1). Tổng thời gian giảm còn **O(n + m)**, đánh đổi bằng **O(m)** bộ nhớ phụ.

```csharp tab
bool HasBanned(List<int> bag, List<int> banned)
{
    var bannedSet = new HashSet<int>(banned);
    foreach (int item in bag)
        if (bannedSet.Contains(item)) return true;
    return false;
}
```

```python tab
def has_banned(bag, banned):
    banned_set = set(banned)
    for item in bag:
        if item in banned_set:
            return True
    return False
```

</details>
