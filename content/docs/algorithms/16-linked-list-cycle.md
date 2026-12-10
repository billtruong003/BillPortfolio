---
title: "Linked List Cycle: phát hiện vòng lặp bằng thuật toán Rùa và Thỏ"
description: "Kiểm tra danh sách liên kết có chu trình (vòng lặp vô hạn) hay không: so sánh cách dùng HashSet O(n) và thuật toán Floyd Rùa và Thỏ O(1) bộ nhớ với C# và Python."
section: "Danh sách liên kết"
order: 16
difficulty: "Dễ"
tags: ["danh sách liên kết", "hai con trỏ", "floyd", "vòng lặp", "phỏng vấn"]
---

Trong một màn chơi hầm ngục có hệ thống cổng dịch chuyển, mỗi cổng tự động bắn người chơi tới một cổng tiếp theo. Trước khi xuất bản bản đồ, công cụ kiểm tra (map validator) phải đảm bảo chuỗi cổng không bị nối vòng tròn, nếu không người chơi vừa bước vào sẽ bị dịch chuyển lặp vô tận và game treo cứng.

Bài toán trừu tượng hóa lại rất ngắn: cho nút đầu `head` của một danh sách liên kết đơn, kiểm tra xem nếu đi mãi theo `Next` thì có quay lại một nút cũ hay sẽ kết thúc ở `null`.

```text
Đầu vào: 3 -> 2 -> 0 -> -4 -> (nối ngược về nút 2)
Đầu ra:  true

Đầu vào: 1 -> 2 -> null
Đầu ra:  false
```

Các ví dụ dưới đây dùng lại class `ListNode` từ bài [đảo ngược danh sách liên kết](/docs/algorithms/reverse-linked-list). Nếu chạy C# bằng top-level statements, nhớ đặt khai báo `class ListNode` ở cuối file.

## Cách tự nhiên nhất: Đánh dấu các nút đã đi qua bằng HashSet

Nếu bạn chỉ viết vòng `while (node != null)` bình thường để chờ nó dừng, chương trình sẽ chạy mãi không thoát khi gặp vòng. Ta cần một cuốn sổ ghi chép lại những nút mình đã bước qua: hễ đặt chân tới nút nào đã nằm trong sổ, kết luận ngay là có vòng.

```csharp tab
bool HasCycle(ListNode? head)
{
    var seen = new HashSet<ListNode>();
    for (var node = head; node != null; node = node.Next)
    {
        if (seen.Contains(node)) return true;
        seen.Add(node);
    }
    return false;
}

var a = new ListNode(3); var b = new ListNode(2);
var c = new ListNode(0); var d = new ListNode(-4);
a.Next = b; b.Next = c; c.Next = d; d.Next = b;
Console.WriteLine(HasCycle(a)); // True
```

```python tab
def has_cycle(head):
    seen = set()
    node = head
    while node:
        if node in seen:
            return True
        seen.add(node)
        node = node.next
    return False

a, b, c, d = ListNode(3), ListNode(2), ListNode(0), ListNode(-4)
a.next, b.next, c.next, d.next = b, c, d, b
print(has_cycle(a))  # True
```

Cách này chạy rất mượt trong **O(n)** thời gian và tốn **O(n)** bộ nhớ cho tập hợp `seen`.

> **Chi tiết rất dễ nhầm:** Tuyệt đối không lưu **giá trị** `node.Val` vào `HashSet`. Danh sách thẳng `1 -> 1 -> null` hoàn toàn không có vòng, nhưng vì hai nút khác nhau tình cờ cùng chứa số `1`, hàm sẽ báo sai thành `true`. Phải lưu chính **tham chiếu (reference)** của đối tượng `ListNode`.

## Tối ưu bộ nhớ xuống O(1): Rùa và Thỏ (Floyd)

Đến đây, người phỏng vấn gần như chắc chắn sẽ hỏi tiếp: "Bạn có làm được mà không dùng thêm bộ nhớ `HashSet` không?" Câu trả lời là thuật toán phát hiện chu trình của Floyd, hay còn gọi thân thuộc là **Rùa và Thỏ**.

Hãy tưởng tượng hai vận động viên cùng xuất phát tại `head`:
- **Rùa (`slow`)** mỗi lượt bước `1` nút.
- **Thỏ (`fast`)** mỗi lượt phóng `2` nút.

Điều gì xảy ra trên đường chạy?
- **Nếu đường thẳng (không có vòng):** Thỏ chạy nhanh gấp đôi nên sẽ chạm vạch `null` trước. Ta trả về `false`.
- **Nếu có vòng tròn:** Cả hai sớm muộn đều chui vào trong vòng. Một khi đã ở trong vòng, khoảng cách từ Thỏ đuổi theo Rùa giảm đi đúng `1` nút sau mỗi lượt (`2 - 1 = 1`). Vì khoảng cách giảm từng bước một, Thỏ không bao giờ "nhảy vọt" qua đầu Rùa được mà chắc chắn sẽ đụng trúng Rùa ở một nút nào đó.

