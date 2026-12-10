---
title: "Number of Islands: đếm đảo và thuật toán tô loang (Flood Fill)"
description: "Giải bài toán đếm số đảo (Number of Islands) và tìm cụm ô liên thông trong game tilemap, Match-3 bằng Flood Fill: so sánh DFS đệ quy và BFS hàng đợi tránh tràn stack trong C# và Python."
section: "Đồ thị và lưới"
order: 19
difficulty: "Trung bình"
tags: ["dfs", "bfs", "flood fill", "tilemap", "lưới", "phỏng vấn"]
---

Khi làm game, bạn sẽ gặp cùng một câu hỏi lặp đi lặp lại dưới nhiều vỏ bọc khác nhau:
- Trong game sinh tồn có bản đồ tạo ngẫu nhiên (procedural tilemap), có bao nhiêu hòn đảo tách biệt trên đại dương?
- Trong game giải đố Match-3, viên ngọc người chơi vừa bấm đang nối liền với bao nhiêu viên cùng màu xung quanh?
- Trong công cụ vẽ bản đồ, bấm công cụ "Xô sơn" (Paint Bucket) thì vùng gạch nào sẽ đổi màu?

Tất cả đều xoay quanh bài toán kinh điển **Number of Islands**: cho lưới 2D gồm `'1'` là đất liền và `'0'` là mặt nước. Các ô đất kề nhau theo 4 cạnh (lên, xuống, trái, phải) ghép thành một hòn đảo. Hãy đếm xem có bao nhiêu hòn đảo trên bản đồ.

```text
Đầu vào:
1 1 0 0 0
1 1 0 0 0
0 0 1 0 0
0 0 0 1 1

Đầu ra: 3
```

## Ý tưởng Xô Sơn (Flood Fill): Gặp đất là nhấn chìm cả đảo

Nếu cố nhìn từng ô rồi đối chiếu xem hàng xóm trên/trái đã thuộc đảo nào chưa, code sẽ rất rối và cực dễ đếm trùng khi một hòn đảo có hình chữ U hoặc chữ L.

Cách làm thanh lịch hơn nhiều là **Flood Fill (tô loang)**:
1. Quét từng ô từ trên xuống dưới, từ trái sang phải.
2. Hễ bước trúng một ô `'1'`, ta biết mình vừa khám phá ra một hòn đảo mới, lập tức tăng biến `count` thêm `1`.
3. Ngay tại đó, thả một "xô sơn" loang ra toàn bộ các ô đất liền kề với nó và đổi tất cả `'1'` thành `'0'` (tưởng tượng như nhấn chìm cả hòn đảo xuống biển sau khi đã ghi sổ). Nhờ vậy, khi vòng lặp quét qua những ô còn lại của đảo này, chúng đều đã là `'0'` nên không bao giờ bị đếm lần hai.

Mỗi ô trên bản đồ chỉ bị ghé và tô đúng một lần, nên tổng thời gian luôn là **O(R x C)** với `R`, `C` là kích thước lưới.

## Cách 1: DFS đệ quy (Cực ngắn gọn cho bảng trắng)

Viết hàm tô loang `Sink` bằng DFS đệ quy rất tự nhiên: nếu ô hiện tại ra ngoài biên hoặc không phải đất thì dừng; ngược lại đổi nó thành `'0'` rồi gọi đệ quy cho 4 ô xung quanh.

```csharp tab
int CountIslands(char[][] grid)
{
    int count = 0;
    for (int r = 0; r < grid.Length; r++)
        for (int c = 0; c < grid[r].Length; c++)
            if (grid[r][c] == '1')
            {
                count++;
                Sink(grid, r, c);
            }
    return count;
}

void Sink(char[][] grid, int r, int c)
{
    if (r < 0 || r >= grid.Length || c < 0 || c >= grid[r].Length) return;
    if (grid[r][c] != '1') return;
    grid[r][c] = '0';
    Sink(grid, r + 1, c);
    Sink(grid, r - 1, c);
    Sink(grid, r, c + 1);
    Sink(grid, r, c - 1);
}

char[][] map =
{
    "11000".ToCharArray(),
    "11000".ToCharArray(),
    "00100".ToCharArray(),
    "00011".ToCharArray(),
};
Console.WriteLine(CountIslands(map)); // 3
```

