---
title: "Binary Tree Traversal: bốn cách duyệt cây nhị phân"
description: "Làm chủ 4 kiểu duyệt cây nhị phân kinh điển: Preorder, Inorder, Postorder bằng đệ quy và Level Order bằng hàng đợi BFS, kèm định nghĩa TreeNode trong C# và Python."
section: "Cây"
order: 20
difficulty: "Dễ"
tags: ["cây nhị phân", "binary tree", "đệ quy", "bfs", "phỏng vấn"]
---

Cây nhị phân (binary tree) xuất hiện rất thường xuyên cả trong đề phỏng vấn lẫn kiến trúc game: mỗi nút (node) có tối đa hai nhánh con là `Left` và `Right`. Chẳng hạn với một **cây kỹ năng (Skill Tree)** trong game RPG:
- Khi cần vẽ bảng kỹ năng theo từng tầng từ trên xuống dưới, bạn duyệt theo tầng (**Level Order**).
- Khi cần lưu cấu trúc cây ra file save rồi dựng lại y hệt, bạn duyệt từ gốc xuống trước (**Preorder**).
- Khi cần tính tổng điểm đã nâng cho cả một nhánh kỹ năng (phải biết tổng của hai nhánh con trước rồi mới cộng vào nút cha), bạn dùng **Postorder**.

Dưới đây là một cây 5 nút cùng kết quả của cả bốn kiểu duyệt để bạn dễ hình dung ngay từ đầu:

```text
Cây ví dụ:
        1
       / \
      2   3
     / \
    4   5

Preorder:    1 2 4 5 3
Inorder:     4 2 5 1 3
Postorder:   4 5 2 3 1
Level order: 1 2 3 4 5
```

## Khai báo nút `TreeNode`

Cũng giống `ListNode` ở phần danh sách liên kết, ta tự định nghĩa class `TreeNode`. Lưu ý cho bản C# dùng top-level statements: phần khai báo `class TreeNode` phải đặt ở **cuối file** (sau đoạn code chạy) để tránh lỗi `CS8803`.

```csharp tab
var root = new TreeNode(1,
    new TreeNode(2, new TreeNode(4), new TreeNode(5)),
    new TreeNode(3));

class TreeNode
{
    public int Val;
    public TreeNode? Left, Right;

    public TreeNode(int val, TreeNode? left = null, TreeNode? right = null)
    {
        Val = val;
        Left = left;
        Right = right;
    }
}
```

```python tab
class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

root = TreeNode(1,
                TreeNode(2, TreeNode(4), TreeNode(5)),
                TreeNode(3))
```

## Bộ ba duyệt theo chiều sâu: Preorder, Inorder, Postorder

Nhiều người mới học rất hay nhầm lẫn thứ tự của ba cái tên tiếng Anh này. Thật ra có một mẹo nhớ siêu dễ: nhánh `Left` luôn đi trước `Right`, còn các tiền tố **Pre, In, Post** chỉ đơn giản cho biết **vị trí của nút Gốc** nằm ở đâu:

- **Pre**order (trước): **Gốc** -> Trái -> Phải
- **In**order (giữa): Trái -> **Gốc** -> Phải
- **Post**order (sau): Trái -> Phải -> **Gốc**

Viết bằng đệ quy thì cả ba hàm giống hệt nhau, chỉ khác đúng một chỗ duy nhất là đặt dòng ghi nhận `node.Val` ở đầu, ở giữa hay ở cuối.

```csharp tab
void Preorder(TreeNode? node, List<int> result)
{
    if (node == null) return;
    result.Add(node.Val);
    Preorder(node.Left, result);
    Preorder(node.Right, result);
}

void Inorder(TreeNode? node, List<int> result)
{
    if (node == null) return;
    Inorder(node.Left, result);
    result.Add(node.Val);
    Inorder(node.Right, result);
}

void Postorder(TreeNode? node, List<int> result)
{
    if (node == null) return;
    Postorder(node.Left, result);
    Postorder(node.Right, result);
    result.Add(node.Val);
}

var pre = new List<int>();
Preorder(root, pre);
Console.WriteLine(string.Join(" ", pre)); // 1 2 4 5 3

var ino = new List<int>();
Inorder(root, ino);
Console.WriteLine(string.Join(" ", ino)); // 4 2 5 1 3

var post = new List<int>();
Postorder(root, post);
Console.WriteLine(string.Join(" ", post)); // 4 5 2 3 1
```

```python tab
def preorder(node, result):
    if node is None:
        return
    result.append(node.val)
    preorder(node.left, result)
    preorder(node.right, result)

def inorder(node, result):
    if node is None:
        return
    inorder(node.left, result)
    result.append(node.val)
    inorder(node.right, result)

def postorder(node, result):
    if node is None:
        return
    postorder(node.left, result)
    postorder(node.right, result)
    result.append(node.val)

for walk in (preorder, inorder, postorder):
    result = []
    walk(root, result)
    print(*result)
# 1 2 4 5 3
# 4 2 5 1 3
# 4 5 2 3 1
```

