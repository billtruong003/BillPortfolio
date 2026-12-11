---
title: "Quy tắc .gitignore và xử lý khi lỡ commit file nhạy cảm"
description: "Cách viết .gitignore chuẩn, mẫu .gitignore thực chiến cho dự án Unity và Node.js, gỡ file Library/ hoặc .env lỡ commit bằng git rm --cached và debug bằng git check-ignore."
section: "Nền tảng"
order: 3
tags: ["git", "gitignore", "unity", "nodejs", "bảo mật", "env"]
---

Trong các studio game hoặc đội web, một trong những tai nạn kinh điển nhất của thành viên mới là chạy `git add .` khi dự án chưa có file `.gitignore`. Kết quả sau 5 phút ngồi chờ upload: toàn bộ thư mục `Library/` nặng 4 GB của Unity hoặc `node_modules/` gần 40.000 file bị đẩy thẳng lên GitHub, kéo theo một file `.env` chứa nguyên mật khẩu database hoặc khóa API thanh toán.

Tin vui là phòng tránh chuyện này cực kỳ đơn giản, và kể cả khi đã lỡ tay commit rồi thì vẫn có quy trình dọn dẹp đàng hoàng.

## 1. File `.gitignore` hoạt động như thế nào?

File `.gitignore` là một file text đặt ở thư mục gốc của repo (bạn cũng có thể đặt thêm `.gitignore` ở thư mục con nếu cần quy tắc cục bộ). Nó liệt kê danh sách các mẫu tên file và thư mục mà Git phải **lờ đi** khi quét trạng thái Working Tree.

Các quy tắc cú pháp cốt lõi bạn cần nhớ:

| Mẫu trong `.gitignore` | Ý nghĩa thực tế |
| --- | --- |
| `# Bình luận` | Dòng chú thích, Git bỏ qua |
| `*.log` | Bỏ qua mọi file có đuôi `.log` ở bất kỳ thư mục nào |
| `Library/` | Dấu `/` ở cuối chỉ khớp **thư mục**, không khớp file cùng tên |
| `/build/` | Dấu `/` ở đầu chỉ khớp thư mục `build/` ngay tại gốc repo, không khớp `src/build/` |
| `**/*.tmp` | Khớp mọi file `.tmp` ở mọi cấp thư mục con |
| `!important.log` | Dấu `!` là ngoại lệ: vẫn theo dõi `important.log` dù đã chặn `*.log` trước đó |

Một nguyên tắc nhỏ nhưng hay cứu người: **Git không theo dõi thư mục rỗng**. Nếu dự án của bạn cần giữ một thư mục trống (ví dụ `exports/`) trong repo nhưng bỏ qua mọi file sinh ra bên trong nó, anh em đặt một file rỗng tên `.gitkeep` vào đó rồi ghi quy tắc:

```text
exports/*
!exports/.gitkeep
```

## 2. Mẫu `.gitignore` chuẩn thực chiến cho Unity và Node.js

Đừng tự ngồi gõ lại từ đầu vì rất dễ sót. Bạn có thể tham khảo hoặc copy ngay hai bộ nền tảng bên dưới cho 90% dự án hằng ngày.

### Mẫu gọn chuẩn cho Unity

Trong Unity, những thư mục như `Library/`, `Temp/`, `Obj/` và `Logs/` là cache máy nào mở Unity lên sẽ tự sinh lại, tuyệt đối không đẩy lên Git. Ngược lại, **tất cả file `.meta` đi kèm tài nguyên trong `Assets/` bắt buộc phải giữ lại** để Unity không bị mất tham chiếu prefab và script giữa các máy.

```gitignore
# Cache và thư mục tạm do Unity tự sinh lại
/[Ll]ibrary/
/[Tt]emp/
/[Oo]bj/
/[Bb]uild/
/[Bb]uilds/
/[Ll]ogs/
/[Uu]ser[Ss]ettings/

# File sinh bởi IDE (Visual Studio, Rider, VS Code)
.vs/
.idea/
*.csproj
*.unityproj
*.sln
*.suo
*.tmp
*.user
*.userprefs
*.pidb
*.booproj
*.svd
*.pdb
*.mdb
*.opendb
*.VC.db

# File hệ điều hành
.DS_Store
Thumbs.db

# Crash log và file nháp
sysinfo.txt
*.apk
*.aab
*.unitypackage
crashlytics-build.properties
```

