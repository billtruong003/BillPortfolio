---
title: "Git là gì? Hiểu đúng mô hình Snapshot và cài đặt chuẩn"
description: "Hiểu bản chất Git lưu lịch sử theo dạng snapshot thay vì chỉ lưu diff, cài đặt Git và cấu hình user.name, user.email, init.defaultBranch main, core.autocrlf cho Windows và macOS."
section: "Nền tảng"
order: 1
tags: ["git", "cài đặt", "snapshot", "autocrlf", "cấu hình"]
---

Trước khi quen với Git, gần như lập trình viên nào cũng từng có một thư mục chứa mấy bản sao kiểu `GameDemo_v1`, `GameDemo_v2_sua_ui`, rồi `GameDemo_final_chac_chan_chay`. Cách lưu thủ công đó còn chịu đựng được lúc làm bài tập một mình, nhưng chỉ cần sang tuần thứ hai của dự án thật hoặc có thêm một người làm chung là mọi thứ vỡ trận ngay lập tức.

Git sinh ra để giải quyết triệt để chuyện đó. Nó là hệ thống quản lý phiên bản phân tán (Distributed Version Control System), nghĩa là mỗi máy trong team đều giữ đầy đủ lịch sử của dự án ngay dưới ổ cứng, có thể xem log, tạo nhánh và commit ngay cả khi rớt mạng.

## 1. Git hoạt động theo mô hình Snapshot, không phải chuỗi Diff

Nhiều tài liệu cũ hay giải thích Git chỉ lưu lại phần chênh lệch (diff) giữa phiên bản cũ và phiên bản mới. Thực tế, cách hình dung chính xác hơn về bên trong Git là **một chuỗi ảnh chụp toàn cảnh (snapshot)** của cả thư mục dự án tại từng thời điểm bạn commit.

Mỗi lần bạn tạo một commit:

- File nào có chỉnh sửa sẽ được Git nén lại và lưu thành một bản mới trong thư mục ẩn `.git`.
- File nào **không hề thay đổi** thì Git không sao chép lại, mà chỉ gắn một đường dẫn (pointer) trỏ về bản cũ đã lưu trước đó.

```text
Commit C1          Commit C2          Commit C3
├── Player.cs (v1) ├── Player.cs (v2) ├── Player.cs (v2)  [trỏ lại C2]
├── Enemy.cs  (v1) ├── Enemy.cs  (v1) ├── Enemy.cs  (v2)
└── README.md (v1) └── README.md (v1) └── README.md (v1)  [trỏ lại C1]
```

Nhờ cơ chế này, Git vừa cực kỳ tiết kiệm dung lượng ổ cứng, vừa chuyển qua lại giữa các mốc lịch sử gần như tức thì vì nó không phải ngồi cộng dồn hàng trăm bản diff từ thời khai sinh repo để dựng lại code hiện tại. Hiểu được tư duy snapshot này sẽ giúp anh em thấy các lệnh nâng cao như `branch`, `rebase` hay `reset` ở mấy bài sau trở nên cực kỳ dễ đoán.

## 2. Cài đặt Git trên Windows, macOS và Linux

Chọn đúng hệ điều hành máy bạn đang dùng:

- **Windows:** Tải bộ cài chính chủ tại `git-scm.com/download/win`, hoặc cài nhanh bằng winget trong PowerShell:
  ```bash
  winget install --id Git.Git -e --source winget
  ```
  Bộ cài Windows sẽ đi kèm luôn **Git Bash**, rất tiện nếu bạn muốn gõ lệnh quen tay giống Linux/macOS.
- **macOS:** Cài qua Homebrew (khuyên dùng để luôn có bản Git mới nhất thay vì bản cũ đi kèm Xcode):
  ```bash
  brew install git
  ```
- **Ubuntu / Debian:**
  ```bash
  sudo apt update && sudo apt install git -y
  ```

Cài xong, mở một cửa sổ terminal mới và kiểm tra phiên bản:

```bash
git --version
```

Nếu ra phiên bản từ `2.30` trở lên (hiện tại thường là `2.4x`) là chuẩn, bạn sẽ có đầy đủ các lệnh hiện đại như `git switch` và `git restore`.

