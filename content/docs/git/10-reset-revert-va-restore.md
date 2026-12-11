---
title: "Git Restore, Reset và Revert: bảng phân biệt hoàn tác chuẩn không mất code"
description: "Phân biệt rõ ràng git restore, git reset --soft/--mixed/--hard và git revert, biết chính xác lệnh nào dùng cho nhánh local và lệnh nào an toàn tuyệt đối trên nhánh đã push."
section: "Cứu hộ & Mẹo hay"
order: 10
tags: ["git", "reset", "revert", "restore", "undo"]
---

Trong Git có ít nhất ba lệnh đều dịch nôm na sang tiếng Việt là *"quay lại / hoàn tác"*: **`restore`**, **`reset`** và **`revert`**. Chính sự na ná này là nguồn cơn của phần lớn pha toát mồ hôi lúc mới đi làm: định gỡ một file vừa `git add` nhầm thì lại gõ nhầm `reset --hard`, hoặc định hoàn tác commit trên nhánh `main` chung nhưng lại dùng `reset` thay vì `revert`.

Đừng học vẹt từng lệnh rời rạc. Chỉ cần nắm đúng bảng phân vai bên dưới là bạn sẽ chọn chính xác ngay trong 3 giây.

## 1. Bảng phân biệt nhanh 3 lệnh hoàn tác

| Lệnh | Tác động vào đâu? | Có viết lại lịch sử commit không? | An toàn sau khi đã `git push` chung? | Dùng khi nào? |
| --- | --- | --- | --- | --- |
| **`git restore`** | Working Tree và/hoặc Staging Area | Không | Có (chỉ đụng file local chưa commit) | Bỏ sửa đổi nháp trong file, hoặc gỡ file ra khỏi Staging |
| **`git reset`** | Di chuyển con trỏ nhánh lùi về commit cũ | **Có** (xóa/lùi lịch sử cục bộ) | **KHÔNG** (chỉ dùng trên nhánh cá nhân chưa push chung) | Hủy hoặc làm lại các commit vừa tạo trên máy local |
| **`git revert`** | Tạo thêm một **commit mới** đảo ngược thay đổi của commit cũ | Không (chỉ nối thêm lịch sử) | **An toàn 100%** | Hủy bỏ một commit đã đẩy lên `main` hoặc nhánh dùng chung của team |

## 2. `git restore`: hoàn tác thay đổi CHƯA commit

Lệnh này chỉ làm việc ở phạm vi file đang sửa dở, không hề đụng tới lịch sử commit.

```bash
# Hủy mọi chỉnh sửa chưa lưu vào Staging của 1 file (trả về bản sạch gần nhất)
git restore Assets/Scripts/EnemyAI.cs

# Đưa 1 file ra khỏi Staging Area (ngược lại với git add), NHƯNG vẫn giữ nguyên code bạn đã sửa
git restore --staged Assets/Scripts/EnemyAI.cs

# Lấy lại nội dung 1 file từ một commit cũ cụ thể (ví dụ 2 commit trước)
git restore --source=HEAD~2 Assets/Scripts/EnemyAI.cs
```

> **Cảnh báo nhỏ:** `git restore <file>` (không có `--staged`) sẽ ghi đè sạch thay đổi chưa commit trong file đó trên ổ cứng và Git không có cách nào khôi phục lại đoạn code chưa từng commit đó. Hãy soi nhanh `git diff <file>` trước khi chạy nhé.

## 3. `git reset`: lùi con trỏ nhánh với 3 mức độ `--soft`, `--mixed`, `--hard`

Khi bạn đã lỡ `git commit` rồi nhưng chưa push (hoặc chỉ mới push lên nhánh cá nhân một mình bạn dùng) và muốn quay ngược thời gian về commit trước đó, `git reset` cho bạn đúng 3 cấp độ mạnh yếu khác nhau.

Giả sử bạn muốn lùi lại 1 commit (`HEAD~1`):

| Cờ của `git reset` | Con trỏ nhánh (`HEAD`) | Staging Area (Index) | Working Tree (File code trên máy) | Tình huống thực tế |
| --- | --- | --- | --- | --- |
| **`--soft`** | Lùi về `HEAD~1` | **Giữ nguyên** (code vẫn đang nằm sẵn trong Staging) | **Giữ nguyên** | Vừa commit nhầm quá sớm, muốn gộp thêm sửa đổi rồi commit lại ngay |
| **`--mixed`** *(mặc định)* | Lùi về `HEAD~1` | **Đẩy hết ra khỏi Staging** | **Giữ nguyên** | Muốn tách 1 commit quá to thành 2-3 commit nhỏ hơn bằng `git add -p` |
| **`--hard`** | Lùi về `HEAD~1` | **Xóa sạch** | **Xóa sạch về đúng bản `HEAD~1`** | Thử nghiệm sai hướng hoàn toàn, muốn vứt hết cả commit lẫn code nháp |

