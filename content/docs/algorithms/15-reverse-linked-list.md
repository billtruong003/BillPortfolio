---
title: "Reverse Linked List: đảo ngược danh sách liên kết bằng ba con trỏ"
description: "Cách đảo ngược danh sách liên kết đơn tại chỗ trong O(n) thời gian và O(1) bộ nhớ bằng kỹ thuật ba con trỏ prev, cur, next, kèm phiên bản đệ quy bằng C# và Python."
section: "Danh sách liên kết"
order: 15
difficulty: "Dễ"
tags: ["danh sách liên kết", "linked list", "con trỏ", "phỏng vấn"]
---

Hãy hình dung con rắn trong game Snake cổ điển: mỗi đốt thân được lưu như một nút trong danh sách liên kết (linked list), chứa dữ liệu của đốt đó và một mũi tên trỏ sang đốt tiếp theo. Nếu người chơi ăn vật phẩm "quay đầu", toàn bộ thân rắn phải đảo chiều để đuôi biến thành đầu mới.

Về mặt bài toán, ta được cho nút đầu `head` của một danh sách liên kết đơn. Nhiệm vụ là đảo ngược toàn bộ chiều liên kết và trả về nút đầu mới.

```text
Đầu vào: 1 -> 2 -> 3 -> 4 -> 5
Đầu ra:  5 -> 4 -> 3 -> 2 -> 1
```

## Chuẩn bị cấu trúc `ListNode`

Vì C# và Python không có sẵn cấu trúc nút đơn giản đúng chuẩn bài phỏng vấn, ta tự định nghĩa class `ListNode`. Lưu ý nhỏ cho bạn nào chạy C# bằng top-level statements: phần khai báo `class` phải nằm ở **cuối file** sau các dòng lệnh thực thi, nếu đặt phía trên sẽ gặp lỗi biên dịch `CS8803`.

```csharp tab
class ListNode
{
    public int Val;
    public ListNode? Next;

    public ListNode(int val, ListNode? next = null)
    {
        Val = val;
        Next = next;
    }
}
```

```python tab
class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next
```

## Tại sao chép giá trị ra mảng không phải lời giải đẹp?

Cách dễ nghĩ nhất là duyệt một lượt, nhét hết giá trị `Val` vào một mảng phụ, rồi duyệt lại danh sách một lượt nữa để ghi ngược giá trị từ cuối mảng lên.

```csharp tab
ListNode? Reverse(ListNode? head)
{
    var values = new List<int>();
    for (var node = head; node != null; node = node.Next)
        values.Add(node.Val);
    int i = values.Count - 1;
    for (var node = head; node != null; node = node.Next)
        node.Val = values[i--];
    return head;
}

var result = Reverse(new ListNode(1, new ListNode(2, new ListNode(3))));
for (var node = result; node != null; node = node.Next)
    Console.Write(node.Val + " "); // 3 2 1
```

```python tab
def reverse(head):
    values = []
    node = head
    while node:
        values.append(node.val)
        node = node.next
    node = head
    while node:
        node.val = values.pop()
        node = node.next
    return head

node = reverse(ListNode(1, ListNode(2, ListNode(3))))
while node:
    print(node.val, end=" ")  # 3 2 1
    node = node.next
```

Cách này chạy **O(n)** thời gian nhưng tốn thêm **O(n)** bộ nhớ phụ. Quan trọng hơn, nó thực chất là "đánh tráo ruột" chứ không hề đảo liên kết. Trong game thật, mỗi đốt rắn còn mang theo tọa độ, sprite, trạng thái hiệu ứng; chẳng ai muốn đi sao chép hết từng thuộc tính như vậy cả. Khi phỏng vấn, yêu cầu chuẩn luôn là đảo chiều con trỏ tại chỗ với bộ nhớ **O(1)**.

## Điệu nhảy ba con trỏ: `prev`, `cur` và `next`

Bài toán con trỏ rất dễ loạn nếu bạn chỉ cố nhẩm trong đầu. Hãy vẽ ba ô vuông lên bảng trắng:

```text
Ban đầu:   null    1 -> 2 -> 3 -> null
           prev   cur  next

Bước 1:    null <- 1    2 -> 3 -> null
                  prev cur  next
```

Tại mỗi nút `cur`, mình chỉ muốn bẻ mũi tên `cur.Next` quay ngược về `prev`. Nhưng khoan: nếu bẻ ngay lập tức, sợi dây nối tới phần còn lại (`2 -> 3 -> null`) sẽ đứt mất và ta không thể đi tiếp được nữa. Vì thế phải có đúng ba biến phối hợp theo nhịp:
1. Cất nút kế tiếp vào `next` trước khi đụng tay vào mũi tên.
2. Bẻ mũi tên `cur.Next = prev`.
3. Tịnh tiến cả hai mốc lên một bước: `prev = cur`, rồi `cur = next`.

