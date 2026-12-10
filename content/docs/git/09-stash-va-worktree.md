---
title: "Git Stash và Git Worktree: xử lý việc gấp mà không làm rối nhánh đang code"
description: "Cất tạm code đang dở tay bằng git stash push -m, phân biệt pop và apply, đồng thời làm chủ git worktree để mở song song 2 nhánh ở 2 thư mục khác nhau cực tiện cho Unity và web."
section: "Cứu hộ & Mẹo hay"
order: 9
tags: ["git", "stash", "worktree", "workflow", "unity"]
---

Đang say sưa viết lại cả hệ thống chiến đấu trên nhánh `feat/combat-v2`, code mới sửa được nửa đường và thậm chí còn đang báo lỗi biên dịch đỏ lòm. Đúng lúc đó tin nhắn trên Slack bật lên: *"Bill ơi, bản live đang bị lỗi crash lúc mở cửa hàng, xem giúp anh ngay trên nhánh `main` với!"*.

Bạn không muốn commit đống code dang dở chưa chạy được, nhưng cũng không thể chạy `git switch main` khi Working Tree đang có cả tá thay đổi xung đột. Để xử lý tình huống kinh điển này, Git cho bạn hai vũ khí: **Git Stash** (nhanh gọn cho việc nhỏ) và **Git Worktree** (đẳng cấp cho việc song song).

## 1. Git Stash: chiếc ngăn kéo cất tạm cực nhanh

`git stash` lấy toàn bộ các thay đổi chưa commit trong Working Tree và Staging Area, đóng gói lại rồi cất vào một ngăn kéo ẩn (dạng ngăn xếp stack), trả lại cho bạn một Working Tree sạch bóng để yên tâm chuyển nhánh.

### Luôn đặt tên ghi chú bằng `git stash push -m`

Rất nhiều người chỉ gõ trơ trọi `git stash`. Hai hôm sau mở danh sách ra thấy 5 dòng `WIP on feat/combat-v2` giống hệt nhau, chẳng nhớ cái nào chứa gì. Hãy tập thói quen dùng cú pháp đầy đủ có kèm ghi chú:

```bash
# Cất các file đang sửa (đã được Git theo dõi) kèm ghi chú rõ ràng
git stash push -m "dang viet do ham tinh damage critical"

# Nếu có cả file MỚI TẠO (untracked) chưa từng git add, thêm cờ -u
git stash push -u -m "them file CritCalculator.cs moi tao"
```

### Xem lại và lấy code ra khỏi ngăn kéo

Sau khi đã nhảy sang `main`, vá bug xong và quay lại `feat/combat-v2`, bạn quản lý ngăn kéo stash bằng các lệnh sau:

```bash
# Xem danh sách các bản stash đang cất
git stash list

# Soi nhanh nội dung bên trong bản stash mới nhất trước khi lấy ra
git stash show -p stash@{0}

# Lấy bản mới nhất ra Working Tree VÀ xóa luôn khỏi ngăn kéo
git stash pop

# Lấy bản mới nhất ra nhưng VẪN GIỮ LẠI bản sao trong ngăn kéo
git stash apply stash@{0}

# Xóa thủ công một bản stash không cần nữa
git stash drop stash@{0}
```

> **Chọn `pop` hay `apply`?** Dùng `pop` cho các lần cất tạm đơn giản 10-15 phút để ngăn kéo luôn sạch. Dùng `apply` khi bạn muốn thử áp đoạn code đó sang nhiều nhánh khác nhau, hoặc sợ lúc áp ra có thể xảy ra conflict và muốn giữ bản dự phòng trong ngăn kéo.

## 2. Git Worktree: mở 2 nhánh song song ở 2 thư mục, khỏi phải stash!

`git stash` rất tiện, nhưng nó có một điểm yếu chí mạng với những dự án nặng như **Unity, Unreal hay monorepo Node.js lớn**: mỗi lần bạn `stash` rồi `git switch` sang nhánh cũ hơn để sửa hotfix hoặc chạy thử Pull Request của đồng đội, IDE phải index lại toàn bộ code, Node có thể phải cài lại `node_modules`, còn Unity thì ngồi **Reimport Assets cả 5 đến 10 phút** đứng hình.

Giải pháp mà rất ít người biết nhưng dùng một lần là nghiện luôn: **`git worktree`**.

Hiểu đơn giản, thay vì ép một thư mục dự án phải đổi qua đổi lại giữa các nhánh, `git worktree` cho phép bạn **gắn thêm một thư mục thứ hai ở ngay bên cạnh**, checkout thẳng một nhánh khác vào đó, trong khi **cả hai thư mục vẫn dùng chung đúng một kho `.git` duy nhất**.

```text
D:\Projects\
├── MyGame\               <-- đang đứng nhánh feat/combat-v2 (mở sẵn Rider / Unity)
└── MyGame-hotfix\        <-- worktree thứ 2 đứng nhánh hotfix/shop-crash
```

### Cách tạo và dọn dẹp Worktree chỉ với 3 lệnh

Giả sử bạn đang đứng trong thư mục `MyGame` trên nhánh `feat/combat-v2`, cần sửa gấp một lỗi tách từ `main`:

```bash
# 1. Tạo thư mục anh em MyGame-hotfix cùng nhánh mới hotfix/shop-crash tách từ main
git worktree add -b hotfix/shop-crash ../MyGame-hotfix main

# (Hoặc checkout một nhánh có sẵn để review PR của đồng đội)
git worktree add ../MyGame-review origin/feat/new-boss
```

Bây giờ bạn cứ mở `../MyGame-hotfix` bằng một cửa sổ VS Code mới, sửa lỗi, test, commit và `git push` bình thường. Trong suốt lúc đó, thư mục `MyGame` gốc vẫn giữ nguyên mọi file dang dở, không phải `stash`, không mất trạng thái debug.

```bash
# 2. Xem danh sách toàn bộ worktree đang hoạt động
git worktree list

# 3. Làm xong hotfix rồi thì gỡ bỏ thư mục worktree cho gọn ổ cứng
git worktree remove ../MyGame-hotfix
```

(Nếu trước đó bạn lỡ xóa tay thư mục `MyGame-hotfix` bằng Explorer/Finder thì chạy `git worktree prune` để Git dọn các tham chiếu rác.)

### Hai lưu ý nhỏ khi dùng Worktree

1. **Không thể mở cùng một tên nhánh ở hai worktree cùng lúc.** Ví dụ thư mục chính đang đứng ở `main` thì worktree phụ phải checkout một nhánh khác (như `hotfix/...` hoặc `feat/...`). Git cố tình khóa như vậy để hai thư mục không giẫm chân lên nhau.
2. **Với dự án Unity:** thư mục worktree mới tạo sẽ chưa có thư mục `Library/` (vì `Library/` nằm trong `.gitignore`), nên lần đầu tiên mở worktree phụ bằng Unity sẽ mất thời gian import một lần. Nếu bạn hay phải review PR hoặc hotfix liên tục, hãy giữ sẵn **một thư mục worktree cố định** tên `MyGame-hotfix` thay vì xóa đi tạo lại mỗi ngày, để Unity tái sử dụng lại bộ cache `Library/` cực nhanh.

Biết cách cất tạm và làm việc song song rồi, giờ đến kỹ năng quan trọng bậc nhất khi lỡ tay làm hỏng code: phân biệt chính xác bộ ba lệnh hoàn tác trong bài [Git Restore, Reset và Revert: hoàn tác sao cho không mất code](/docs/git/reset-revert-va-restore).
