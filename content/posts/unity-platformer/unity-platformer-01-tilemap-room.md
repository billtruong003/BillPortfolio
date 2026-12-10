---
title: "Platformer #1: Một căn phòng vẽ bằng một viên gạch"
date: "2026-09-28"
lang: vi
translationKey: unity-platformer-01-tilemap-room
series: "platformer"
order: 1
excerpt: "Dựng RuleTile 15 rule để Unity tự chọn ô góc, ô cạnh, rồi vẽ căn phòng 64×36 tile bằng đúng một tile. Gộp 528 collider vuông thành một đường bao liền để nhân vật không vấp."
coverImage: "/images/posts/unity-platformer/01/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Tilemap", "RuleTile", "Tutorial"]
published: true
featured: false
---

Ở bài 0 mình đã khoá xong khung nhìn 32 × 18 tile sắc nét rồi. Giờ sang bài 1, anh em mình sẽ dựng căn phòng đầu tiên rộng 64 × 36 tile (gấp đôi mỗi chiều để bài 5 camera có chỗ chạy theo nhân vật), đủ sàn, tường, trần, ba bệ nhảy, bậc thang, khe nhảy tường và collider liền mạch.

![Toàn bộ căn phòng 64 x 36 tile với vị trí các bệ, bậc và khe](/images/posts/unity-platformer/01/room-layout.webp)

Khung vàng ở góc dưới trái là phần camera của bài 0 nhìn thấy.

## Cấu trúc 9 ô của tileset

Nếu chỉ lấy một ô cỏ cho hàng trên cùng và một ô đất cho bên dưới rồi tô, mọi đầu bệ sẽ bị cắt phẳng như dao và không có viền đáy. Phóng to `Tileset.png` và đánh số từng ô từ trái sang phải, trên xuống dưới để thấy bộ terrain mà hoạ sĩ đã vẽ sẵn:

![Ba hàng đầu của tileset được đánh số, khối 3x3 ở góc trái được khoanh đỏ](/images/posts/unity-platformer/01/tileset-numbered.webp)

Khối 3 × 3 khoanh đỏ chứa đủ 9 vị trí của một khối đất hoàn chỉnh:

```
 0   1   2     góc trên trái   cạnh trên   góc trên phải
16  17  18     cạnh trái       giữa        cạnh phải
32  33  34     góc dưới trái   cạnh dưới   góc dưới phải
```

Mỗi vị trí mép trái, góc cỏ uốn, cạnh đáy đều có ô riêng. So sánh đầu trái của bệ 1 khi tô tay bằng 2 ô với khi dùng đủ 9 ô:

![Đầu trái của bệ 1: sơn tay bằng 2 ô bị cắt phẳng, RuleTile có viền tối quanh cạnh và ô góc cỏ uốn](/images/posts/unity-platformer/01/edge-two-tiles-vs-ruletile.webp)

Bản dưới có viền tối bao quanh, cạnh dưới có đường kết thúc và góc trên trái có mép cỏ uốn riêng, nhìn khác hẳn liền. Căn phòng này có tới 528 ô, nếu tô tay thì mỗi lần nhích một cái bệ là phải ngồi sửa lại toàn bộ ô xung quanh rất cực; **RuleTile** của Unity sẽ tự chọn đúng sprite dựa trên trạng thái các ô hàng xóm cho anh em.

## Cắt tileset

`Tileset.png` có kích thước 256 × 176 (16 × 11 ô). Áp setting import giống bài 0 (`Sprite (2D and UI)`, Sprite Mode `Multiple`, PPU `16`, `Point (no filter)`, `Compression None`), Apply rồi mở **Sprite Editor > Slice**:

- Type: `Grid By Cell Size`
- Pixel Size: `16` × `16`
- Pivot: `Center`
- **Keep Empty Rects**: bật

Bấm Slice rồi Apply:

![Sprite Editor của Tileset.png sau khi cắt lưới 16x16, ô Tileset_0 được chọn](/images/posts/unity-platformer/01/tileset-sliced.webp)

Dòng **Keep Empty Rects** là chỗ rất hay bị bỏ sót nha. Tileset này có nhiều ô trống: nếu tắt mục này, Unity chỉ đánh số các ô có hình khiến chỉ số bị dồn lệch khỏi vị trí lưới. Bật lên thì `Tileset_17` luôn nằm đúng hàng 2 cột 2, và anh em nhận đủ 176 sprite từ `Tileset_0` đến `Tileset_175`. Pivot để `Center` vì Tilemap căn tâm sprite khớp tâm ô lưới 1 × 1 unit.

## Dựng RuleTile với 15 quy tắc

RuleTile kiểm tra các ô hàng xóm mỗi khi một ô được tô hoặc xoá, rồi chọn sprite theo quy tắc khớp đầu tiên. Trong `Assets/_Platformer/Art/Tiles`, tạo **Create > 2D > Tiles > Rule Tile** tên `RT_Grass` (nếu thiếu menu, cài package **2D Tilemap Extras** trong Package Manager).

