---
title: "BFS trên lưới: tìm đường ngắn nhất cho AI trong game tilemap"
description: "Cách dùng thuật toán BFS (tìm kiếm theo chiều rộng) với hàng đợi để tìm đường đi ngắn nhất trên bản đồ lưới ô vuông có chướng ngại vật, kèm bài tập truy vết đường đi bằng C# và Python."
section: "Đồ thị và lưới"
order: 18
difficulty: "Trung bình"
tags: ["bfs", "lưới", "tilemap", "pathfinding", "hàng đợi", "phỏng vấn"]
---

Nếu bạn từng làm game roguelike, game chiến thuật theo lượt hay chỉ đơn giản là một màn chơi 2D dạng tilemap, sớm muộn bạn cũng gặp bài toán này: quái vật đang đứng ở ô `S`, người chơi ở ô `E`, giữa hai người là các ô sàn trống `.` và tường đá `#`. Mỗi lượt quái bước sang một trong bốn ô kề cạnh (lên, xuống, trái, phải) và không đi xuyên tường. Hãy tìm số bước **ít nhất** để quái đuổi kịp người chơi, hoặc trả về `-1` nếu bị tường chặn kín.

```text
Bản đồ đầu vào:
S . . #
# # . #
. . . .
. # # E

Đầu ra: 6   (phải, phải, xuống, xuống, phải, xuống)
```

## Vì sao DFS không dùng để tìm đường ngắn nhất?

Nhiều bạn quen viết đệ quy hay thử đi sâu theo một hướng bằng DFS (duyệt theo chiều sâu), đụng tường thì quay lui rồi ghi nhận độ dài đường ngắn nhất. Cách đó có thể tìm ra *một* đường tới đích rất nhanh, nhưng nó không hề đảm bảo đó là đường ngắn nhất. Muốn chắc chắn ngắn nhất bằng DFS, bạn phải thử mọi đường đi có thể trên bản đồ. Chỉ riêng một căn phòng trống 20 x 20 ô thôi, số lượng đường đi khác nhau đã lớn tới mức máy chạy tới sáng cũng chưa xong.

## Trực giác BFS: Thả một viên sỏi xuống mặt nước

BFS (Breadth-First Search, duyệt theo chiều rộng) giải quyết bài toán này cực kỳ thanh thoát. Hãy tưởng tượng bạn thả một viên sỏi ngay tại vị trí con quái đứng: gợn sóng sẽ lan đều ra từng vòng một.
- Vòng 1 chạm tất cả các ô cách quái đúng 1 bước.
- Vòng 2 chạm tất cả các ô cách quái đúng 2 bước.
- Vòng 3 chạm các ô cách 3 bước, cứ thế lan dần.

Vì sóng luôn lan xong hết vòng `d` rồi mới tới vòng `d + 1`, **lần đầu tiên gợn sóng chạm vào người chơi chắc chắn là đường đi ngắn nhất**.

Để mô phỏng gợn sóng này trong code, ta cần đúng hai món:
1. **Hàng đợi (Queue):** vào trước ra trước (FIFO), đảm bảo toàn bộ ô ở khoảng cách `d` luôn được lấy ra xử lý trước các ô ở khoảng cách `d + 1`.
2. **Bảng khoảng cách `dist`:** khởi tạo toàn bộ là `-1` (chưa ghé thăm). Bảng này làm luôn hai nhiệm vụ: vừa lưu số bước ngắn nhất tới từng ô, vừa đánh dấu ô đó đã vào hàng đợi hay chưa.