```csharp tab
bool HasCycle(ListNode? head)
{
    var slow = head;
    var fast = head;
    while (fast != null && fast.Next != null)
    {
        slow = slow!.Next;
        fast = fast.Next.Next;
        if (slow == fast) return true;
    }
    return false;
}

var a = new ListNode(3); var b = new ListNode(2);
var c = new ListNode(0); var d = new ListNode(-4);
a.Next = b; b.Next = c; c.Next = d; d.Next = b;
Console.WriteLine(HasCycle(a));                                // True
Console.WriteLine(HasCycle(new ListNode(1, new ListNode(2)))); // False
```

```python tab
def has_cycle(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False

a, b, c, d = ListNode(3), ListNode(2), ListNode(0), ListNode(-4)
a.next, b.next, c.next, d.next = b, c, d, b
print(has_cycle(a))                          # True
print(has_cycle(ListNode(1, ListNode(2))))   # False
```

Chạy thử bằng tay trên chuỗi `3 -> 2 -> 0 -> -4` (nút `-4` nối về `2`):

| Lượt | slow | fast | Gặp nhau chưa? |
|---|---|---|---|
| 0 | 3 | 3 | cùng xuất phát |
| 1 | 2 | 0 | chưa |
| 2 | 0 | 2 | chưa |
| 3 | -4 | -4 | trùng rồi, trả về true |

Chỉ cần hai biến con trỏ nên bộ nhớ gọn về **O(1)**, thời gian vẫn giữ nguyên **O(n)** (từ lúc Rùa vào vòng, Thỏ chỉ cần tối đa một vòng là bắt kịp). Ở bản C#, dấu `!` trong `slow!.Next` báo cho trình biên dịch biết `slow` chắc chắn khác `null`, vì Thỏ chạy trước mà vẫn còn nút thì Rùa đi sau hiển nhiên cũng còn.

> **Lỗi hay sập chương trình:** Trong điều kiện vòng lặp, nếu chỉ kiểm tra `while (fast != null)` mà quên `fast.Next != null`, ngay lúc `fast` đứng ở nút cuối cùng, lệnh `fast.Next.Next` sẽ lập tức nổ `NullReferenceException` (C#) hoặc `AttributeError` (Python).

## Cách dẫn chuyện trong buổi phỏng vấn

Lộ trình trả lời đẹp nhất là bắt đầu bằng `HashSet` (đơn giản, rõ ràng, dễ bảo trì), rồi khi được yêu cầu tối ưu bộ nhớ mới giới thiệu Rùa và Thỏ. Đừng chỉ đọc thuộc lòng code; hãy giải thích ngắn gọn lý do Thỏ không thể nhảy qua mặt Rùa (vì tốc độ chênh lệch đúng bằng 1 mỗi lượt). Đó là chi tiết chứng minh bạn hiểu thật sự chứ không học vẹt.

## Thử thách nối tiếp: Tìm đúng nút mở đầu của vòng lặp

Nếu phát hiện có vòng, hãy trả về chính nút nơi vòng lặp bắt đầu (với ví dụ đầu tiên là nút có giá trị `2`). Không có vòng thì trả `null`. Đây là câu hỏi follow-up rất hay gặp ngay sau khi bạn làm xong bài gốc.

<details>
<summary>Xem đáp án gợi ý</summary>

Ngay tại thời điểm `slow` và `fast` gặp nhau trong vòng, hãy giữ nguyên một con trỏ ở điểm gặp đó và đặt con trỏ thứ hai về lại `head`. Cho cả hai cùng bước chậm **1 nút mỗi lượt**. Bằng một phép biến đổi khoảng cách đơn giản, điểm mà hai con trỏ gặp lại nhau chính xác là nút cửa ngõ bước vào vòng.

```csharp tab
ListNode? CycleStart(ListNode? head)
{
    var slow = head;
    var fast = head;
    while (fast != null && fast.Next != null)
    {
        slow = slow!.Next;
        fast = fast.Next.Next;
        if (slow == fast)
        {
            var p = head;
            while (p != slow)
            {
                p = p!.Next;
                slow = slow!.Next;
            }
            return p;
        }
    }
    return null;
}

var a = new ListNode(3); var b = new ListNode(2);
var c = new ListNode(0); var d = new ListNode(-4);
a.Next = b; b.Next = c; c.Next = d; d.Next = b;
Console.WriteLine(CycleStart(a)?.Val); // 2
```

```python tab
def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            p = head
            while p is not slow:
                p = p.next
                slow = slow.next
            return p
    return None

a, b, c, d = ListNode(3), ListNode(2), ListNode(0), ListNode(-4)
a.next, b.next, c.next, d.next = b, c, d, b
print(cycle_start(a).val)  # 2
```

</details>
