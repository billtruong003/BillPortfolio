---
title: "3 tuyệt chiêu cứu hộ trong Git: Cherry-pick, Bisect và Reflog"
description: "Học cách nhặt đúng 1 commit hotfix bằng git cherry-pick, truy lùng commit gây bug bằng tìm kiếm nhị phân git bisect và khôi phục code sau khi lỡ reset --hard nhờ git reflog."
section: "Cứu hộ & Mẹo hay"
order: 11
tags: ["git", "cherry-pick", "bisect", "reflog", "debug"]
---

Phần lớn thời gian đi làm, bạn chỉ xoay quanh khoảng 7 đến 8 lệnh Git cơ bản. Nhưng sẽ có những buổi tối sát giờ phát hành (hoặc một ngày xấu trời lỡ tay xóa nhầm nhánh), khi đó chỉ đúng 3 lệnh nâng cao dưới đây mới đủ sức cứu bạn thoát khỏi cảnh thức trắng đêm.

## 1. `git cherry-pick`: nhặt đúng 1 commit cần thiết sang nhánh khác

Tình huống rất hay gặp khi phát triển game hoặc sản phẩm có nhiều phiên bản song song: trên nhánh `develop`, đồng đội vừa tạo 20 commit cho bản cập nhật tháng sau, trong đó **có đúng 1 commit `f8a1234` sửa lỗi crash khi mất kết nối mạng**. Bạn cần mang duy nhất bản vá lỗi đó sang nhánh `release/v1.2` để build bản vá nóng ngay chiều nay, tuyệt đối không kéo theo 19 commit tính năng dở dang kia.

Thay vì ngồi copy-paste code bằng tay rất dễ sót file, hãy dùng `git cherry-pick`:

```bash
# 1. Chuyển sang nhánh đích cần nhận bản vá
git switch release/v1.2

# 2. Nhặt đúng commit f8a1234 áp vào nhánh hiện tại
git cherry-pick f8a1234
```

Git sẽ trích xuất phần thay đổi của `f8a1234` và tạo một commit tương ứng ngay trên đỉnh `release/v1.2`.

Hai cờ cực kỳ tiện khi dùng cherry-pick trong team:

- **`git cherry-pick -x f8a1234`**: tự động chèn thêm dòng `(cherry picked from commit f8a1234...)` vào cuối commit message để sau này team truy vết dễ dàng.
- **`git cherry-pick -n f8a1234`** (viết tắt của `--no-commit`): chỉ áp thay đổi vào Working Tree và Staging mà chưa commit vội, tiện khi bạn muốn nhặt 2-3 commit liên tiếp rồi gộp chung vào một bản vá duy nhất.

Nếu trong lúc cherry-pick bị conflict, quy trình xử lý y hệt lúc merge/rebase: gỡ conflict, `git add <file>`, rồi chạy `git cherry-pick --continue` (hoặc rút lui bằng `git cherry-pick --abort`).

## 2. `git bisect`: tìm commit gây bug bằng thuật toán tìm kiếm nhị phân

Tưởng tượng thứ Hai tuần trước bản build ở commit `a100001` chạy 60 FPS ngon lành. Hôm nay thứ Sáu, sau khoảng **150 commit** từ 6 người trong team, tự nhiên nhân vật bị rơi xuyên sàn ở màn 3 mà không ai nhận ra mình đã làm hỏng chỗ nào.

Ngồi kiểm tra từng commit một từ mới tới cũ thì hết sạch cả ngày. Thay vào đó, hãy để `git bisect` áp dụng **tìm kiếm nhị phân (Binary Search)** lên lịch sử Git. Với 150 commit, bạn chỉ cần kiểm tra tối đa **8 bước** (vì `2^7 = 128` và `2^8 = 256`) là tóm gọn thủ phạm chính xác tới từng dòng code!

Quy trình chạy `git bisect` cực kỳ đơn giản:

```bash
# 1. Bắt đầu phiên truy lùng
git bisect start

# 2. Báo cho Git biết commit hiện tại (HEAD) đang bị lỗi
git bisect bad

# 3. Báo cho Git biết một commit cũ (hoặc tag) mà chắc chắn hồi đó chạy bình thường
git bisect good a100001
```

Ngay lập tức, Git sẽ tự động nhảy về commit nằm **chính giữa** hai mốc đó và báo:
`Bisecting: 75 revisions left to test after this (roughly 6 steps)`.