```csharp tab
int ShortestPath(string[] grid, (int r, int c) start, (int r, int c) goal)
{
    int rows = grid.Length, cols = grid[0].Length;
    var dist = new int[rows, cols];
    for (int i = 0; i < rows; i++)
        for (int j = 0; j < cols; j++)
            dist[i, j] = -1;

    int[] dr = { 1, -1, 0, 0 };
    int[] dc = { 0, 0, 1, -1 };
    var queue = new Queue<(int r, int c)>();
    queue.Enqueue(start);
    dist[start.r, start.c] = 0;

    while (queue.Count > 0)
    {
        var (r, c) = queue.Dequeue();
        if ((r, c) == goal) return dist[r, c];

        for (int d = 0; d < 4; d++)
        {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
            if (grid[nr][nc] == '#' || dist[nr, nc] != -1) continue;

            dist[nr, nc] = dist[r, c] + 1;
            queue.Enqueue((nr, nc));
        }
    }
    return -1;
}

string[] map = { "S..#", "##.#", "....", ".##E" };
Console.WriteLine(ShortestPath(map, (0, 0), (3, 3))); // 6
```

```python tab
from collections import deque

def shortest_path(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque([start])
    dist[start[0]][start[1]] = 0

    while queue:
        r, c = queue.popleft()
        if (r, c) == goal:
            return dist[r][c]

        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if not (0 <= nr < rows and 0 <= nc < cols):
                continue
            if grid[nr][nc] == "#" or dist[nr][nc] != -1:
                continue

            dist[nr][nc] = dist[r][c] + 1
            queue.append((nr, nc))
    return -1

game_map = ["S..#", "##.#", "....", ".##E"]
print(shortest_path(game_map, (0, 0), (3, 3)))  # 6
```

Mẹo nhỏ bên Python: luôn dùng `collections.deque` với `popleft()` để lấy phần tử đầu trong **O(1)**. Nếu dùng `list.pop(0)`, mỗi lần lấy ra Python phải dịch toàn bộ phần tử phía sau lên một ô, tốn O(n) và làm BFS chậm đi rõ rệt trên map lớn.

Nhìn lại từng lớp sóng lan trên bản đồ ví dụ (tọa độ `(hàng, cột)`):

| Số bước | Các ô chạm tới ở lớp này |
|---|---|
| 0 | (0, 0) |
| 1 | (0, 1) |
| 2 | (0, 2) |
| 3 | (1, 2) |
| 4 | (2, 2) |
| 5 | (2, 1), (2, 3) |
| 6 | (2, 0), (3, 3) là đích E |

Mỗi ô trên bản đồ chỉ bước vào hàng đợi tối đa một lần, nên độ phức tạp đạt **O(R x C)** cho cả thời gian lẫn bộ nhớ (với `R` là số hàng, `C` là số cột).

## Hai lỗi tinh vi dân làm game hay gặp khi code BFS

> **Đánh dấu đã thăm lúc lấy ra thay vì lúc cho vào:** Nếu bạn đợi tới lúc `Dequeue` mới gán `dist`, hai ô hàng xóm cùng nhìn thấy một ô trống sẽ đẩy ô đó vào hàng đợi tới hai lần. Trên bản đồ trống rộng rãi, hiệu ứng dây chuyền làm hàng đợi phình to gấp bội, gây tụt FPS nặng (hoặc bị Time Limit Exceeded khi thi thuật toán). Luôn đánh dấu `dist` ngay trước lúc `Enqueue`.

> **Kiểm tra tường trước khi kiểm tra biên lưới:** Giả sử `nr = -1` và bạn viết `grid[nr][nc] == '#'` trước điều kiện biên. Trong C#, chương trình báo ngay `IndexOutOfRangeException` nên bạn phát hiện sớm. Còn trong Python, `grid[-1]` lại âm thầm đọc hàng cuối cùng của bản đồ mà không báo lỗi gì, tạo ra cảnh con quái tự nhiên "dịch chuyển" xuyên mép bản đồ sang phía đối diện!

## Từ BFS ra sản phẩm thật và buổi phỏng vấn

Trong phỏng vấn, hãy giải thích rõ điều kiện để BFS hoạt động: **mọi bước đi đều có chi phí bằng nhau** (1 ô = 1 bước). Khi bản đồ game có thêm địa hình nặng nhẹ khác nhau (sàn đá tốn 1 điểm thể lực, đầm lầy tốn 3 điểm), bạn sẽ nâng cấp lên **Dijkstra**. Còn trong các game RPG hoặc RTS thật có hàng nghìn ô tilemap, người ta hay dùng **A*** (thực chất là BFS/Dijkstra có gắn thêm hàm ước lượng khoảng cách tới mục tiêu để sóng chỉ ưu tiên lan về phía người chơi).