```csharp tab
ListNode? Reverse(ListNode? head)
{
    ListNode? prev = null;
    var cur = head;
    while (cur != null)
    {
        var next = cur.Next;
        cur.Next = prev;
        prev = cur;
        cur = next;
    }
    return prev;
}

var result = Reverse(new ListNode(1, new ListNode(2, new ListNode(3))));
for (var node = result; node != null; node = node.Next)
    Console.Write(node.Val + " "); // 3 2 1
```

```python tab
def reverse(head):
    prev = None
    cur = head
    while cur:
        nxt = cur.next
        cur.next = prev
        prev = cur
        cur = nxt
    return prev

node = reverse(ListNode(1, ListNode(2, ListNode(3))))
while node:
    print(node.val, end=" ")  # 3 2 1
    node = node.next
```

Trong Python, mình đặt tên biến là `nxt` thay vì `next` để tránh đè lên hàm dựng sẵn `next()`.

Theo dõi từng vòng lặp trên danh sách `1 -> 2 -> 3`:

| Vòng | cur | Cất next | Sau khi quay mũi tên | prev cuối vòng |
|---|---|---|---|---|
| 1 | 1 | 2 | 1 -> null | 1 |
| 2 | 2 | 3 | 2 -> 1 -> null | 2 |
| 3 | 3 | null | 3 -> 2 -> 1 -> null | 3 |

Khi `cur` chạm `null`, vòng lặp kết thúc. Lúc này `prev` đang đứng đúng tại nút `3`, chính là đầu mới của danh sách. Độ phức tạp đạt mức tối ưu: thời gian **O(n)**, bộ nhớ **O(1)**. Một điểm cộng rất thích của đoạn code trên là bạn chẳng cần thêm câu lệnh `if` nào cho trường hợp danh sách rỗng (`head == null`) hay danh sách chỉ có đúng 1 nút, vòng `while` tự xử lý êm ru.

## Hai lỗi kinh điển khi code tay

> **Quên cất `next` trước khi đổi liên kết:** Nếu lỡ viết `cur.Next = prev` trước rồi mới lấy `cur.Next`, bạn vừa tự cắt đứt phần đuôi danh sách. Vòng lặp sẽ kết thúc sớm và chỉ còn lại mỗi nút đầu.

> **Trả về nhầm `head` thay vì `prev`:** Sau khi đảo xong, `head` cũ đã trở thành nút cuối cùng (trỏ ra `null`). Nếu lỡ `return head`, kết quả in ra sẽ chỉ có đúng một phần tử duy nhất.

## Mẹo trình bày trên bảng trắng

Khi gặp bài linked list trong phòng phỏng vấn, đừng ngại cầm bút vẽ 3 nút nối nhau rồi gạch bỏ mũi tên cũ, vẽ mũi tên mới ngay trước mặt người phỏng vấn. Nhìn trực quan giúp bạn không bao giờ gán nhầm thứ tự 4 dòng lệnh trong vòng `while`, đồng thời chứng minh bạn làm chủ trường hợp biên (danh sách rỗng, 1 nút, 2 nút).

## Bài tập: Viết bản đệ quy

Thử đảo ngược danh sách bằng **đệ quy**: giả sử lời gọi đệ quy đã đảo xong toàn bộ phần từ nút thứ hai trở đi, bạn chỉ cần nối ngược nút đầu vào cuối phần đó rồi ngắt mũi tên cũ đi.

<details>
<summary>Xem đáp án gợi ý</summary>

Bản đệ quy nhìn khá tinh tế nhưng phải đánh đổi bộ nhớ **O(n)** cho ngăn xếp gọi hàm. Nếu danh sách dài hàng chục nghìn nút, bản này có nguy cơ tràn stack, nên trong sản phẩm thật bản vòng lặp ba con trỏ vẫn là lựa chọn an toàn hơn.

```csharp tab
ListNode? ReverseRec(ListNode? head)
{
    if (head == null || head.Next == null) return head;
    var newHead = ReverseRec(head.Next);
    head.Next.Next = head;
    head.Next = null;
    return newHead;
}

var result = ReverseRec(new ListNode(1, new ListNode(2, new ListNode(3))));
for (var node = result; node != null; node = node.Next)
    Console.Write(node.Val + " "); // 3 2 1
```

```python tab
def reverse_rec(head):
    if head is None or head.next is None:
        return head
    new_head = reverse_rec(head.next)
    head.next.next = head
    head.next = None
    return new_head

node = reverse_rec(ListNode(1, ListNode(2, ListNode(3))))
while node:
    print(node.val, end=" ")  # 3 2 1
    node = node.next
```

</details>
