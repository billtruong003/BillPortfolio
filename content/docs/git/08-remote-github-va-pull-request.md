---
title: "Remote, GitHub và quy trình mở Pull Request sạch gọn dễ review"
description: "Làm chủ git remote, phân biệt git fetch với git pull --rebase, chọn SSH key thay vì HTTPS và áp dụng quy trình mở Pull Request chuyên nghiệp khi làm việc nhóm."
section: "Làm việc nhóm"
order: 8
tags: ["git", "github", "remote", "pull request", "ssh", "git fetch"]
---

Tới bài này, mọi thao tác của bạn mới chỉ xoay quanh thư mục `.git` nằm trên ổ cứng cá nhân. Để sao lưu dự án an toàn lên đám mây, làm việc từ hai máy khác nhau hoặc cộng tác cùng team 5 người trên GitHub/GitLab, bạn cần kết nối repo local với một **Remote Repository**.

## 1. Quản lý kết nối với `git remote`

Remote hiểu đơn giản là một địa chỉ URL trỏ tới bản sao của repo đặt trên máy chủ (như GitHub, GitLab, Bitbucket). Theo quy ước chung, remote chính luôn được đặt biệt danh là `origin`.

```bash
# Kiểm tra repo hiện tại đang nối tới remote nào
git remote -v

# Gắn remote cho một repo mới tạo bằng git init
git remote add origin git@github.com:username/ten-du-an.git

# Đẩy nhánh main lên remote lần đầu và lưu luôn liên kết theo dõi (-u)
git push -u origin main
```

Nhờ cờ `-u` (`--set-upstream`) ở lần push đầu tiên, các lần sau khi đang đứng trên nhánh đó, bạn chỉ cần gõ ngắn gọn `git push` hoặc `git pull` là Git tự hiểu phải đồng bộ với nhánh nào trên `origin`.

Nếu bạn tạo dự án bằng cách tải sẵn từ GitHub về bằng `git clone <url>`, Git đã tự động thiết lập `origin` và kết nối upstream cho nhánh mặc định sẵn rồi.

## 2. Xác thực kết nối: SSH Key vs HTTPS

Khi bấm nút *Code* trên GitHub để copy link clone, bạn luôn thấy hai lựa chọn chính: **HTTPS** và **SSH**.

| Tiêu chí | HTTPS (`https://github.com/...`) | SSH (`git@github.com:...`) |
| --- | --- | --- |
| **Cách đăng nhập** | Qua Git Credential Manager hoặc GitHub CLI (`gh auth login`) dùng Personal Access Token | Cặp khóa mật mã Private/Public key lưu sẵn trên máy |
| **Ưu điểm** | Dễ đi xuyên qua tường lửa mạng công ty hay chặn cổng 22 | Cấu hình 1 lần dùng mượt nhiều năm, không bao giờ bị hỏi lại mật khẩu hay hết hạn token |
| **Phù hợp với** | Người mới làm quen, máy tạm, hoặc môi trường mạng khắt khe | Lập trình viên code hằng ngày (khuyên dùng lâu dài) |

Cách tạo một cặp **SSH key chuẩn hiện đại (Ed25519)** chỉ mất chưa đầy 2 phút:

```bash
# 1. Tạo cặp khóa mới (bấm Enter chấp nhận đường dẫn mặc định)
ssh-keygen -t ed25519 -C "bill@example.com"

# 2. In khóa công khai (.pub) ra màn hình để copy
cat ~/.ssh/id_ed25519.pub
```

Sau đó bạn vào **GitHub > Settings > SSH and GPG keys > New SSH key**, dán đoạn văn bản vừa copy (bắt đầu bằng `ssh-ed25519 ...`) vào rồi lưu lại. Chạy lệnh sau để kiểm tra kết nối:

```bash
ssh -T git@github.com
```

Nếu thấy dòng chào `Hi <username>! You've successfully authenticated...` là thành công mỹ mãn. (Nhớ rằng **tuyệt đối không bao giờ gửi hay chia sẻ file private key `id_ed25519` không có đuôi `.pub`** cho bất kỳ ai nhé.)