## 3. Bốn cấu hình bắt buộc ngay sau khi cài

Đừng vội chạy `git commit` khi chưa khai báo cấu hình nền. Chỉ tốn khoảng 30 giây nhưng tránh được vô số phiền phức về sau khi đẩy code lên GitHub hay làm chung studio.

### Khai báo danh tính tác giả

Mỗi commit đều ghi cứng tên và email người tạo. Nếu làm dự án công ty hay GitHub cá nhân, hãy dùng đúng email đã đăng ký tài khoản GitHub để biểu đồ contribution nhận diện chính xác.

```bash
git config --global user.name "Bill Nguyen"
git config --global user.email "bill@example.com"
```

### Đặt nhánh mặc định là `main`

Trước đây Git dùng tên nhánh mặc định là `master`, nhưng hiện nay GitHub, GitLab và hầu hết repo mới đều thống nhất dùng `main`. Cài một lần để mọi repo bạn khởi tạo bằng `git init` đều khớp chuẩn ngay từ đầu:

```bash
git config --global init.defaultBranch main
```

### Xử lý ký tự xuống dòng `core.autocrlf` (cực quan trọng cho team đa nền tảng)

Windows kết thúc mỗi dòng text bằng cặp ký tự `CRLF` (`\r\n`), trong khi macOS và Linux chỉ dùng `LF` (`\n`). Nếu một bạn dùng Windows mở file của bạn dùng macOS rồi lưu lại mà không cấu hình đúng, Git có thể báo cả file 500 dòng bị sửa sạch sẽ dù thực chất bạn chỉ đổi đúng 1 dấu chấm phẩy.

Cấu hình chuẩn theo từng hệ điều hành như sau:

| Hệ điều hành | Lệnh cấu hình | Ý nghĩa |
| --- | --- | --- |
| Windows | `git config --global core.autocrlf true` | Tự đổi sang `LF` khi commit vào repo, tự đổi về `CRLF` khi checkout ra máy |
| macOS / Linux | `git config --global core.autocrlf input` | Tự chuẩn hóa sang `LF` nếu lỡ có file `CRLF` lúc commit, không đụng chạm lúc checkout |

> Trong các dự án lớn (đặc biệt là dự án Unity có cả người dùng Windows lẫn macOS), team thường bổ sung thêm file `.gitattributes` để khóa chặt quy chuẩn xuống dòng ngay trong repo. Mình sẽ đi sâu phần đó ở bài cuối cùng của lộ trình này.

### Chọn trình soạn thảo mặc định (tùy chọn nhưng nên có)

Mặc định Git hay mở Vim mỗi khi cần bạn gõ commit message dài hoặc xử lý rebase tương tác. Nếu anh em chưa quen thoát Vim, cứ trỏ thẳng về VS Code cho nhẹ đầu:

```bash
git config --global core.editor "code --wait"
```

## 4. Kiểm tra lại cấu hình và khởi tạo repo đầu tiên

Chạy lệnh sau để soi toàn bộ cấu hình hiện tại kèm vị trí file lưu (thường nằm ở `~/.gitconfig`):

```bash
git config --list --show-origin
```

Giờ thử tạo một thư mục nháp để kiểm chứng mọi thứ chạy trơn tru:

```bash
mkdir demo-git
cd demo-git
git init
git status
```

Nếu terminal báo `On branch main` cùng dòng `No commits yet`, nghĩa là máy bạn đã sẵn sàng chiến đấu.

Khi mở thư mục `demo-git` và bật chế độ hiện file ẩn, bạn sẽ thấy một thư mục tên `.git`. Toàn bộ lịch sử commit, nhánh, tag và cấu hình riêng của repo đều nằm gọn trong đó. Xóa thư mục `.git` đi là dự án trở lại thành một thư mục bình thường, không còn dấu vết Git nữa.

Sân chơi đã dựng xong, sang bài tiếp theo anh em mình sẽ làm quen với nhịp làm việc hằng ngày gồm 3 vùng cốt lõi trong [Staging Area, Commit và đọc Git Log](/docs/git/staging-commit-va-log).
