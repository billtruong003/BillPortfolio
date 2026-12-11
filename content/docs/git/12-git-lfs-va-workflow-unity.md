---
title: "Git LFS, Unity Smart Merge và Workflow chuẩn cho team Game & Web"
description: "Cấu hình Git LFS cho asset nặng (.fbx, .png, .psd, .wav, .unitypackage), viết .gitattributes chuẩn cùng Unity Smart Merge (UnityYAMLMerge), áp dụng Conventional Commits và checklist trước khi push."
section: "Làm việc nhóm"
order: 12
tags: ["git", "git lfs", "unity", "gitattributes", "conventional commits", "workflow"]
---

Nếu dự án của bạn chỉ toàn mã nguồn text như TypeScript, C# hay Python thì Git thuần chạy nhẹ như lông hồng suốt nhiều năm. Nhưng chỉ cần bước sang dự án game Unity, Unreal hay dự án web chứa nhiều video, file thiết kế `.psd`, model `.fbx` và âm thanh `.wav`, bạn sẽ sớm gặp cơn ác mộng: thư mục `.git` phình lên 15 GB, mỗi lần `git clone` mất gần nửa tiếng và GitHub báo lỗi từ chối nhận file vượt quá 100 MB.

Bài cuối cùng này sẽ gom trọn bộ cấu hình thực chiến mà các studio game và đội kỹ thuật chuyên nghiệp đang dùng để repo lớn vẫn nhẹ, mượt và ít xung đột nhất.

## 1. Git LFS: giải pháp cho các file nhị phân dung lượng lớn

Lý do Git thuần ghét file nhị phân (binary) là vì nó không thể nén chênh lệch giữa hai phiên bản của một file `.psd` hay `.fbx` hiệu quả như file text. Mỗi lần artist sửa một chi tiết nhỏ trên file texture 40 MB và commit lại, Git gần như lưu thêm nguyên một bản 40 MB mới vào lịch sử. Sau 20 lần chỉnh sửa, riêng 1 cái texture đó đã ngốn gần 1 GB lịch sử tải về cho mọi thành viên trong team.

**Git LFS (Large File Storage)** giải quyết triệt để chuyện này bằng một ý tưởng thông minh:

- Thay vì nhét file `.fbx` 50 MB trực tiếp vào lịch sử commit, Git chỉ lưu một **file con trỏ text nhỏ xíu (khoảng 130 byte)** ghi mã nhận dạng và kích thước file.
- File thật 50 MB được lưu tách riêng trên máy chủ LFS. Khi bạn checkout một nhánh cụ thể, Git LFS mới chỉ tải về đúng phiên bản asset của commit đó thay vì bắt bạn tải toàn bộ 20 phiên bản cũ từ năm ngoái.

### Cài đặt và kích hoạt Git LFS

Bộ cài Git trên Windows thường đi kèm sẵn LFS; trên macOS bạn cài thêm qua `brew install git-lfs`. Sau đó kích hoạt một lần duy nhất cho máy:

```bash
git lfs install
```

Trong thư mục gốc của repo dự án, khai báo các định dạng file nặng cần đẩy qua LFS **trước khi commit các file đó lần đầu**:

```bash
git lfs track "*.fbx"
git lfs track "*.png"
git lfs track "*.psd"
git lfs track "*.wav"
git lfs track "*.unitypackage"
```

Mọi lệnh `git lfs track` sẽ tự động ghi quy tắc vào file **`.gitattributes`**. Bạn **phải commit file `.gitattributes` trước** rồi mới add các file asset vào repo. Để kiểm tra xem các file nặng đã thực sự được quản lý bởi LFS chưa:

```bash
git lfs ls-files
```

> **Lưu ý về hạn mức dung lượng:** GitHub miễn phí cấp dung lượng lưu trữ và băng thông LFS ở mức giới hạn cơ bản cho repo cá nhân. Nếu dự án game của bạn có vài GB tài nguyên 3D và nhiều người clone liên tục, hãy cân nhắc gói LFS mở rộng của GitHub, Azure DevOps (hỗ trợ dung lượng LFS rất rộng rãi cho team nhỏ), hoặc GitLab tự host.

