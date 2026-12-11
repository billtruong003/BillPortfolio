---
title: "Branch trong Git: tại sao siêu nhẹ và cách dùng git switch chuẩn"
description: "Hiểu vì sao tạo branch trong Git chỉ tốn 41 byte, thành thạo git switch -c, git branch -d/-D, cách đặt tên nhánh feat/ fix/ chuyên nghiệp và xử lý trạng thái detached HEAD."
section: "Nhánh & Hợp nhất"
order: 4
tags: ["git", "branch", "git switch", "checkout", "workflow"]
---

Nhiều bạn làm game Unity khi mới sang Git thường rất ngại tạo nhánh mới. Một câu hỏi mình hay nghe nhất là: *"Dự án của mình nặng gần 10 GB cả texture lẫn model 3D, tạo thêm một branch nữa ổ cứng có bị nhân đôi thành 20 GB không?"*

Câu trả lời là **không hề**. Tạo một nhánh mới trong Git tốn chưa tới 1 KB (chính xác là đúng **41 byte**). Và tốc độ tạo nhánh diễn ra trong chớp mắt, bất kể dự án của bạn nặng 10 MB hay 100 GB.

## 1. Tại sao Branch trong Git lại nhẹ đến vậy?

Trong một số hệ thống quản lý phiên bản đời cũ, tạo nhánh đồng nghĩa với việc sao chép cả cây thư mục mã nguồn sang một chỗ mới. Git đi theo hướng hoàn toàn khác nhờ mô hình snapshot ở bài 1:

**Một branch trong Git thực chất chỉ là một con trỏ (pointer) di động trỏ tới một commit cụ thể.**

Nếu bạn tò mò mở file `.git/refs/heads/main`, bên trong nó chỉ chứa đúng một dòng văn bản 40 ký tự mã SHA-1 của commit mới nhất kèm 1 ký tự xuống dòng. Hết.

```text
                      main (trỏ vào C2)
                       │
                       ▼
(C1) ◄─── (C2) ◄─── (C3)
                       ▲
                       │
                 feat/dash-skill ◄── HEAD (bạn đang đứng ở đây)
```

Còn `HEAD` là một con trỏ đặc biệt cho Git biết *hiện tại bạn đang đứng trên nhánh nào*. Khi bạn commit thêm trên `feat/dash-skill`, chỉ có con trỏ `feat/dash-skill` trượt về phía trước, còn `main` vẫn đứng yên an toàn ở `C2`. Chính vì cơ chế rẻ như cho này mà lập trình viên hiện đại tạo nhánh liên tục cho từng tính năng nhỏ hay từng lỗi lẻ.

## 2. Dùng `git switch` thay cho `git checkout`

Nếu đọc hướng dẫn cũ từ 5-6 năm trước, bạn sẽ thấy người ta dùng `git checkout` cho đủ thứ việc: chuyển nhánh, tạo nhánh mới, rồi cả khôi phục file bị sửa nhầm. Nhồi quá nhiều trách nhiệm vào một lệnh khiến người mới cực kỳ dễ bấm nhầm và mất code.

Từ phiên bản Git 2.23, Git đã tách gọn nhiệm vụ đó làm hai lệnh rõ ràng hơn:

- **`git switch`**: chuyên quản lý việc chuyển nhánh và tạo nhánh.
- **`git restore`**: chuyên khôi phục file trong Working Tree và Staging Area.

Các thao tác nhánh bạn dùng hằng ngày với `git switch`:

```bash
# Tạo nhánh mới từ nhánh hiện tại và chuyển sang luôn
git switch -c feat/inventory-ui

# Quay về nhánh main đã có sẵn
git switch main

# Chuyển nhanh qua lại nhánh vừa đứng ngay trước đó (cực tiện!)
git switch -
```

Lệnh `git checkout -b feat/inventory-ui` vẫn chạy bình thường để tương thích ngược, nên khi đọc tài liệu cũ bạn cứ hiểu nó tương đương với `git switch -c`. Tuy nhiên khi tự gõ lệnh hằng ngày, dùng `git switch` an toàn và rõ nghĩa hơn hẳn.