```python tab
def count_islands(grid):
    count = 0
    for r in range(len(grid)):
        for c in range(len(grid[r])):
            if grid[r][c] == "1":
                count += 1
                sink(grid, r, c)
    return count

def sink(grid, r, c):
    if not (0 <= r < len(grid) and 0 <= c < len(grid[r])):
        return
    if grid[r][c] != "1":
        return
    grid[r][c] = "0"
    sink(grid, r + 1, c)
    sink(grid, r - 1, c)
    sink(grid, r, c + 1)
    sink(grid, r, c - 1)

game_map = [list("11000"), list("11000"), list("00100"), list("00011")]
print(count_islands(game_map))  # 3
```

Kiểm tra nhanh 3 lần biến đếm tăng trên lưới ví dụ:

| Ô phát hiện đầu tiên | Toàn bộ ô bị nhấn chìm cùng đợt | count |
|---|---|---|
| (0, 0) | (0, 0), (1, 0), (1, 1), (0, 1) | 1 |
| (2, 2) | (2, 2) | 2 |
| (3, 3) | (3, 3), (3, 4) | 3 |

Chú ý ô `(2, 2)` và ô `(3, 3)` chỉ chạm chéo ở góc, không chung cạnh ngang hay dọc nên được tính là hai hòn đảo độc lập.

> **Khi nào DFS đệ quy làm sập game?** Bản đồ tilemap nhỏ 50 x 50 thì DFS chạy rất êm. Nhưng hãy thử ném vào một bản đồ thế giới mở 1000 x 1000 toàn đất liền: chuỗi gọi đệ quy `Sink` sẽ xếp chồng sâu tới hàng trăm nghìn tầng! Python sẽ lập tức ngắt ở khoảng 1000 tầng với `RecursionError`. Bên C# còn gắt hơn: `StackOverflowException` sẽ đóng sập tiến trình ngay lập tức mà `try/catch` cũng bó tay không cứu nổi.

## Cách 2: BFS dùng hàng đợi (An toàn trên bản đồ lớn)

Để miễn nhiễm với lỗi tràn stack, ta đưa công việc quản lý các ô chờ xử lý từ Call Stack ra bộ nhớ Heap bằng một `Queue` (hoặc một `Stack` tự khai báo). Hàng đợi trên Heap dư sức chứa hàng triệu tọa độ mà không bị giới hạn độ sâu đệ quy.

```csharp tab
int CountIslands(char[][] grid)
{
    int rows = grid.Length, cols = grid[0].Length, count = 0;
    int[] dr = { 1, -1, 0, 0 };
    int[] dc = { 0, 0, 1, -1 };
    var queue = new Queue<(int r, int c)>();

    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
        {
            if (grid[r][c] != '1') continue;
            count++;
            grid[r][c] = '0';
            queue.Enqueue((r, c));

            while (queue.Count > 0)
            {
                var (cr, cc) = queue.Dequeue();
                for (int d = 0; d < 4; d++)
                {
                    int nr = cr + dr[d], nc = cc + dc[d];
                    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                    if (grid[nr][nc] != '1') continue;
                    grid[nr][nc] = '0';
                    queue.Enqueue((nr, nc));
                }
            }
        }
    return count;
}

char[][] map =
{
    "11000".ToCharArray(),
    "11000".ToCharArray(),
    "00100".ToCharArray(),
    "00011".ToCharArray(),
};
Console.WriteLine(CountIslands(map)); // 3
```