### Mẫu gọn chuẩn cho Node.js / Next.js / TypeScript

```gitignore
# Thư mục thư viện và bản build
node_modules/
.next/
dist/
out/
build/
coverage/

# Biến môi trường chứa key nhạy cảm
.env
.env.local
.env.*.local

# File log và hệ điều hành
npm-debug.log*
yarn-error.log*
pnpm-debug.log*
.DS_Store
Thumbs.db
```

> **Thói quen tốt cho dự án web:** luôn bỏ `.env` vào `.gitignore`, nhưng giữ lại một file mẫu tên `.env.example` (chỉ chứa tên biến như `DATABASE_URL=` và để trống giá trị) để đồng đội clone về biết cần điền những biến nào.

## 3. Vì sao đã thêm vào `.gitignore` mà Git vẫn hiện file đó?

Đây là câu hỏi gặp gần như mỗi tuần. Câu trả lời ngắn gọn: **`.gitignore` chỉ có tác dụng với các file chưa từng được Git theo dõi (untracked)**. Nếu trước đó bạn đã lỡ `git add` và `git commit` thư mục `Library/` hay file `.env`, Git vẫn tiếp tục theo dõi chúng bất chấp bạn vừa sửa `.gitignore`.

Cách xử lý đúng là rút file đó ra khỏi Staging/Index nhưng **vẫn giữ nguyên file trên ổ cứng của bạn** nhờ cờ `--cached`:

```bash
# Gỡ 1 file đơn lẻ khỏi Git nhưng không xóa file thật trên máy
git rm --cached .env

# Gỡ cả một thư mục (thêm -r để đệ quy)
git rm -r --cached Library/
git rm -r --cached node_modules/
```

Sau đó commit lại thay đổi này:

```bash
git add .gitignore
git commit -m "Stop tracking .env and build cache folders"
```

Kể từ commit này trở đi, `.env` và `Library/` vẫn nằm yên trên máy bạn để chạy dự án, nhưng Git sẽ chính thức bỏ qua chúng.

## 4. Cảnh báo đặc biệt khi lỡ push file nhạy cảm (`.env`, API key) lên GitHub

Chạy `git rm --cached .env` chỉ xóa file đó ở commit **hiện tại**, còn các commit cũ trong lịch sử vẫn còn nguyên nội dung file đó. Bất kỳ ai chạy `git log -p` hoặc xem lịch sử trên GitHub đều đọc lại được mật khẩu cũ.

Nếu bạn lỡ push secret lên một repo công khai (hoặc thậm chí repo công ty), hãy làm theo đúng thứ tự ưu tiên sau:

1. **Thu hồi và tạo mới (rotate) key/mật khẩu ngay lập tức.** Đừng nghĩ việc xóa lịch sử Git là đủ an toàn, vì các bot quét tự động trên GitHub thường thu thập API key chỉ sau vài chục giây kể từ lúc bạn push.
2. Sau khi đã đổi key mới, nếu vẫn cần dọn sạch dấu vết khỏi lịch sử commit (hoặc muốn xóa file nặng hàng trăm MB làm phình repo), sử dụng công cụ chuyên dụng như `git filter-repo` rồi đẩy lại lịch sử mới cùng sự thống nhất của cả team.

## 5. Debug nhanh khi không hiểu tại sao một file bị ẩn

Đôi khi bạn tạo một file mới trong dự án nhưng chạy `git status` mãi không thấy hiện ra, nghi ngờ bị dính một quy tắc `.gitignore` nào đó (có thể nằm ở thư mục cha hoặc file ignore toàn cục trên máy). Hãy hỏi thẳng Git:

```bash
git check-ignore -v Assets/Config/local.env
```

Git sẽ chỉ đích danh file `.gitignore` nào, ở dòng số mấy, và mẫu quy tắc nào đang chặn file của bạn:

```text
.gitignore:14:*.env    Assets/Config/local.env
```

Nắm xong cách giữ repo sạch sẽ không rác và không lộ bí mật, ta đã kết thúc phần nền tảng. Tiếp theo, hãy bước sang sức mạnh thật sự giúp làm việc song song cực sướng trong Git: [Branch và cách chuyển nhánh an toàn với git switch](/docs/git/branch-va-checkout-switch).
