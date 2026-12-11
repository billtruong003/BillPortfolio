---
title: "Xử lý Merge Conflict bình tĩnh: từ code đến Scene Unity"
description: "Cách đọc chính xác marker conflict <<<<<<< ======= >>>>>>>, gỡ conflict gọn gàng bằng VS Code hoặc CLI, thoát hiểm với git merge --abort và chiến lược tránh conflict file .unity và .prefab trong Unity."
section: "Nhánh & Hợp nhất"
order: 7
tags: ["git", "merge conflict", "unity", "scene", "vs code"]
---

Cảm giác thấy dòng chữ đỏ `CONFLICT (content): Merge conflict in PlayerStats.cs` lần đầu tiên thường khiến người mới toát mồ hôi hột, thậm chí nhiều bạn sợ quá bèn xóa cả thư mục dự án đi clone lại từ đầu.

Hãy đổi góc nhìn một chút: **Merge Conflict không phải là lỗi của Git, cũng không có nghĩa là bạn làm hỏng repo.** Nó đơn giản chỉ là Git đang lịch sự dừng lại và hỏi bạn: *"Cả nhánh này lẫn nhánh kia đều sửa đúng cùng một dòng code, mình không dám tự đoán bản nào đúng, bạn chọn giúp mình nhé!"*.

## 1. Đọc đúng bộ 3 dấu phân cách (Conflict Markers)

Khi xảy ra xung đột, Git sẽ tạm dừng quá trình merge và chèn thẳng hai phiên bản đang tranh chấp vào ngay trong file bị conflict, kẹp giữa ba ký hiệu đặc biệt:

```csharp
public class PlayerStats
{
<<<<<<< HEAD
    public float moveSpeed = 6.5f;
    public int maxHealth = 120;
=======
    public float moveSpeed = 7.0f;
    public int maxHealth = 100;
>>>>>>> feat/rebalance-combat
}
```

Cách đọc không bao giờ nhầm:

- **`<<<<<<< HEAD`** đến **`=======`**: phần code **hiện tại** trên nhánh bạn đang đứng (thường gọi là *Current Change*).
- **`=======`** đến **`>>>>>>> feat/rebalance-combat`**: phần code **đang được kéo vào** từ nhánh kia (thường gọi là *Incoming Change*).

> **Lưu ý khi conflict lúc đang `rebase`:** vai trò của `HEAD` sẽ đảo nhẹ so với `merge` (vì lúc rebase, Git đang đứng tạm trên đỉnh nhánh `main` và áp từng commit nhánh bạn lên trên). Nên hãy luôn đọc tên nhánh ghi ngay sau dấu `>>>>>>>` thay vì đoán theo thói quen.

Một mẹo cực hay ít người biết là bật chế độ hiển thị **3 phần (`zdiff3`)** để Git cho xem luôn bản gốc trước khi cả hai người cùng sửa:

```bash
git config --global merge.conflictStyle zdiff3
```

Khi bật chế độ này, giữa hai bản sẽ hiện thêm một khối `|||||||` chứa code gốc ban đầu. Nhìn vào bản gốc là bạn nhận ra ngay đồng đội đã đổi dòng nào và bạn đã đổi dòng nào, tránh xóa nhầm code của nhau.

## 2. Quy trình 5 bước gỡ conflict gọn gàng

Mỗi khi gặp conflict, cứ hít thở sâu rồi đi lần lượt đúng 5 bước này:

### Bước 1: Kiểm tra danh sách file đang xung đột

```bash
git status
```

Tìm mục `Unmerged paths` (thường ghi `both modified: ...`). Đừng bỏ sót file nào.

### Bước 2: Mở file và chọn phiên bản đúng

Bạn có hai cách gỡ:

- **Dùng VS Code (khuyên dùng cho hầu hết trường hợp):** mở file có dấu `!` màu đỏ trong mục *Source Control*. Ngay phía trên khối conflict có sẵn 4 nút bấm nhanh:
  - *Accept Current Change*: giữ bản hiện tại.
  - *Accept Incoming Change*: lấy bản từ nhánh kia.
  - *Accept Both Changes*: giữ cả hai (rất hay dùng khi cả hai người đều thêm 2 hàm mới ở cuối file).
  - Hoặc bấm nút **Resolve in Merge Editor** ở góc dưới bên phải để so sánh trực quan 3 khung cạnh nhau.
- **Sửa tay trực tiếp:** tự chỉnh lại đoạn code sao cho hợp logic nhất (có khi bạn cần lấy `moveSpeed = 7.0f` của đồng đội nhưng giữ `maxHealth = 120` của mình), rồi **xóa sạch hoàn toàn cả 3 dòng marker** `<<<<<<<`, `=======`, `>>>>>>>`.

