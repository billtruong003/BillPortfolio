---
title: "Merge trong Git: Fast-Forward, 3-Way Merge, --no-ff và --squash"
description: "Phân biệt rõ Fast-Forward merge và 3-Way merge commit, cách dùng git merge --no-ff và --squash, kèm bảng chọn chiến lược gộp nhánh phù hợp cho solo và team."
section: "Nhánh & Hợp nhất"
order: 5
tags: ["git", "merge", "fast-forward", "squash", "no-ff"]
---

Khi bạn vừa hoàn thành một tính năng trên nhánh `feat/shop-ui` rồi quay về `main` gõ `git merge feat/shop-ui`, chắc hẳn có lúc bạn để ý một điều khá lạ: lần thì Git báo `Fast-forward` rồi xong luôn trong tích tắc, lần khác nó lại bật trình soạn thảo hỏi commit message kiểu `Merge branch 'feat/shop-ui'`.

Đó không phải là hành vi ngẫu nhiên. Tùy vào hình dáng cây lịch sử lúc đó, Git sẽ tự động chọn một trong hai cơ chế gộp nhánh: **Fast-Forward** hoặc **3-Way Merge**.

## 1. Fast-Forward Merge: trượt thẳng con trỏ về phía trước

Hãy tưởng tượng bạn tách nhánh `feat/shop-ui` từ `main` tại commit `C2`, rồi tạo thêm hai commit `C3` và `C4`. Trong suốt thời gian đó, **không có ai commit thêm gì vào `main` cả**.

```text
Trước khi merge:
(C1) ◄─── (C2) ◄─── (C3) ◄─── (C4)
           ▲                   ▲
         main             feat/shop-ui

Sau khi chạy git merge feat/shop-ui (Fast-Forward):
(C1) ◄─── (C2) ◄─── (C3) ◄─── (C4)
                               ▲
                         main, feat/shop-ui
```

Vì `main` nằm ngay trên đường thẳng dẫn tới `feat/shop-ui`, Git không cần tạo thêm commit gộp nào cả. Nó chỉ việc dời con trỏ `main` trượt thẳng từ `C2` lên `C4`. Lịch sử lúc này là một đường thẳng tắp, siêu sạch.

```bash
git switch main
git merge feat/shop-ui
# Kết quả: Updating a1b2c3d..e4f5g6h -> Fast-forward
```

## 2. 3-Way Merge: tạo Merge Commit khi lịch sử đã rẽ đôi

Thực tế khi làm việc nhóm (hoặc khi bạn đang làm tính năng nhưng phải quay về `main` vá gấp một lỗi khác), nhánh `main` sẽ có thêm commit mới `C5` trong lúc `feat/shop-ui` cũng phát triển `C3` và `C4`. Lúc này hai nhánh đã rẽ theo hai hướng khác nhau:

```text
Trước khi merge:
           ┌─── (C3) ◄─── (C4)  [feat/shop-ui]
(C1) ◄─── (C2)
           └─── (C5)            [main]

Sau khi chạy git merge feat/shop-ui (3-Way Merge):
           ┌─── (C3) ◄─── (C4) ◄──┐
(C1) ◄─── (C2)                    (M)  [main]
           └─── (C5) ◄────────────┘
```

Git không thể chỉ trượt con trỏ `main` sang `C4` được vì sẽ làm mất `C5`. Thay vào đó, Git đối chiếu **3 mốc snapshot**: tổ tiên chung gần nhất (`C2`), đỉnh của `main` (`C5`), và đỉnh của `feat/shop-ui` (`C4`). Sau đó nó tổng hợp mọi thay đổi và sinh ra một **Merge Commit (`M`)** có hai commit cha.

Lệnh gõ vẫn y hệt như cũ:

```bash
git switch main
git merge feat/shop-ui
```

Nếu hai nhánh sửa các vùng code không đụng nhau, Git tự động gộp ngon lành và mở trình soạn thảo để bạn xác nhận thông điệp cho Merge Commit `M`.

## 3. Hai cờ nâng cao cực hữu ích: `--no-ff` và `--squash`