Bạn chỉ việc chạy thử game hoặc app ở commit này:
- Nếu **vẫn bị bug**, gõ: `git bisect bad`
- Nếu **chạy bình thường**, gõ: `git bisect good`

Cứ mỗi lượt trả lời, Git lại chặt đi một nửa khoảng tìm kiếm. Sau khoảng 7 lượt, nó sẽ in thẳng tên, ngày giờ và nội dung commit đầu tiên gây ra lỗi (`<hash> is the first bad commit`).

```bash
# 4. Tìm ra thủ phạm xong, NHỚ chạy lệnh này để thoát bisect và quay về nhánh ban đầu
git bisect reset
```

> **Tuyệt chiêu tự động hóa hoàn toàn:** nếu bạn có sẵn một lệnh test (ví dụ `npm test` hoặc `dotnet test`) trả về exit code `0` khi pass và khác `0` khi fail, bạn thậm chí không cần tự bấm `good`/`bad`. Chỉ cần gõ:
> ```bash
> git bisect run npm test
> ```
> Pha một ly cà phê quay lại là Git đã chỉ thẳng mặt commit gây lỗi cho bạn rồi.

## 3. `git reflog`: hộp đen máy bay cứu code sau khi lỡ `reset --hard` hoặc xóa nhánh

Đây là lệnh xứng đáng được phong làm "vị cứu tinh" của mọi lập trình viên.

Nhiều bạn nghĩ rằng khi đã chạy `git reset --hard HEAD~3`, hoặc lỡ tay ép xóa một nhánh chưa merge bằng `git branch -D feat/boss-ai`, hay rebase hỏng bét hết cả, thì mấy commit đó đã bốc hơi vĩnh viễn khỏi mặt đất.

Sự thật là **Git rất khó xóa thật dữ liệu đã từng commit**. Mọi bước di chuyển của `HEAD` trên máy local (commit, switch, merge, rebase, reset) đều được Git âm thầm ghi nhật ký vào **Reflog** (Reference Log) và giữ lại mặc định ít nhất 30 đến 90 ngày trước khi bộ dọn rác tự động dọn đi.

Ví dụ kịch bản cứu hộ ngay sau khi bạn lỡ chạy `git reset --hard HEAD~3` và làm "biến mất" 3 commit quan trọng:

```bash
# 1. Mở hộp đen lịch sử di chuyển của HEAD
git reflog -n 10
```

Bạn sẽ thấy danh sách hiện ra theo thứ tự mới nhất ở trên cùng:

```text
3a4b5c6 HEAD@{0}: reset: moving to HEAD~3
9f8e7d6 HEAD@{1}: commit: Finish boss phase 2 attack pattern
4c5d6e7 HEAD@{2}: commit: Add laser warning telegraph
1a2b3c4 HEAD@{3}: commit: Setup boss state machine
```

Nhìn dòng `HEAD@{1}` kìa! Commit `9f8e7d6` ngay trước cú `reset` vẫn nằm nguyên vẹn trong kho `.git`. Để lôi nó trở về mặt đất, bạn có hai cách siêu gọn:

```bash
# Cách 1: Tạo hẳn một nhánh cứu hộ mới ngay tại thời điểm trước khi tai nạn xảy ra (an toàn nhất)
git switch -c rescue/boss-ai 9f8e7d6

# Cách 2: Đưa nhánh hiện tại nhảy ngược lại đúng vị trí cũ
git reset --hard 9f8e7d6
```

Toàn bộ công sức 3 commit vừa tưởng đã mất trắng nay quay về nguyên vẹn không thiếu một dấu phẩy.

> **Giới hạn duy nhất của `git reflog`:** Reflog chỉ cứu được những gì **đã từng được `git commit`** (hoặc `git stash`). Nếu bạn viết code suốt 4 tiếng mà không hề commit một lần nào rồi chạy `git reset --hard`, Reflog cũng bó tay. Vì vậy hãy giữ thói quen commit sớm trên nhánh cá nhân, trước khi đẩy lên có thể dọn lại bằng `rebase -i` sau.

Chỉ còn đúng một chặng cuối nữa là bạn hoàn tất toàn bộ lộ trình Git thực chiến. Ở bài số 12, ta sẽ ráp tất cả vào thực tế dự án lớn có file nặng hàng trăm MB như game Unity, kèm chuẩn đặt tên commit chuyên nghiệp: [Git LFS, Unity Smart Merge và Workflow chuẩn Studio](/docs/git/git-lfs-va-workflow-unity).