### Bước 3: Kiểm tra biên dịch và chạy thử

Đừng bao giờ gỡ conflict xong là commit ngay mà chưa kiểm tra. Hãy build lại dự án (Unity compile, `dotnet build`, `npm run build` hoặc chạy unit test) để chắc chắn không sót dấu ngoặc nhọn hay biến nào bị đổi tên.

### Bước 4: Đánh dấu đã xử lý xong bằng `git add`

```bash
git add Assets/Scripts/PlayerStats.cs
```

### Bước 5: Hoàn tất quá trình merge (hoặc rebase)

- Nếu bạn đang **merge**:
  ```bash
  git commit
  ```
  (Git đã điền sẵn thông điệp merge, bạn chỉ cần lưu và đóng editor.)
- Nếu bạn đang **rebase**:
  ```bash
  git rebase --continue
  ```

## 3. Nút thoát hiểm khẩn cấp: `git merge --abort`

Giả sử bạn lỡ gộp nhầm nhánh, hoặc thấy hàng chục file báo conflict mà giờ chưa kịp ngồi hỏi đồng đội xem đoạn code đó nên giữ bản nào. Đừng cố sửa bừa. Hãy chạy một lệnh duy nhất để rút lui an toàn:

```bash
# Nếu đang merge
git merge --abort

# Nếu đang rebase
git rebase --abort
```

Toàn bộ Working Tree và Staging Area sẽ quay về trạng thái y hệt trước lúc bạn bấm gộp, không mất một ký tự nào.

## 4. Nỗi ám ảnh riêng của dev game: Conflict file `.unity` (Scene) và `.prefab`

Với file code `.cs`, `.ts` hay `.py`, gỡ conflict text rất đơn giản. Nhưng trong dự án Unity, file `.unity` và `.prefab` thực chất là các file **YAML dài hàng chục nghìn dòng** chứa hàng loạt `fileID` và số thực tọa độ máy tự sinh:

```yaml
--- !u!4 &1128492019
Transform:
  m_ObjectHideFlags: 0
  m_LocalPosition: {x: 12.40001, y: 0.5, z: -4.200001}
  m_Children:
  - {fileID: 883920112}
```

Nếu hai thành viên cùng mở `MainScene.unity` lên di chuyển đồ đạc và lưu lại, tự tay sửa marker conflict trong file YAML gần như chắc chắn sẽ làm hỏng cấu trúc scene, mất tham chiếu script hoặc khiến Unity báo lỗi không mở được scene.

Kinh nghiệm xương máu ở các studio game để sống chung hòa bình với Unity Scene:

1. **Không bao giờ để hai người sửa chung một file `.unity` cùng lúc.** Trước khi đụng vào scene chính, nhắn một câu trên Slack/Discord (ví dụ *"Mình giữ `Level_01.unity` khoảng 30 phút nhé"*).
2. **Tách nhỏ thế giới game bằng Prefab và Additive Scenes.** Thay vì nhét toàn bộ UI, ánh sáng, môi trường, nhân vật vào 1 scene duy nhất, hãy đóng gói từng cụm thành Prefab riêng (hoặc tách thành `Level01_Env.unity`, `Level01_Lighting.unity`, `Level01_Logic.unity`). Designer chỉnh đèn, coder chỉnh logic trên hai file độc lập thì sẽ chẳng bao giờ đụng nhau.
3. **Khi đã lỡ conflict file Scene:** thường cách sạch nhất là chọn hẳn một phiên bản bằng lệnh `git checkout --ours Assets/Scenes/Main.unity` (giữ bản của nhánh hiện tại) hoặc `git checkout --theirs Assets/Scenes/Main.unity` (lấy bản của nhánh đang gộp), rồi người còn lại làm lại thay đổi nhỏ kia trong Unity Editor cho chắc ăn.
4. **Bật sẵn Unity Smart Merge (`UnityYAMLMerge`):** công cụ tích hợp sẵn của Unity hiểu cấu trúc YAML để tự động gộp an toàn hơn công cụ text thuần của Git. Ta sẽ cấu hình chi tiết công cụ này ở bài cuối cùng về Git LFS và workflow Unity.

Xong phần làm chủ nhánh và conflict ngay trên máy local, giờ là lúc đưa code lên đám mây và phối hợp nhịp nhàng với đồng đội qua bài [Remote, GitHub và quy trình mở Pull Request chuẩn chỉnh](/docs/git/remote-github-va-pull-request).