## 2. File `.gitattributes` chuẩn cho dự án Unity

Thay vì gõ từng lệnh `git lfs track` rời rạc, cách nhanh và sạch nhất là tạo sẵn file `.gitattributes` ở thư mục gốc của repo ngay từ ngày đầu khởi tạo dự án. File này làm luôn cả 3 việc: khóa chuẩn xuống dòng `LF`, kích hoạt Unity Smart Merge cho Scene/Prefab, và đẩy toàn bộ asset nhị phân lên LFS.

```gitattributes
# 1. Chuẩn hóa ký tự xuống dòng cho toàn bộ file text
* text=auto eol=lf

# 2. Kích hoạt Unity Smart Merge cho Scene, Prefab và Asset YAML
*.unity merge=unityyamlmerge eol=lf
*.prefab merge=unityyamlmerge eol=lf
*.asset merge=unityyamlmerge eol=lf
*.mat merge=unityyamlmerge eol=lf
*.controller merge=unityyamlmerge eol=lf

# 3. Quản lý file nhị phân nặng bằng Git LFS
# 3D Models
*.fbx filter=lfs diff=lfs merge=lfs -text
*.obj filter=lfs diff=lfs merge=lfs -text
*.blend filter=lfs diff=lfs merge=lfs -text

# Hình ảnh & Texture
*.png filter=lfs diff=lfs merge=lfs -text
*.jpg filter=lfs diff=lfs merge=lfs -text
*.jpeg filter=lfs diff=lfs merge=lfs -text
*.tga filter=lfs diff=lfs merge=lfs -text
*.psd filter=lfs diff=lfs merge=lfs -text
*.exr filter=lfs diff=lfs merge=lfs -text
*.hdr filter=lfs diff=lfs merge=lfs -text

# Âm thanh & Video
*.wav filter=lfs diff=lfs merge=lfs -text
*.mp3 filter=lfs diff=lfs merge=lfs -text
*.ogg filter=lfs diff=lfs merge=lfs -text
*.mp4 filter=lfs diff=lfs merge=lfs -text

# Gói tài nguyên & Font
*.unitypackage filter=lfs diff=lfs merge=lfs -text
*.ttf filter=lfs diff=lfs merge=lfs -text
*.otf filter=lfs diff=lfs merge=lfs -text
```

Một lưu ý quan trọng trong Unity Editor: vào **Edit > Project Settings > Editor**, đảm bảo mục **Asset Serialization Mode** đang đặt là **Force Text** và **Version Control Mode** là **Visible Meta Files** (Unity bản mới mặc định bật sẵn hai mục này rồi, nhưng luôn nên kiểm tra lại khi nhận dự án cũ).

## 3. Cấu hình Unity Smart Merge (`UnityYAMLMerge`)

Ở phần 2 ta đã gán quy tắc `merge=unityyamlmerge` cho `.unity` và `.prefab`, nhưng Git trên máy bạn cần biết đường dẫn tới file thực thi `UnityYAMLMerge` nằm trong thư mục cài đặt Unity.

Hãy mở file `.git/config` của dự án (hoặc `~/.gitconfig` nếu muốn dùng chung cho mọi dự án) và thêm đoạn cấu hình sau (nhớ chỉnh lại đúng số phiên bản Unity bạn đang cài):

### Trên Windows

```ini
[merge]
    tool = unityyamlmerge

[mergetool "unityyamlmerge"]
    trustExitCode = false
    cmd = 'C:/Program Files/Unity/Hub/Editor/6000.0.23f1/Editor/Data/Tools/UnityYAMLMerge.exe' merge -p "$BASE" "$REMOTE" "$LOCAL" "$MERGED"
```

### Trên macOS

```ini
[merge]
    tool = unityyamlmerge

[mergetool "unityyamlmerge"]
    trustExitCode = false
    cmd = '/Applications/Unity/Hub/Editor/6000.0.23f1/Unity.app/Contents/Tools/UnityYAMLMerge' merge -p "$BASE" "$REMOTE" "$LOCAL" "$MERGED"
```