Trên `RT_Grass`, đặt **Default Sprite** là `Tileset_17` (ô giữa dùng khi không khớp quy tắc nào) và **Default Collider** là `Grid` (collider vuông 1×1 khớp ô lưới, gọn hơn collider bám hình vì toàn bộ tile đất đều là khối đặc 16×16).

Thêm 15 mục vào danh sách **Tiling Rules**. Ở mỗi quy tắc, gán sprite đầu ra, đặt `Collider = Grid`, và cấu hình lưới 3 × 3 hàng xóm (mũi tên xanh là có cùng tile, X đỏ là trống, để trắng là không xét):

![Inspector của RT_Grass: Default Sprite Tileset_17, Default Collider Grid, 15 Tiling Rules, bốn rule đầu với lưới hàng xóm và sprite tương ứng](/images/posts/unity-platformer/01/ruletile-inspector.webp)

Đầy đủ 15 quy tắc của `RT_Grass`:

![Sơ đồ 15 rule: 9 rule cho khối dày, 6 rule cho hàng đơn và cột đơn, mỗi rule có lưới hàng xóm và sprite](/images/posts/unity-platformer/01/ruletile-15-rules.webp)

Chín quy tắc đầu phục vụ khối đất dày tối thiểu 2 ô mỗi chiều. Nếu chỉ dừng ở 9 quy tắc này, một bệ chỉ cao 1 ô sẽ vừa trống trên vừa trống dưới, không khớp rule nào và rơi về Default Sprite `Tileset_17` (mất sạch cỏ). Sáu quy tắc sau xử lý trọn vẹn hàng đơn (đầu trái, giữa, đầu phải) và cột đơn (đỉnh, giữa, đáy) để sau này các bạn tự vẽ màn không phải quay lại vá thêm tile.

Bốn ô chéo luôn để trống vì bộ art không có tile góc lõm (chỗ tường đứng gặp mặt sàn), dẫn tới góc trong hơi cụt:

![Góc trong chỗ tường trái gặp sàn: viền tường dừng đột ngột, cỏ bắt đầu ngay sát tường](/images/posts/unity-platformer/01/notch-inner-corner.webp)

Đây là giới hạn của tileset; muốn góc trong mượt cần vẽ thêm ô góc lõm rồi xét thêm ô chéo. Unity duyệt danh sách quy tắc từ trên xuống và lấy quy tắc khớp đầu tiên. Do cả 15 quy tắc trên đều xét đủ 4 hướng chính nên chúng không trùng nhau (khi tự thêm quy tắc có ô để trắng, nhớ đặt quy tắc cụ thể hơn lên trên).

## Tilemap và Tile Palette

Tạo **GameObject > 2D Object > Tilemap > Rectangular**, đổi tên object con thành `Tilemap_Ground`, giữ nguyên `Grid` ở `(0, 0, 0)` với Cell Size `(1, 1, 0)`.

Mở **Window > 2D > Tile Palette**, tạo palette mới tên `PAL_Grass` (Grid `Rectangular`, Cell Size `Automatic`) lưu trong `Art/Tiles/Palettes`, rồi kéo `RT_Grass` vào palette:

![Cửa sổ Tile Palette: dropdown mục tiêu là Tilemap_Ground, palette PAL_Grass chứa RT_Grass](/images/posts/unity-platformer/01/tile-palette.webp)

Ô trong palette hiện sprite mặc định `Tileset_17`. Đảm bảo Active Tilemap chọn `Tilemap_Ground`, chọn `RT_Grass` rồi dùng công cụ **Box Fill** (hình ô vuông nét đứt) để kéo vùng chữ nhật nhanh trong Scene view.

## Vẽ căn phòng 64 × 36

Đếm ô theo lưới 1 unit trong Scene view (gốc ở góc dưới trái) và tô theo bảng toạ độ sau:

| Phần | Ô x | Ô y | Để làm gì |
|---|---|---|---|
| Sàn | 0 tới 63 | 0 tới 1 | Mặt sàn ở y = 2 |
| Tường trái | 0 tới 1 | 2 tới 33 | Biên trái, bài 5 camera dừng ở đây |
| Tường phải | 62 tới 63 | 2 tới 33 | Biên phải |
| Trần | 0 tới 63 | 34 tới 35 | Biên trên |
| Bệ 1 | 8 tới 16 | 5 tới 6 | Mặt trên cao hơn sàn 5 ô, bài 3 nhảy thường phải lên vừa tới |
| Bệ 2 | 20 tới 28 | 10 tới 11 | Cao hơn bệ 1 thêm 5 ô: đứng trên bệ 1 nhảy thường là lên tới |
| Bệ 3 | 34 tới 42 | 15 tới 16 | Cao hơn bệ 2 thêm 5 ô, leo từng bậc như một cầu thang lớn |
| Bậc | 30 tới 33 và 32 tới 33 | 2 và 3 | Hai bậc cao 1 ô và 2 ô |
| Hai cột | 48 tới 49 và 54 tới 55 | 2 tới 22 | Khe rộng 4 ô ở giữa cho wall jump ở bài 4 |