```python tab
from collections import deque

def count_islands(grid):
    rows, cols, count = len(grid), len(grid[0]), 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "1":
                continue
            count += 1
            grid[r][c] = "0"
            queue = deque([(r, c)])
            while queue:
                cr, cc = queue.popleft()
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nr, nc = cr + dr, cc + dc
                    if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == "1":
                        grid[nr][nc] = "0"
                        queue.append((nr, nc))
    return count

game_map = [list("11000"), list("11000"), list("00100"), list("00011")]
print(count_islands(game_map))  # 3
```

Thời gian chạy vẫn là **O(R x C)**, bộ nhớ xấu nhất là **O(R x C)** cho hàng đợi.

> **Cẩn thận tác dụng phụ sửa trực tiếp dữ liệu:** Mẹo "nhấn chìm đảo" bằng cách ghi đè `'1'` thành `'0'` rất tiện để tiết kiệm mảng phụ, nhưng nó phá hủy hoàn toàn bản đồ đầu vào! Nếu hệ thống render hoặc vật lý trong game vẫn cần đọc lại mảng `map` sau khi đếm đảo, tuyệt đối đừng sửa thẳng lên lưới gốc. Hãy dùng một mảng `bool[,] visited` (hoặc `HashSet<(int, int)>`) tách biệt.

## Kinh nghiệm khi làm bài phỏng vấn

- Bạn hoàn toàn có thể viết DFS đệ quy trước cho nhanh và sạch, rồi chủ động chỉ ra rủi ro tràn stack trên lưới lớn và nói cách chuyển sang BFS/DFS lặp. Thái độ chủ động nhận biết giới hạn của code mình viết luôn tạo cảm giác rất tin cậy.
- Trước khi bắt đầu, nên hỏi lại hai câu nhỏ: "Hai ô chạm góc chéo có tính là cùng một đảo không?" và "Mình có được phép thay đổi trực tiếp mảng đầu vào không?".

## Bài tập game dev: Đếm kích thước cụm ngọc Match-3

Cho bàn chơi Match-3 lưu màu của mỗi viên ngọc bằng một ký tự (ví dụ `R`, `G`, `B`) và tọa độ một ô `(sr, sc)`. Viết hàm trả về tổng số viên ngọc cùng màu nối liền với ô đó theo 4 hướng, **không làm thay đổi bàn chơi gốc**.

```text
R R G
R G G
B G B

Ô (0, 0) trả về 3
Ô (1, 1) trả về 4
```

<details>
<summary>Xem đáp án gợi ý</summary>

```csharp tab
int ClusterSize(string[] board, int sr, int sc)
{
    char color = board[sr][sc];
    var visited = new HashSet<(int, int)> { (sr, sc) };
    var queue = new Queue<(int r, int c)>();
    queue.Enqueue((sr, sc));
    int[] dr = { 1, -1, 0, 0 };
    int[] dc = { 0, 0, 1, -1 };

    while (queue.Count > 0)
    {
        var (r, c) = queue.Dequeue();
        for (int d = 0; d < 4; d++)
        {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nr >= board.Length || nc < 0 || nc >= board[nr].Length) continue;
            if (board[nr][nc] != color || !visited.Add((nr, nc))) continue;
            queue.Enqueue((nr, nc));
        }
    }
    return visited.Count;
}

string[] board = { "RRG", "RGG", "BGB" };
Console.WriteLine(ClusterSize(board, 0, 0)); // 3
Console.WriteLine(ClusterSize(board, 1, 1)); // 4
```

```python tab
from collections import deque

def cluster_size(board, sr, sc):
    color = board[sr][sc]
    visited = {(sr, sc)}
    queue = deque([(sr, sc)])

    while queue:
        r, c = queue.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if not (0 <= nr < len(board) and 0 <= nc < len(board[nr])):
                continue
            if board[nr][nc] != color or (nr, nc) in visited:
                continue
            visited.add((nr, nc))
            queue.append((nr, nc))
    return len(visited)

board = ["RRG", "RGG", "BGB"]
print(cluster_size(board, 0, 0))  # 3
print(cluster_size(board, 1, 1))  # 4
```

</details>
