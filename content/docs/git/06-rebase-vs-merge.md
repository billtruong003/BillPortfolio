---
title: "Rebase vs Merge: dọn commit sạch đẹp và quy tắc vàng không được quên"
description: "Hiểu bản chất git rebase main, dùng git rebase -i để gộp và sửa commit trước khi mở PR, quy tắc vàng không rebase nhánh chung của team và lý do phải dùng --force-with-lease."
section: "Nhánh & Hợp nhất"
order: 6
tags: ["git", "rebase", "interactive rebase", "force-with-lease", "merge"]
---

Trong bất kỳ nhóm dev nào cũng sẽ có lúc nổ ra cuộc tranh luận nhẹ: *"Cập nhật code mới từ `main` vào nhánh đang làm thì nên dùng `merge` hay `rebase`?"*. Người thích `merge` vì an toàn và bảo toàn lịch sử trung thực; người mê `rebase` vì biểu đồ lịch sử thẳng tắp, đọc `git log` cực kỳ sướng mắt.

Thực tế đi làm, hai lệnh này không loại trừ nhau. Bạn sẽ dùng cả hai, miễn là hiểu rõ **bên dưới mỗi lệnh đang làm gì với commit hash** và thuộc nằm lòng một quy tắc sinh tử duy nhất.

## 1. `git rebase main` thực sự làm gì?

Giả sử bạn tách nhánh `feat/save-system` từ `C2` trên `main`. Sau đó bạn viết thêm `C3` và `C4`, còn đồng đội đã kịp gộp `C5` vào `main`.

```text
Trước khi rebase:
           ┌─── (C3) ◄─── (C4)  [feat/save-system]
(C1) ◄─── (C2)
           └─── (C5)            [main]
```

Nếu bạn đứng trên `feat/save-system` và chạy:

```bash
git switch feat/save-system
git rebase main
```

Git sẽ làm đúng 3 bước:
1. Tạm nhấc `C3` và `C4` ra khỏi gốc `C2`.
2. Di chuyển gốc của nhánh `feat/save-system` lên đỉnh mới nhất của `main` là `C5`.
3. Lần lượt **áp lại từng thay đổi** của `C3` và `C4` lên trên `C5`, tạo ra hai commit mới hoàn toàn là `C3'` và `C4'`.

```text
Sau khi rebase:
(C1) ◄─── (C2) ◄─── (C5) ◄─── (C3') ◄─── (C4')
                     ▲                     ▲
                   main             feat/save-system
```

Điểm mấu chốt cần để ý ở đây là dấu phẩy trên đầu `C3'` và `C4'`. Dù nội dung code giống hệt `C3` và `C4`, nhưng vì commit cha đã đổi sang `C5`, nên **mã SHA-1 của chúng đã thay đổi hoàn toàn**. Nói cách khác, **rebase là hành động viết lại lịch sử**.

## 2. Dọn lịch sử trước khi mở PR bằng `git rebase -i`

Một ứng dụng cực kỳ đáng giá của rebase không phải để đồng bộ nhánh, mà là để **tân trang lại các commit lộn xộn trên máy bạn** trước khi đưa cho team review.

Giả sử 4 commit gần nhất trên nhánh cá nhân của bạn trông khá nham nhở:

```text
e4f5a67 fix typo trong comment
d3c2b10 wip: thêm lưu file json
b2a1901 quên thêm null check
a100456 Add base SaveManager class
```

Hãy chạy interactive rebase cho 4 commit gần nhất:

```bash
git rebase -i HEAD~4
```

Trình soạn thảo sẽ bật lên danh sách 4 commit theo thứ tự **từ cũ tới mới**:

```text
pick a100456 Add base SaveManager class
pick b2a1901 quên thêm null check
pick d3c2b10 wip: thêm lưu file json
pick e4f5a67 fix typo trong comment
```

Bạn chỉ cần đổi chữ `pick` ở đầu dòng sang các lệnh mong muốn:

- `pick` (`p`): giữ nguyên commit đó.
- `reword` (`r`): giữ nguyên code nhưng sửa lại commit message cho tử tế.
- `squash` (`s`): gộp commit này vào commit đứng ngay phía trên nó, cho phép chỉnh lại message chung.
- `fixup` (`f`): giống `squash` nhưng **vứt luôn message** của commit hiện tại, lấy nguyên message của commit phía trên (cực tiện cho các commit `fix typo`!).
- `drop` (`d`): xóa bỏ hẳn commit đó (chẳng hạn commit lỡ thêm file test tạm).