Ví dụ thực chiến cho cả ba mức:

```bash
# 1. Hủy commit vừa tạo, giữ nguyên mọi thứ trong Staging để sửa message hoặc thêm file
git reset --soft HEAD~1

# 2. Hủy commit vừa tạo, rút file ra khỏi Staging nhưng giữ nguyên code bạn đã gõ
git reset HEAD~1

# 3. Xóa sạch commit gần nhất VÀ xóa sạch luôn mọi chỉnh sửa chưa commit trên đĩa
git reset --hard HEAD~1
```

Mẹo để nhớ nhanh 3 mức này: **`--soft`** giữ 2 vùng, **`--mixed`** giữ 1 vùng (chỉ Working Tree), **`--hard`** không giữ vùng nào cả.

## 4. `git revert`: nút "hoàn tác" lịch sự và an toàn cho nhánh chung

Giả sử tính năng giảm giá mới vừa được merge và push lên `main` sáng nay (mã commit `c9d8e7f`), tới chiều QA phát hiện lỗi tính sai thuế trên môi trường production. Đồng đội cả team đều đã `git pull` commit đó về máy rồi.

Lúc này **tuyệt đối không dùng `git reset`** để xóa commit `c9d8e7f` khỏi `main`. Thay vào đó, hãy dùng `git revert`:

```bash
git switch main
git pull --rebase
git revert c9d8e7f
git push
```

Điều tuyệt vời của `git revert` là nó **không xóa hay viết lại lịch sử cũ**. Nó tính toán chính xác phần đảo ngược của `c9d8e7f` (dòng nào trước đó thêm vào thì giờ xóa đi, dòng nào trước đó xóa đi thì giờ khôi phục lại) và tạo ra một commit hoàn toàn mới đứng ngay phía sau:

```text
(C1) ◄─── (c9d8e7f: Add promo) ◄─── (C3) ◄─── (R1: Revert "Add promo") [main]
```

Lịch sử vẫn trung thực hoàn toàn: ai nhìn vào cũng biết tính năng đó từng được đưa vào lúc nào và đã được gỡ ra lúc nào. Cả team chỉ việc `git pull` bình thường mà không dính bất kỳ lỗi xung đột lịch sử nào.

Nếu commit cần gỡ bỏ là một **Merge Commit** (có 2 commit cha), bạn cần nói rõ cho Git biết muốn giữ nhánh cha số mấy (thường `-m 1` là nhánh chính `main` mà bạn đã merge vào):

```bash
git revert -m 1 <hash-cua-merge-commit>
```

## Tự kiểm tra nhanh 3 tình huống

Thử chọn nhanh lệnh đúng cho từng tình huống sau trước khi mở đáp án nhé:

1. Bạn vừa chạy `git add .` và phát hiện lỡ add nhầm file `debug-notes.txt` vào Staging, nhưng vẫn muốn giữ file đó trên máy để đọc.
2. Bạn vừa tạo 1 commit trên máy local (chưa push) chứa cả phần sửa UI lẫn sửa âm thanh, giờ muốn tháo commit đó ra để tách thành 2 commit gọn hơn.
3. Một commit đẩy lên `main` từ hôm qua gây lỗi nặng trên server production, cả team đã pull về máy.

<details>
<summary>Xem đáp án</summary>

1. Dùng **`git restore --staged debug-notes.txt`** để rút file khỏi Staging mà vẫn giữ nguyên file trên ổ cứng.
2. Dùng **`git reset --mixed HEAD~1`** (hoặc `git reset HEAD~1`). Commit biến mất, code của cả hai phần vẫn còn nguyên trong Working Tree để bạn dùng `git add -p` tách lại thành 2 commit sạch.
3. Dùng **`git revert <commit-hash>`** rồi `git push`. An toàn tuyệt đối cho cả team vì không viết lại lịch sử `main`.

</details>

Nhưng lỡ một ngày đẹp trời bạn buồn ngủ quá, lỡ tay chạy `git reset --hard HEAD~3` rồi bàng hoàng nhận ra trong 3 commit vừa bay màu có cả buổi code tâm huyết thì sao? Đừng vội tuyệt vọng! Git vẫn giữ một chiếc "hộp đen máy bay" có thể cứu bạn trong đúng 10 giây. Hãy khám phá nó cùng hai tuyệt chiêu khác ở bài [Cherry-pick, Git Bisect và cứu code với Git Reflog](/docs/git/cherry-pick-bisect-va-reflog).