## 3. Quản lý vòng đời nhánh với `git branch`

Sau vài tuần làm dự án, số lượng nhánh trên máy sẽ mọc lên khá nhanh. Đây là bộ lệnh đủ để bạn quản lý gọn gàng:

```bash
# Liệt kê các nhánh local (nhánh có dấu * là nhánh đang đứng)
git branch

# Liệt kê cả nhánh local lẫn nhánh theo dõi từ remote
git branch -a

# Đổi tên nhánh hiện tại (ví dụ gõ sai chính tả)
git branch -m feat/inventory-panel

# Xóa nhánh ĐÃ được gộp (merge) an toàn
git branch -d feat/inventory-panel

# Ép xóa nhánh CHƯA merge (cẩn thận khi dùng!)
git branch -D experiment/test-physics
```

Hãy nhớ sự khác biệt giữa `-d` (chữ thường) và `-D` (chữ hoa):

- `-d` giống như nút xóa có khóa an toàn: nếu nhánh đó có commit chưa được gộp vào nhánh chính, Git sẽ từ chối xóa để bảo vệ công sức của bạn.
- `-D` là ép xóa bất chấp. Chỉ dùng khi bạn chắc chắn nhánh thử nghiệm đó bỏ đi không cần nữa.

Lưu ý nhỏ: bạn không thể xóa chính nhánh mình đang đứng. Hãy `git switch main` trước rồi mới chạy `git branch -d`.

## 4. Đặt tên nhánh sao cho cả team nhìn phát hiểu ngay

Đừng đặt tên nhánh kiểu `test`, `update`, `fix2` hay `bill-code`. Hai ngày sau chính bạn cũng quên mất nhánh đó chứa cái gì, còn khi mở Pull Request thì đồng đội không đoán nổi phạm vi công việc.

Hầu hết team web lẫn studio game đều áp dụng cấu trúc `<loại>/<mô-tả-ngắn-gạch-nối>` viết thường toàn bộ, không dấu:

- `feat/player-dash`: thêm tính năng mới (ví dụ kỹ năng lướt cho nhân vật, trang giỏ hàng).
- `fix/boss-hp-overflow`: sửa một bug cụ thể.
- `refactor/audio-manager`: dọn dẹp, tái cấu trúc code nhưng không đổi hành vi bên ngoài.
- `chore/upgrade-urp-17`: các việc bảo trì, nâng cấp thư viện, chỉnh CI/CD hoặc cấu hình build.
- `hotfix/login-crash-ios`: bản vá khẩn cấp cho bản đang chạy ngoài thực tế.

Nếu team dùng Jira, Linear hoặc GitHub Issues, bạn có thể kẹp thêm mã ticket ở giữa cho dễ truy vết, chẳng hạn `fix/GAME-142-camera-jitter`.

## 5. Gặp trạng thái `detached HEAD` thì sao?

Đôi khi bạn thử chuyển trực tiếp về một mã commit cũ bằng `git switch --detach a1b2c3d` (hoặc `git checkout a1b2c3d`) để xem lại code tháng trước chạy ra sao. Lúc này `HEAD` trỏ thẳng vào commit thay vì trỏ vào một tên nhánh. Git sẽ in một đoạn cảnh báo khá dài có cụm từ `You are in 'detached HEAD' state`.

Đừng hoảng, máy bạn chưa hỏng gì đâu:

- Nếu chỉ vào **xem thử rồi đi ra**, gõ `git switch main` là quay về bình thường.
- Nếu bạn lỡ sửa code và commit vài phát ngay trong trạng thái đó rồi muốn giữ lại, chỉ cần tạo một nhánh mới ngay tại chỗ đứng hiện tại:

```bash
git switch -c fix/recovered-work
```

Thế là toàn bộ commit đó đã có tên nhánh neo giữ an toàn.

Tạo nhánh để làm riêng thì dễ rồi, nhưng sau khi hoàn thành tính năng trên `feat/player-dash`, làm sao đưa code đó trở lại nhánh `main` một cách mượt mà nhất? Ta sẽ giải quyết ngay trong bài [Merge và cơ chế Fast-Forward trong Git](/docs/git/merge-va-fast-forward).