Ví dụ chỉnh thành:

```text
pick a100456 Add base SaveManager class
fixup b2a1901 quên thêm null check
reword d3c2b10 wip: thêm lưu file json
fixup e4f5a67 fix typo trong comment
```

Lưu và đóng file editor lại. Chỉ 5 giây sau, 4 commit lộn xộn của bạn hóa thành 2 commit sắc nét, gọn gàng, đồng đội nhìn vào đọc hiểu ngay lập tức.

## 3. Quy tắc vàng: KHÔNG BAO GIỜ rebase nhánh đã push chung cho team

Vì rebase tạo ra các mã commit hash mới toanh, hãy khắc cốt ghi tâm nguyên tắc này:

> **Tuyệt đối không bao giờ rebase các nhánh dùng chung như `main`, `develop`, hoặc bất kỳ nhánh tính năng nào đang có đồng đội khác cùng checkout về làm chung.**

Điều gì xảy ra nếu bạn lỡ rebase một nhánh chung rồi ép đẩy lên remote? Lịch sử trên server giờ chứa `C3'` và `C4'`, trong khi trên máy của 3 người đồng đội vẫn đang giữ `C3` và `C4` cũ. Lần tới họ chạy `git pull`, Git sẽ thấy hai nhánh hoàn toàn phân kỳ, sinh ra hàng loạt conflict vô lý và thậm chí nhân đôi commit y hệt nhau trong log. Cả team sẽ mất nguyên buổi chiều để gỡ rối.

Ngược lại, **rebase hoàn toàn an toàn** trên nhánh tính năng cá nhân chỉ có một mình bạn đang code (dù đã push lên mở Draft PR để chạy CI).

## 4. Đẩy nhánh cá nhân sau khi rebase: dùng `--force-with-lease`, bỏ `--force`

Sau khi bạn rebase nhánh cá nhân `feat/save-system` lên `main` mới nhất (hoặc dọn commit bằng `rebase -i`), nếu trước đó bạn đã từng push nhánh này lên GitHub, lệnh `git push` bình thường sẽ bị từ chối vì lịch sử local đã khác remote.

Nhiều hướng dẫn trên mạng xúi bạn chạy `git push --force`. Đừng tập thói quen đó! `--force` là chiếc xe ủi đất: nó đè bẹp lịch sử trên server mà không thèm kiểm tra xem vừa nãy có ai đó (hoặc một bot CI auto-format code) vừa đẩy thêm commit nào lên nhánh đó hay không.

Hãy luôn dùng người anh em an toàn hơn của nó:

```bash
git push --force-with-lease
```

`--force-with-lease` sẽ kiểm tra xem đỉnh nhánh trên remote có còn đúng y như lần gần nhất máy bạn nhìn thấy không. Nếu có ai đó vừa push commit mới lên nhánh mà máy bạn chưa `fetch` về, Git lập tức **chặn lại và báo lỗi** thay vì âm thầm xóa mất code của đồng đội.

## 5. Tóm tắt nhanh: chọn Merge hay Rebase?

Để không bao giờ phải phân vân giữa hai lệnh nữa, anh em cứ áp dụng bộ quy tắc thực chiến mà phần lớn team chuyên nghiệp đang dùng:

1. **Nhánh cá nhân của riêng mình cần kéo code mới từ `main` hoặc dọn commit trước khi review:** dùng `git rebase main` và `git rebase -i`.
2. **Đưa tính năng đã review xong vào `main` hoặc gộp các nhánh dùng chung:** dùng `git merge` (hoặc nút *Squash and merge* / *Merge pull request* trên GitHub).
3. **Đang rebase giữa chừng mà thấy conflict quá rắc rối, muốn quay xe:** gõ `git rebase --abort` để mọi thứ trở về nguyên vẹn y như chưa từng chạy lệnh.

Nhắc tới conflict, dù dùng Merge hay Rebase thì sớm muộn bạn cũng sẽ đụng phải màn hình báo `CONFLICT`. Đừng lo, sang bài kế tiếp mình sẽ hướng dẫn cách đọc hiểu và [xử lý Merge Conflict thật bình tĩnh, kể cả file Scene trong Unity](/docs/git/xu-ly-merge-conflict).