Ngoài ra, đừng quên hỏi người phỏng vấn xem nhân vật có được phép đi chéo không. Nếu được đi 8 hướng, bạn chỉ cần bổ sung 4 vector chéo `(1, 1), (1, -1), (-1, 1), (-1, -1)` vào mảng hướng, toàn bộ logic còn lại không đổi một dòng nào.

## Bài tập thực chiến: Truy vết đường đi cho AI

Chỉ biết khoảng cách là `6` thì con quái vẫn đứng đực ra đó, vì nó chưa biết ô tiếp theo cần bước tới là ô nào. Hãy nâng cấp hàm trên để trả về danh sách toàn bộ tọa độ từ `S` đến `E` (trả về mảng rỗng nếu bị chặn đường). Khi đó, phần tử thứ hai trong danh sách chính là ô tiếp theo quái cần di chuyển.

<details>
<summary>Xem đáp án gợi ý</summary>

Thay vì chỉ lưu số bước, mỗi khi mở rộng sang một ô mới `next`, ta lưu lại ô cha `parent[next] = cur` đã dẫn đường tới nó. Khi chạm đích `goal`, chỉ cần lần ngược từ `goal` theo bảng `parent` về tới `start`, rồi đảo ngược danh sách lại là có đường đi xuôi.

```csharp tab
List<(int r, int c)> FindPath(string[] grid, (int r, int c) start, (int r, int c) goal)
{
    int rows = grid.Length, cols = grid[0].Length;
    int[] dr = { 1, -1, 0, 0 };
    int[] dc = { 0, 0, 1, -1 };
    var parent = new Dictionary<(int r, int c), (int r, int c)>();
    parent[start] = start;
    var queue = new Queue<(int r, int c)>();
    queue.Enqueue(start);

    while (queue.Count > 0)
    {
        var cur = queue.Dequeue();
        if (cur == goal) break;
        for (int d = 0; d < 4; d++)
        {
            var next = (r: cur.r + dr[d], c: cur.c + dc[d]);
            if (next.r < 0 || next.r >= rows || next.c < 0 || next.c >= cols) continue;
            if (grid[next.r][next.c] == '#' || parent.ContainsKey(next)) continue;
            parent[next] = cur;
            queue.Enqueue(next);
        }
    }

    var path = new List<(int r, int c)>();
    if (!parent.ContainsKey(goal)) return path;
    for (var p = goal; p != start; p = parent[p]) path.Add(p);
    path.Add(start);
    path.Reverse();
    return path;
}

string[] map = { "S..#", "##.#", "....", ".##E" };
Console.WriteLine(string.Join(" ", FindPath(map, (0, 0), (3, 3))));
// (0, 0) (0, 1) (0, 2) (1, 2) (2, 2) (2, 3) (3, 3)
```

```python tab
from collections import deque

def find_path(grid, start, goal):
    rows, cols = len(grid), len(grid[0])
    parent = {start: start}
    queue = deque([start])

    while queue:
        cur = queue.popleft()
        if cur == goal:
            break
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = cur[0] + dr, cur[1] + dc
            if not (0 <= nr < rows and 0 <= nc < cols):
                continue
            if grid[nr][nc] == "#" or (nr, nc) in parent:
                continue
            parent[(nr, nc)] = cur
            queue.append((nr, nc))

    if goal not in parent:
        return []
    path = [goal]
    while path[-1] != start:
        path.append(parent[path[-1]])
    path.reverse()
    return path

game_map = ["S..#", "##.#", "....", ".##E"]
print(" ".join(map(str, find_path(game_map, (0, 0), (3, 3)))))
# (0, 0) (0, 1) (0, 2) (1, 2) (2, 2) (2, 3) (3, 3)
```

</details>