Mỗi nút chỉ được đi qua đúng một lần nên thời gian luôn là **O(n)**. Bộ nhớ phụ thuộc vào độ sâu ngăn xếp đệ quy là **O(h)**, với `h` là chiều cao của cây (cây cân bằng thì `h = log n`, nhưng nếu cây bị lệch hẳn sang một bên như một đường thẳng thì `h = n`).

Một tính chất rất hay được hỏi kèm: nếu đó là **Cây nhị phân tìm kiếm (BST)** (mọi nút bên trái đều nhỏ hơn gốc, bên phải lớn hơn gốc), thì duyệt **Inorder** sẽ tự động trả ra các giá trị theo thứ tự **tăng dần**.

> **Lỗi hay gặp:** Quên dòng điều kiện dừng `if (node == null) return;`. Khi đi tới nút lá, lời gọi tiếp theo nhận `node.Left` là `null` và cố đọc `.Val`, gây ngay `NullReferenceException` trong C# hoặc `AttributeError` trong Python.

## Duyệt theo từng tầng (Level Order) bằng Hàng đợi

Nếu ba kiểu trên là DFS, thì **Level Order** chính là BFS áp dụng lên cây: quét sạch tầng 1, rồi tới toàn bộ tầng 2, rồi tầng 3. Vì cần nguyên tắc "vào trước ra trước", ta dùng một **hàng đợi (Queue)**: mỗi lần lấy một nút ở đầu hàng đợi ra ghi kết quả, rồi xếp lần lượt con trái và con phải của nó vào cuối hàng đợi.

```csharp tab
List<int> LevelOrder(TreeNode? root)
{
    var result = new List<int>();
    if (root == null) return result;

    var queue = new Queue<TreeNode>();
    queue.Enqueue(root);
    while (queue.Count > 0)
    {
        var node = queue.Dequeue();
        result.Add(node.Val);
        if (node.Left != null) queue.Enqueue(node.Left);
        if (node.Right != null) queue.Enqueue(node.Right);
    }
    return result;
}

Console.WriteLine(string.Join(" ", LevelOrder(root))); // 1 2 3 4 5
```

```python tab
from collections import deque

def level_order(root):
    result = []
    if root is None:
        return result

    queue = deque([root])
    while queue:
        node = queue.popleft()
        result.append(node.val)
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    return result

print(*level_order(root))  # 1 2 3 4 5
```

Quan sát hàng đợi thay đổi ở từng nhịp:

| Lấy từ đầu hàng đợi | Đẩy thêm vào cuối | Hàng đợi sau bước | Kết quả hiện có |
|---|---|---|---|
| 1 | 2, 3 | 2, 3 | 1 |
| 2 | 4, 5 | 3, 4, 5 | 1 2 |
| 3 | không có | 4, 5 | 1 2 3 |
| 4 | không có | 5 | 1 2 3 4 |
| 5 | không có | rỗng | 1 2 3 4 5 |

Thời gian vẫn là **O(n)**, còn bộ nhớ là **O(w)** với `w` là bề rộng lớn nhất (số nút tối đa trên một tầng) của cây.

> **Lỗi dùng nhầm cấu trúc dữ liệu:** Nếu bạn tiện tay dùng `Stack` (hoặc `list.pop()` trong Python) thay cho `Queue`, nút vào sau lại bị lôi ra trước. Thứ tự sẽ biến thành `1 3 2 5 4`, mất hoàn toàn ý nghĩa duyệt theo tầng.

## Mẹo ghi điểm khi phỏng vấn về cây

- Trước khi viết một dòng code nào, cứ vẽ nhanh một cây nhỏ 5 nút ra nháp rồi tự liệt kê tay cả 4 dãy kết quả để chắc chắn không nhầm thứ tự.
- Chuẩn bị sẵn câu hỏi nâng cao rất quen thuộc: "Viết Preorder mà không dùng đệ quy thì làm sao?". Câu trả lời là dùng một `Stack`: lấy nút ra xử lý, sau đó đẩy **con phải vào trước, con trái vào sau** để khi `Pop` thì con trái luôn được lấy ra trước.

## Bài tập: Tính độ sâu lớn nhất của cây

Viết hàm trả về độ sâu lớn nhất (Max Depth) của cây nhị phân, tức là số nút nằm trên đường đi dài nhất từ gốc tới một nút lá. Với cây ví dụ ở đầu bài, kết quả là `3` (theo đường `1 -> 2 -> 4` hoặc `1 -> 2 -> 5`).

<details>
<summary>Xem đáp án gợi ý</summary>

Để biết chiều cao của một nút, bạn phải hỏi chiều cao của nhánh con trái và nhánh con phải trước, chọn bên cao hơn rồi cộng thêm `1` (tính cả chính nút hiện tại). Nhìn kỹ sẽ thấy đây chính là khuôn mẫu của **Postorder**.

```csharp tab
int MaxDepth(TreeNode? node)
{
    if (node == null) return 0;
    return 1 + Math.Max(MaxDepth(node.Left), MaxDepth(node.Right));
}

Console.WriteLine(MaxDepth(root)); // 3
```

```python tab
def max_depth(node):
    if node is None:
        return 0
    return 1 + max(max_depth(node.left), max_depth(node.right))

print(max_depth(root))  # 3
```

</details>