Khi xảy ra xung đột ở file `.unity` hay `.prefab`, bạn chỉ cần chạy `git mergetool`. Công cụ của Unity sẽ tự phân tích ngữ nghĩa các GameObject, gộp sạch sẽ các thay đổi không đụng nhau (ví dụ một người chỉnh vị trí cây cối, người kia thêm một nút UI mới) và chỉ hỏi ý kiến bạn nếu cả hai cùng chỉnh đúng một thuộc tính trên cùng một object.

## 4. Viết Commit Message chuẩn với Conventional Commits

Khi dự án kéo dài qua 500 commit, một dòng log kiểu `update code`, `fix bug 2`, `sua lai` hoàn toàn vô nghĩa. Chuẩn **Conventional Commits** cực kỳ gọn nhẹ nhưng giúp đọc `git log` sướng hơn gấp nhiều lần, thậm chí hỗ trợ sinh changelog tự động khi phát hành bản mới.

Cấu trúc chuẩn chỉ gồm một dòng:

```text
<type>(<scope tùy chọn>): <mô tả ngắn gọn bằng động từ nguyên mẫu>
```

Các `type` dùng nhiều nhất hằng ngày:

| Type | Khi nào dùng? | Ví dụ thực tế |
| --- | --- | --- |
| `feat` | Thêm tính năng mới | `feat(combat): add perfect parry slow-motion window` |
| `fix` | Sửa lỗi | `fix(auth): prevent token refresh loop on 401` |
| `refactor` | Tái cấu trúc code, không đổi hành vi | `refactor(inventory): extract item sorting into pure service` |
| `perf` | Cải thiện hiệu năng, FPS, bộ nhớ | `perf(ui): pool damage popup text objects` |
| `docs` | Cập nhật tài liệu, README | `docs: add local setup guide for Unity 6` |
| `chore` | Việc bảo trì, nâng cấp package, CI, `.gitignore` | `chore(deps): upgrade urp to 17.0.3` |

Nếu làm dự án nội bộ hoàn toàn tiếng Việt, bạn hoàn toàn có thể viết mô tả tiếng Việt sau dấu hai chấm như `fix(shop): chặn bấm mua hai lần khi mạng chậm`, miễn là cả team thống nhất một ngôn ngữ duy nhất cho đồng bộ.

## 5. Checklist 30 giây trước khi gõ `git push`

Trước khi đẩy code lên cho cả team hoặc mở Pull Request, lướt nhanh qua đúng 5 gạch đầu dòng này sẽ cứu bạn khỏi 90% lỗi ngớ ngẩn:

1. **Chạy `git status -sb`:** kiểm tra có file nháp, file `.env`, hoặc file `.meta` mồ côi nào lỡ lọt vào không.
2. **Soi nhanh `git diff --staged` (hoặc `git log -p -n 1`):** xóa sạch các dòng `Debug.Log`, `console.log`, hoặc đoạn code comment tạm.
3. **Kéo code mới nhất từ nhánh chính:** đồng bộ `main` vào nhánh cá nhân trước để xử lý hết conflict ngay trên máy mình thay vì đẩy lên làm đỏ CI.
4. **Build và test lại lần cuối sau khi đồng bộ:** đảm bảo dự án biên dịch sạch sẽ, không thiếu tham chiếu hay gãy unit test.
5. **Kiểm tra tên nhánh đang đứng:** chắc chắn bạn đang `git push` lên nhánh tính năng (`feat/...`, `fix/...`) chứ không vô tình đẩy nhầm thẳng vào `main`.

Chúc mừng bạn đã đi trọn 12 bài của lộ trình **Git & Workflow thực chiến**. Đừng cố học thuộc lòng mọi cờ lệnh ngay trong một ngày; cứ mở terminal lên, áp dụng dần từng thói quen nhỏ như `git add -p`, `git switch -c`, `git pull --rebase` và `git worktree` vào chính dự án bạn đang làm hôm nay. Chừng hai tuần sau, Git sẽ trở thành phản xạ tự nhiên giúp bạn tự tin thử nghiệm mọi ý tưởng lớn mà không bao giờ còn nỗi lo mất code nữa.
