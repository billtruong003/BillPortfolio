---
title: "3 vùng Working Tree, Staging Area, Repository và cách Commit sạch"
description: "Hiểu rõ vòng đời thay đổi qua Working Tree, Staging Area và Repository, thành thạo git status, git add -p, git commit và đọc lịch sử trực quan với git log --oneline --graph."
section: "Nền tảng"
order: 2
tags: ["git", "staging area", "commit", "git add -p", "git log"]
---

Có bao giờ bạn ngồi sửa một lỗi điều khiển nhân vật, tiện tay đổi luôn màu nút bấm UI, rồi lại sửa thêm một dòng typo trong file cấu hình, đến lúc commit thì lỡ gộp hết thành một cục mang tên `fix stuff` không? Hầu như ai mới dùng Git cũng đi qua giai đoạn đó, chủ yếu vì ta chưa tận dụng đúng **Staging Area**.

Thay vì gõ `git add .` theo quán tính rồi phó mặc cho số phận, hiểu rõ 3 vùng lưu trữ của Git sẽ giúp từng commit của bạn gọn gàng, dễ review và dễ quay lui khi cần.

## 1. Ba vùng cốt lõi trong một repo Git

Mỗi file trong dự án của bạn luôn nằm ở một (hoặc đi qua lần lượt) trong 3 trạng thái chính:

```text
Working Tree                 Staging Area (Index)           Local Repository (.git)
[Thư mục code bạn đang sửa]  [Hộp chuẩn bị đóng gói]        [Lịch sử commit đã chốt]
         │                            │                               │
         │──── git add ──────────────>│                               │
         │                            │──── git commit ──────────────>│
         │<───────────────────────────│<──── git switch / restore ────│
```

- **Working Tree (Working Directory):** Chính là các file bạn nhìn thấy và đang gõ code hằng ngày trong VS Code, Rider hay Unity.
- **Staging Area (còn gọi là Index):** Vùng đệm nằm giữa. Bạn chọn lọc chính xác *những thay đổi nào* sẽ đi vào snapshot kế tiếp rồi đặt vào đây.
- **Local Repository:** Kho lịch sử nằm trong `.git`. Một khi đã chạy `git commit`, snapshot đó được niêm phong với một mã định danh SHA duy nhất.

Lý do Git sinh ra thêm Staging Area rất thực tế: công việc lập trình hiếm khi thẳng tắp. Bạn thường đụng chạm nhiều chỗ trong lúc tìm bug. Staging Area cho phép bạn nhặt đúng mấy dòng sửa bug để đóng gói thành commit thứ nhất, rồi nhặt mấy dòng chỉnh UI thành commit thứ hai, hoàn toàn độc lập nhau.

## 2. Đọc tình trạng repo với `git status` và `git diff`

Lệnh bạn nên gõ nhiều nhất trong ngày là `git status`. Nó không làm thay đổi bất kỳ file nào, chỉ cho bạn biết mọi thứ đang đứng ở đâu:

```bash
git status
```

Nếu thích góc nhìn ngắn gọn không chiếm hết màn hình terminal, thêm cờ `-sb` (short + branch):

```bash
git status -sb
```

Kết quả sẽ rất gọn:

```text
## main
 M Assets/Scripts/PlayerController.cs
A  Assets/Scripts/DashAbility.cs
?? notes.txt
```

Cách đọc 2 cột ký tự đầu dòng cực kỳ dễ nhớ (cột trái là trạng thái ở **Staging**, cột phải là trạng thái ở **Working Tree**):

- `M` ở cột phải: file đã sửa trong Working Tree nhưng chưa `git add`.
- `A` ở cột trái: file mới đã được đưa vào Staging.
- `??`: file mới hoàn toàn (untracked), Git chưa theo dõi.

Để soi từng dòng thay đổi trước khi quyết định đóng gói:

```bash
# Xem những gì vừa sửa nhưng CHƯA đưa vào Staging
git diff

# Xem những gì ĐÃ nằm trong Staging và chuẩn bị được commit
git diff --staged
```

## 3. Đưa code vào Staging: đừng chỉ biết `git add .`

Thông thường bạn hay dùng `git add <file>` để chọn từng file riêng lẻ:

```bash
git add Assets/Scripts/PlayerController.cs
```

Nhưng vũ khí bí mật giúp lịch sử commit đẹp như mơ là `git add -p` (viết tắt của `--patch`). Giả sử trong cùng một file `PlayerController.cs`, bạn vừa sửa tốc độ nhảy ở dòng 40, vừa thêm một dòng `Debug.Log` tạm ở dòng 120. Thay vì add cả file (kéo theo luôn dòng debug rác), bạn chạy:

```bash
git add -p Assets/Scripts/PlayerController.cs
```

Git sẽ chia nhỏ các đoạn thay đổi (gọi là **hunk**) và hỏi bạn từng khúc một với menu nhỏ ở cuối màn hình:

- `y`: đồng ý đưa đoạn này vào Staging.
- `n`: bỏ qua đoạn này, giữ lại ở Working Tree.
- `s`: tách nhỏ hunk hiện tại ra thêm nếu hai chỗ sửa nằm hơi gần nhau.
- `q`: dừng phiên chọn, vẫn giữ các đoạn bạn đã bấm `y` trước đó.

Tập dùng `git add -p` khoảng một tuần, bạn sẽ thấy số lần lỡ tay commit nhầm code debug hay file thử nghiệm giảm gần như về 0.

## 4. Chốt snapshot với `git commit`

Khi đã soi lại `git diff --staged` thấy mọi thứ sạch sẽ, hãy chốt commit kèm một thông điệp nói rõ **tại sao** hoặc **làm gì**:

```bash
git commit -m "Fix player double jump reset when touching wall"
```

Nếu cần giải thích kỹ hơn (nhất là khi sửa bug phức tạp trong hệ thống vật lý hay API thanh toán), cứ gõ `git commit` không kèm `-m`. Trình soạn thảo sẽ bật lên để bạn viết dòng tiêu đề ngắn ở dòng 1 (khoảng 50 ký tự), chừa trống dòng 2, rồi mô tả chi tiết nguyên nhân và cách xử lý từ dòng 3 trở đi.

> **Mẹo nhỏ khi lỡ gõ sai chính tả commit message vừa tạo:** nếu bạn **chưa push** lên remote, chạy `git commit --amend -m "Thông điệp mới"` để sửa lại ngay commit gần nhất mà không đẻ thêm commit thừa.

## 5. Đọc lịch sử bằng `git log` sao cho dễ nhìn

Lệnh `git log` mặc định in ra khá dài, mỗi commit chiếm 5 tới 6 dòng nên rất khó bao quát toàn cảnh dự án. Trong công việc hằng ngày, Bill gần như luôn dùng biến thể ngắn gọn này:

```bash
git log --oneline --graph --decorate --all -n 15
```

Giải thích nhanh từng cờ:

- `--oneline`: ép mỗi commit gọn lại trên 1 dòng gồm mã hash rút gọn + tiêu đề.
- `--graph`: vẽ luôn sơ đồ phân nhánh và gộp nhánh bằng ký tự ASCII bên trái.
- `--decorate`: hiển thị rõ tên nhánh (`main`, `origin/main`) và `HEAD` đang trỏ vào đâu.
- `--all`: hiện lịch sử của tất cả nhánh chứ không riêng nhánh đang đứng.
- `-n 15`: giới hạn 15 commit mới nhất cho đỡ trôi màn hình.

Nếu thấy gõ dài quá, tạo ngay một alias trong Git dùng cả đời:

```bash
git config --global alias.lg "log --oneline --graph --decorate --all"
```

Từ giờ chỉ cần gõ `git lg` là có ngay bản đồ lịch sử gọn gàng. Còn muốn soi chi tiết nội dung một commit cụ thể theo mã hash của nó:

```bash
git show a1b2c3d
```

## Thử nhanh một vòng tay quen

Giả sử bạn đang làm việc trên một repo web hoặc Unity và sửa đồng thời 2 file `ScoreManager.cs` và `ShopUI.cs`. Thứ tự chuẩn để tách thành 2 commit gọn gàng sẽ là:

1. Chạy `git status -sb` để xác nhận danh sách file đang đổi.
2. Chạy `git add -p ScoreManager.cs` để duyệt kỹ từng thay đổi về tính điểm.
3. Soi nhanh `git diff --staged` rồi `git commit -m "Cap combo multiplier at 5x"`.
4. Lặp lại cho `ShopUI.cs` ở commit thứ hai.
5. Gõ `git lg -n 5` để ngắm hai commit vừa chốt nằm ngay ngắn trên dòng lịch sử.

Giờ bạn đã kiểm soát được những gì đi vào commit. Nhưng còn những thứ **tuyệt đối không bao giờ nên lọt vào repo** như thư mục `Library/` nặng vài GB của Unity, `node_modules/` hay file `.env` chứa khóa bí mật thì sao? Câu trả lời nằm ngay ở bài [Quy tắc .gitignore và xử lý file nhạy cảm](/docs/git/gitignore-va-file-nhay-cam).