Mọi kích thước đều gắn trực tiếp với gameplay: bệ 1 cao đúng 5 ô để kiểm bằng mắt công thức nhảy bài 3, còn khe rộng 4 ô vừa đủ cho nhân vật rộng ~1 ô bật qua lại giữa hai vách.

Toàn bộ 528 ô chỉ dùng duy nhất `RT_Grass`. Anh em thử chọn công cụ Eraser xoá một ô giữa đỉnh bệ 1 xem: hai ô bên cạnh tự đổi thành ô góc, ô bên dưới tự mọc cỏ liền; xong bấm Ctrl+Z hoàn tác lại nhé.

## Gộp collider bằng Composite Collider 2D

Gắn **Tilemap Collider 2D** lên `Tilemap_Ground`. Component này đọc collider `Grid` từ `RT_Grass` và tạo ra 528 hình vuông rời nhau:

![Gizmo collider khi chưa gộp: mỗi ô gạch là một hình vuông riêng](/images/posts/unity-platformer/01/gizmo-no-composite.webp)

528 ô rời gây ra một lỗi kinh điển trong platformer Unity: sai số dấu phẩy động tại đường nối giữa hai ô phẳng làm mép ô sau nhô nhẹ, đủ để nhân vật chạy bình thường tự dưng vấp khựng hoặc nảy bất thường giữa sàn.

Mình gộp toàn bộ thành đường bao liền bằng ba bước gọn gàng:
1. Thêm **Composite Collider 2D** vào `Tilemap_Ground` (Unity tự thêm kèm **Rigidbody 2D**).
2. Đổi **Body Type** của Rigidbody 2D từ `Dynamic` sang `Static` nhé (quên bước này mà để Dynamic là bấm Play phát cả căn phòng rơi tuột khỏi màn hình luôn).
3. Ở Tilemap Collider 2D, đổi **Composite Operation** từ `None` sang `Merge` để chuyển toàn bộ hình sang Composite gộp.

![Inspector của Tilemap_Ground: Rigidbody 2D Static, Tilemap Collider 2D với Composite Operation Merge, Composite Collider 2D](/images/posts/unity-platformer/01/tilemap-ground-inspector.webp)

Gizmo sau khi gộp là một đường bao liền không còn mép nối trên mặt sàn:

![Gizmo collider sau khi gộp: một đường bao liền quanh sàn, tường và bệ](/images/posts/unity-platformer/01/gizmo-composite.webp)

Đường chéo bên trong góc dưới trái là Unity phân rã đa giác lõm thành các mảnh lồi để tính va chạm; nó nằm trong lòng khối đất nên không tạo mép vấp.

Cuối cùng, tạo User Layer tên `Ground` và gán cho `Tilemap_Ground` để bài 2 dùng dò chạm đất.

## Kiểm tra

Mở mục **Info** cuối Composite Collider 2D:

![Mục Info của Composite Collider 2D: Shape Count 14](/images/posts/unity-platformer/01/composite-info.webp)

`Shape Count` ở đây phải là `14` (gồm các khối tách rời và các mảnh lồi phân rã), còn ở Tilemap Collider 2D phải là `0` (xác nhận toàn bộ hình đã chuyển sang Composite). Nếu Tilemap Collider 2D vẫn ghi `528` thì `Composite Operation` đang là `None`.

Thả thử một khối vật lý: kéo `Tileset_92` (khối vuông xanh) vào `(12.5, 14, 0)`, thêm **Rigidbody 2D** và **Box Collider 2D** (tự khớp kích thước 1 × 1), rồi bấm Play:

![Khối vuông xanh nằm yên trên mặt cỏ của bệ 1](/images/posts/unity-platformer/01/drop-test.webp)

Ảnh này dùng nền sáng cho dễ nhìn viền gạch (trên nền `#1A1C2C`, viền tối của gạch và khối gần trùng màu nền nên nhìn như hở nhẹ dù đang chạm).

Chọn khối lúc Play, Position Y nằm ở khoảng `7.515`: đáy khối ở `7.0` (đỉnh bệ 1) cộng khoảng đệm `0.015` do Physics 2D giữ khoảng cách tối thiểu giữa hai collider (`Default Contact Offset = 0.01` trong Project Settings > Physics 2D) để chúng không lồng vào nhau. `0.015` unit chưa tới một phần tư pixel nên mắt không thấy.

Thoát Play rồi xoá khối thử đi nhé. Căn phòng đã cứng cáp xong xuôi, sang bài 2 mình sẽ thả nhân vật vào phòng với `Rigidbody2D` Dynamic và viết chuyển động chạy ngang đo rõ từng nhịp tăng tốc, phanh và quãng trượt.