## 3. Phân biệt `git fetch`, `git pull` và `git pull --rebase`

Đây là bộ ba lệnh cập nhật code từ server về máy, nhưng cách chúng tác động lên code đang làm việc của bạn lại khác hẳn nhau:

- **`git fetch`**: chỉ **tải thông tin và các commit mới** từ remote về kho ngầm (cập nhật các nhánh dạng `origin/main`), **hoàn toàn không đụng chạm** tới Working Tree hay nhánh local của bạn. Siêu an toàn để ngó xem team vừa đẩy những gì trước khi quyết định gộp.
- **`git pull`**: thực chất là viết tắt của `git fetch` nối tiếp ngay bằng `git merge`. Nếu nhánh local của bạn cũng có commit chưa push, lệnh này sẽ sinh ra các Merge Commit kiểu `Merge branch 'main' of github.com:...` làm lịch sử hơi rối mắt.
- **`git pull --rebase`**: là `git fetch` nối tiếp bằng `git rebase`. Nó đưa các commit chưa push của bạn lên nằm gọn gàng trên đỉnh mới nhất của remote, giữ đường lịch sử thẳng tắp.

Nếu bạn thích sự gọn gàng của `pull --rebase`, hãy bật nó làm mặc định luôn cho mọi lần pull:

```bash
git config --global pull.rebase true
```

## 4. Quy trình mở Pull Request (PR) sạch gọn khiến đồng đội muốn review ngay

Trong môi trường chuyên nghiệp, nhánh `main` luôn được bật luật bảo vệ (Branch Protection): không ai được phép `git push` thẳng vào `main`, mà mọi thay đổi đều phải đi qua **Pull Request** (trên GitLab gọi là *Merge Request*).

Một vòng đời PR chuẩn gồm 5 nhịp gọn gàng:

```bash
# 1. Cập nhật nhánh main mới nhất trước khi tách nhánh
git switch main
git pull --rebase

# 2. Tách nhánh riêng cho task của bạn
git switch -c feat/daily-quest-reward

# 3. Code, test kỹ, chia commit gọn gàng
git add -p
git commit -m "Add daily quest reward claim logic"

# 4. Đẩy nhánh lên remote
git push -u origin feat/daily-quest-reward
```

Bước 5 là lên GitHub bấm **Compare & pull request**. Để PR của bạn được review nhanh thay vì bị ngâm 3 ngày không ai dám mở, hãy giữ 4 thói quen nhỏ sau:

1. **Giữ PR nhỏ và tập trung đúng một việc:** một PR đổi 150 dòng code sẽ được review kỹ trong 5 phút và bắt ra lỗi thật; còn một PR sửa 2.500 dòng trải khắp 40 file thường chỉ nhận về một câu `LGTM` hời hợt kèm vài bug ẩn.
2. **Tự review phần *Files changed* trước khi tag đồng đội:** bạn sẽ bất ngờ vì tự mình bắt được vô số dòng `Debug.Log` quên xóa, file `.meta` dư thừa hay đoạn code thụt lề lệch.
3. **Viết mô tả PR rõ 3 ý:** *PR này làm gì / sửa lỗi gì?*, *Cách test nhanh ra sao?*, và nếu có thay đổi UI hoặc gameplay thì **đính kèm ảnh chụp màn hình hoặc clip quay 5 giây**.
4. **Phản hồi comment review bằng thái độ cởi mở:** sau khi sửa theo góp ý của reviewer, cứ commit và `git push` tiếp lên đúng nhánh đó, PR trên GitHub sẽ tự động cập nhật mà không cần tạo PR mới.

Thực tế làm việc nhóm còn một tình huống rất hay xảy ra: bạn đang code dở tay một tính năng lớn trên `feat/daily-quest`, chưa kịp commit thì sếp nhắn có bug gấp cần nhảy ngay sang nhánh `main` để kiểm tra. Chuyển nhánh lúc code đang dang dở thế nào cho mượt? Câu trả lời nằm ngay ở bài [Git Stash và sức mạnh bị bỏ quên của Git Worktree](/docs/git/stash-va-worktree).