Ngoài cơ chế mặc định ở trên, bạn hoàn toàn có thể chủ động điều khiển hình dáng lịch sử sau khi gộp bằng hai cờ rất phổ biến trong môi trường công ty.

### Ép tạo Merge Commit với `--no-ff`

Đôi khi lịch sử đủ điều kiện để Fast-Forward, nhưng team bạn vẫn muốn giữ lại một "dấu mốc bong bóng" rõ ràng để nhìn vào `git log --graph` biết ngay nhóm 4 commit kia thuộc về tính năng `feat/shop-ui` (và nếu cần hoàn tác cả tính năng sau này thì chỉ việc revert đúng 1 Merge Commit).

```bash
git switch main
git merge --no-ff feat/shop-ui
```

Khi dùng `--no-ff`, dù `main` không có commit mới, Git vẫn cố tình tạo một Merge Commit `M` để bảo tồn ranh giới của nhánh tính năng.

### Nén toàn bộ nhánh thành 1 commit duy nhất với `--squash`

Giả sử trong 3 ngày làm tính năng `feat/shop-ui`, bạn commit tới 12 lần với đủ kiểu thông điệp nháp như `wip`, `fix margin`, `oops quên lưu prefab`, `test lại`. Bạn muốn gộp hết thành quả vào `main` nhưng **không muốn đổ 12 commit lộn xộn đó vào lịch sử chính**.

Lúc này `--squash` là cứu tinh:

```bash
git switch main
git merge --squash feat/shop-ui
git commit -m "Add in-game shop UI with item preview"
```

Cách hoạt động của `--squash`:
- Gom toàn bộ thay đổi của cả 12 commit trên nhánh `feat/shop-ui` và đặt sẵn vào **Staging Area** của `main`.
- **Không tự tạo commit**, để bạn tự gõ một commit message sạch đẹp, cô đọng nhất cho cả tính năng.

> **Lưu ý nhỏ sau khi `--squash`:** Vì Git không tạo mối liên kết Merge Commit giữa nhánh cũ và `main`, sau này khi dọn nhánh `feat/shop-ui`, lệnh `git branch -d` sẽ báo nhánh chưa merge. Bạn chỉ cần kiểm tra kỹ đã commit xong trên `main` rồi xóa nhánh cũ bằng `git branch -D feat/shop-ui`.

## 4. Khi nào nên chọn kiểu Merge nào?

Không có một chân lý duy nhất cho mọi dự án. Hãy chọn theo quy mô đội ngũ và cách quản lý bản phát hành:

| Chiến lược | Hình dáng lịch sử | Phù hợp nhất khi nào? |
| --- | --- | --- |
| **Fast-Forward** (mặc định khi `main` chưa đổi) | Đường thẳng gọn gàng, không có commit thừa | Dự án solo, hotfix nhỏ chỉ gồm 1 đến 2 commit đã rất sạch |
| **Merge Commit (`--no-ff`)** | Giữ rõ từng cụm nhánh rẽ rồi nhập lại | Dự án cần lưu vết chi tiết từng milestone, hoặc gộp nhánh `release/` vào `main` |
| **Squash Merge (`--squash`)** | Đường thẳng, mỗi tính năng / PR tương ứng đúng 1 commit | Đa số team web & game hiện đại gộp Pull Request vào `main` (GitHub có sẵn nút *Squash and merge*) |

Sau khi gộp nhánh xong vào `main` và kiểm tra mọi thứ chạy ổn, nhớ xóa nhánh tính năng đã xong để repo không biến thành bãi rác hàng chục nhánh cũ nhé:

```bash
git branch -d feat/shop-ui
```

Bên cạnh `merge`, giới lập trình còn một cách gộp và làm đẹp lịch sử khác thường xuyên gây tranh cãi nhưng cực kỳ lợi hại nếu dùng đúng chỗ. Mời bạn xem tiếp ở bài [Rebase vs Merge và quy tắc vàng khi viết lại lịch sử](/docs/git/rebase-vs-merge).
