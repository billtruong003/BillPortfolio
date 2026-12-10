---
title: "Platformer #0: Đưa pixel art vào Unity mà không bị phá"
date: "2026-09-20"
updated: "2026-09-28"
lang: vi
series: "platformer"
order: 0
excerpt: "Import mặc định của Unity làm sprite mờ, đổi màu 97% số pixel, và trong template 3D còn co file 352×32 xuống 256×32. Bài này sửa import, chọn PPU 16, đặt pivot ở chân và khoá camera đúng 32×18 tile."
coverImage: "/images/posts/unity-platformer/00/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "Pixel Art", "Tutorial"]
published: true
featured: false
---

Setting import mặc định của Unity được tối ưu cho ảnh chụp và texture 3D, nên đưa pixel art vào là gần như hỏng toàn bộ: ảnh bị co kích thước, cạnh bị mờ, màu bị đổi. Bài này chốt toàn bộ nền tảng kỹ thuật trước khi viết code: sửa import chuẩn pixel, chọn PPU 16 để 1 tile bằng đúng 1 unit, đặt pivot ở chân nhân vật và khoá camera ở đúng khung nhìn 32 × 18 tile.

## Chuẩn bị

Mình dùng Unity 6000.3.10f1, dựng từ template Universal 3D vì project chứa chung một game khác. Nếu bạn tạo project mới chỉ để làm platformer thì chọn **Universal 2D**; chỗ nào hai template khác nhau mình sẽ ghi rõ.

Bộ art là Free Simple Platformer Game Kit của CraftPix: tile 16×16, nhân vật vẽ trong ô 32×32, địch trong ô 48×48. Bạn dùng bộ khác cũng được, miễn là nắm đúng kích thước ô tile gốc vì mọi thông số trong series đều suy ra từ đó.

Tạo cấu trúc thư mục trong `Assets/`:

```
_Platformer/
  Art/Sprites/
  Input/
  Prefabs/
  Scenes/
  ScriptableObjects/
  Scripts/
```

Tiền tố `_` chỉ để tách gọn với game còn lại trong cùng project; nếu làm một game độc lập thì bỏ lớp `_Platformer` cũng không ảnh hưởng tới các bài sau.

## Import thử một file trước

Trước khi kéo cả bộ art vào, kéo riêng `Player/Char1/Idle.png` (352×32 pixel, 11 frame đứng thở) vào `Art/Sprites/Player/Char1/` để bắt đúng từng lỗi của import mặc định.

Chọn file trong Project window và nhìn dòng thông số dưới ô preview ở cuối Inspector:

![Inspector của Idle.png với setting mặc định trong project 3D: Texture Type Default, Filter Mode Bilinear, Compression Normal Quality, dòng cuối ghi 256x32 DXT5](/images/posts/unity-platformer/00/import-default.webp)

Dòng đó ghi `256x32 RGBA Compressed DXT5`. File 352 pixel bị ép xuống còn 256 (mất gần một phần ba chiều ngang) mà Console không báo một dòng cảnh báo nào. Có ba thủ phạm nằm trong Inspector.

### Vì sao file bị co

Đổi Compression sang None nhưng giữ nguyên Texture Type vẫn ra `256×32`. Thủ phạm nằm trong mục **Advanced**:

![Mục Advanced mở ra, dòng Non-Power of 2 đang để ToNearest](/images/posts/unity-platformer/00/import-default-npot.webp)

Với Texture Type `Default`, **Non-Power of 2** mặc định là `ToNearest` để ép texture 3D về luỹ thừa của 2 (64, 128, 256, 512...). Vì 352 gần 256 hơn 512 nên Unity tự co chiều ngang xuống 256 và bỏ bớt pixel.

Bạn không cần chỉnh tay dòng này: đổi **Texture Type** sang `Sprite (2D and UI)` thì Unity tự tắt NPOT. Template Universal 2D đặt sẵn Sprite từ đầu nên tránh được lỗi này, còn hai lỗi tiếp theo thì template nào cũng gặp.

### Vì sao ảnh mờ

Mặc định **Filter Mode** là `Bilinear`: khi phóng to, Unity nội suy trộn màu giữa các pixel kề nhau để làm mịn ảnh chụp. Với pixel art, phép nội suy đó phá hỏng toàn bộ cạnh sắc:

![Cùng frame Idle phóng to: bên trái Bilinear bị nhoè cạnh, bên phải Point giữ từng khối pixel](/images/posts/unity-platformer/00/filter-bilinear-vs-point.webp)

Đổi sang `Point (no filter)` để mỗi pixel gốc nở thành một khối vuông đặc, không pha màu.

### Vì sao màu bị sai

Mặc định **Compression** là `Normal Quality`, nén sprite sang DXT5 theo từng khối 4×4 pixel và chỉ giữ vài màu đại diện mỗi khối. Với pixel art, từng pixel được chọn màu tay nên nén là loang ngay:

![Cùng frame phóng to: bên trái Compressed DXT5 bị loang màu ở miệng, mặt và cà vạt, bên phải None đúng màu gốc](/images/posts/unity-platformer/00/compression-dxt5-vs-none.webp)

Đo trực tiếp trên `Idle.png`: frame gốc có 11 màu, nén DXT5 sinh ra tới 154 màu và làm đổi màu 5.201 trên 5.343 pixel hiển thị (~97%). Đặt Compression về `None` để giữ nguyên 100% bảng màu gốc; ảnh pixel art dung lượng rất nhỏ nên bỏ nén gần như không tốn thêm bộ nhớ.

### Setting chuẩn

Chọn `Idle.png`, chỉnh các dòng sau rồi bấm **Apply**:

| Dòng | Giá trị | Lý do |
|---|---|---|
| Texture Type | Sprite (2D and UI) | Đánh dấu sprite, tự tắt Non-Power of 2 |
| Pixels Per Unit | 16 | 1 tile = 1 unit |
| Filter Mode | Point (no filter) | Giữ cạnh sắc, không nội suy màu |
| Compression | None | Giữ nguyên toàn bộ màu gốc |
| Generate Mipmap (trong Advanced) | tắt | Bản thu nhỏ cho vật ở xa, game 2D không dùng |

Sau khi Apply, dòng preview phải hiện `352x32 (NPOT) RGBA8`. `NPOT` chỉ báo cạnh không phải luỹ thừa 2, còn `RGBA8` xác nhận mỗi pixel giữ đủ 8 bit cho mỗi kênh màu:

![Inspector sau khi sửa: Sprite, PPU 16, Point, Compression None, dòng cuối ghi 352x32 RGBA8](/images/posts/unity-platformer/00/import-fixed.webp)

Giờ kéo nốt phần còn lại của bộ art vào. Vì import setting gắn với từng file chứ không gắn theo thư mục, hãy chọn toàn bộ file mới, chỉnh một lượt trong Inspector rồi bấm **Apply**.

## Pixels Per Unit: vì sao chọn 16

`Pixels Per Unit` quy định bao nhiêu pixel tương ứng 1 unit trong thế giới game. Với mặc định PPU 100, tile 16×16 bị thu còn `0.16 unit`: phòng 64 tile thành `10.24 unit`, bệ cao 5 tile thành `0.8 unit`. Tới bài 3 tính trọng lực và độ cao nhảy bạn sẽ phải làm việc với toàn số lẻ khó đối chiếu.

Đặt PPU bằng đúng cạnh tile (16): 1 tile = 1 unit, phòng 64 tile = 64 unit, bệ cao 5 tile = 5 unit, nhân vật trong ô 32×32 cao đúng 2 unit. Mọi toạ độ đều là số nguyên, nhìn vào biết ngay tương ứng mấy ô gạch. (Series shmup để PPU 100 vì không chạy trên lưới; platformer bám theo lưới tile nên lưới quyết định đơn vị.)

## Cắt sheet và đặt pivot ở chân

`Idle.png` lúc này vẫn là một sprite đơn rộng 352 pixel (22 unit). Cần cắt nó thành 11 frame và đặt pivot ngay trong lúc cắt.

### Vì sao đặt pivot ở đáy

Pivot là điểm `transform.position` trỏ tới (mặc định ở tâm sprite). Trong platformer, đặt nhân vật lên sàn, dò chạm đất hay căn collider đều xoay quanh cao độ chân. Đây là hai nhân vật cùng đặt tại `y = 0` trên mặt hàng gạch:

![Hai nhân vật cùng y bằng 0: bên trái pivot Center lún nửa người xuống gạch, bên phải pivot Bottom đứng đúng trên mặt gạch](/images/posts/unity-platformer/00/pivot-center-vs-bottom.webp)

Pivot ở tâm buộc bạn phải cộng bù `y = 1` (và đổi số bù theo từng cỡ ô vẽ). Pivot ở đáy thì `transform.position.y` là đúng cao độ chân: sàn ở đâu gõ đúng toạ độ đó.

Trước khi chốt pivot đáy, kiểm tra bộ art có vẽ chân sát mép dưới ô hay không:

![Frame đầu của Idle, Run, Jump, Fall phóng to trong khung 32x32: chân nhân vật chạm đúng mép dưới khung, phần trống dồn lên trên](/images/posts/unity-platformer/00/pivot-art-touches-bottom.webp)

Cả 11 frame của `Idle` đều có chân chạm sát đáy ô, khoảng trống dồn lên trên; `Run` chỉ nhún lên tối đa 4 pixel ở vài frame giữa bước chạy, còn frame tiếp đất vẫn sát đáy. Nếu bộ art của bạn có khoảng trống dưới chân, hãy dùng pivot `Custom` với `Y = khoảng trống / chiều cao ô` để nhân vật không bị lơ lửng.

### Cắt trong Sprite Editor

Đổi **Sprite Mode** của `Idle.png` sang `Multiple`, bấm Apply rồi mở **Sprite Editor**. Chọn **Slice** với Type `Grid By Cell Size`, Pixel Size `32 × 32`, Pivot `Bottom Center`, bấm Slice rồi Apply để sinh 11 sprite con `Idle_0` đến `Idle_10`:

![Sprite Editor sau khi cắt: 11 ô 32x32, ô Idle_0 được chọn với vòng tròn pivot ở mép dưới, Pivot ghi Bottom Center](/images/posts/unity-platformer/00/sprite-editor-slice.webp)

Các sheet nhiều frame khác (`Run`, `Double_Jump`, `Wall_Jump`, `Hit`) để tới bài 6 cắt cùng cách này. Riêng `Jump.png` và `Fall.png` chỉ có một frame 32×32 nên giữ `Single` và đặt Pivot `Bottom` ngay trong Inspector. (Gem và thùng gỗ được vẽ lơ lửng giữa ô sẽ xét riêng ở bài 9.)

## Camera hai tầng

Tạo scene mới lưu tại `_Platformer/Scenes/PLT_00_Setup.unity`. Tạo GameObject rỗng `CameraRoot` ở `(16, 9, 0)`, kéo `Main Camera` vào làm con với local Position `(0, 0, -10)`.

![Hierarchy: CameraRoot chứa Main Camera, bên dưới là Idle_0](/images/posts/unity-platformer/00/hierarchy-camera.webp)

Dựng sẵn hai tầng từ đầu để tách quyền ghi: bài 5 `CameraFollow` ghi vào vị trí `CameraRoot`, còn bài 13 rung màn hình ghi vào localPosition của `Main Camera`. Hai script ghi vào hai Transform khác nhau nên không bao giờ ghi đè nhau.

Toạ độ `(16, 9)` là tâm khung 32 × 18 unit, giúp góc dưới trái màn hình nằm đúng gốc `(0, 0)` để tính toạ độ tile cho gọn. Trên component Camera của `Main Camera`, mở **Environment**, đặt Background Type là `Solid Color` màu `#1A1C2C`.

## Pixel Perfect Camera

Camera orthographic thông thường không ép mức phóng là số nguyên. Phóng 3.75× sẽ làm pixel art cái nở thành khối 3 pixel màn hình, cái thành khối 4 pixel, khiến hình méo khi di chuyển. Component `Pixel Perfect Camera` khoá tỷ lệ phóng nguyên và snap sprite lên lưới pixel.

### Tránh thêm nhầm component cũ

Khi tìm `pixel perfect` trong Add Component sẽ thấy hai component trùng tên: một của Universal RP và một của package 2D Pixel Perfect cũ.

![Hai component Pixel Perfect Camera: cái trên của URP có các dòng Assets Pixels Per Unit, Reference Resolution, Crop Frame, Grid Snapping; cái dưới có chữ Script và cảnh báo vàng kèm nút Upgrade](/images/posts/unity-platformer/00/two-pixel-perfect-cameras.webp)

Chọn cái của **Universal RP** (không có chữ `(Script)`, có sẵn các ô `Assets Pixels Per Unit`, `Reference Resolution`, `Crop Frame`, `Grid Snapping`). Cái cũ có chữ `(Script)` kèm cảnh báo vàng và nút Upgrade thì gỡ bỏ.

Trên template 3D, component URP vẫn hiện cảnh báo cần 2D Renderer vì camera đang dùng Universal Renderer. Đã đo kiểm trong Play mode: phần tính mức phóng, `Crop Frame` và `Grid Snapping` vẫn chạy đúng; chỉ `Upscale Render Texture` không hoạt động (series này không dùng). Template Universal 2D sẽ không hiện cảnh báo này.

### Cấu hình bốn dòng

| Dòng | Giá trị | Lý do |
|---|---|---|
| Assets Pixels Per Unit | 16 | Phải khớp PPU lúc import |
| Reference Resolution | X `512`, Y `288` | 32 × 18 tile × 16 px |
| Crop Frame | Windowbox | Khoá khung nhìn ở mọi cỡ cửa sổ |
| Grid Snapping | Pixel Snapping | Khử rung sub-pixel khi camera trượt |

![Inspector của Pixel Perfect Camera sau khi đặt: PPU 16, Reference Resolution 512 x 288, Crop Frame Windowbox, Grid Snapping Pixel Snapping, Current Pixel Ratio 3:1](/images/posts/unity-platformer/00/ppc-settings.webp)

`512 × 288` là độ phân giải thật của game; mọi thứ hiển thị chỉ là bản phóng nguyên của khung này. Dòng **Current Pixel Ratio** báo mức phóng hiện tại (`3:1` khi Game view ở `1536 × 864`).

Bật `Pixel Snapping` ép sprite vẽ tròn trên lưới pixel màn hình. Thử dịch nhân vật lệch 1/3 pixel: bật snapping thì mép bám đúng lưới 3px, tắt đi thì lệch 1px và gây rung lăn tăn khi camera trượt theo nhân vật.

### Camera Size bị khoá tự động

Quay lên component Camera, mục **Projection** giờ bị khoá xám:

![Camera Projection bị khoá xám với thông báo Projection settings have been overriden by the Pixel Perfect Camera, Size hiện 9](/images/posts/unity-platformer/00/camera-projection-locked.webp)

Pixel Perfect Camera tự tính `Size = 288 / 16 / 2 = 9` (nửa chiều cao khung nhìn 18 unit; ở tỉ lệ 16:9 chiều ngang là 32 unit, tức đúng `32 × 18 tile`). Lưu ý: ở Edit mode ô Size đôi khi giữ số cũ (như `11.25`) cho tới khi bấm Play; muốn đo chính xác luôn kiểm tra trong Play mode.

### Crop Frame

Để `Crop Frame = None`, cửa sổ lớn hơn sẽ mở rộng tầm nhìn thế giới và phá bố cục 32 × 18. Thử trên cửa sổ `1920 × 1080` với hai nhân vật ở góc `(1, 0)`, `(31, 16)` và ba nhân vật đặt ngoài khung:

![Crop Frame None ở 1920x1080: thấy cả năm nhân vật, khung nhìn 40 x 22.5 unit](/images/posts/unity-platformer/00/crop-none-1080p.webp)

`None` mở ra tới `40 × 22.5` unit (rộng hơn thiết kế 25%), để lộ cả 3 nhân vật ngoài khung. Chuyển sang `Windowbox`:

![Crop Frame Windowbox ở 1920x1080: viền đen bốn phía, chỉ còn hai nhân vật ở hai góc khung 32 x 18](/images/posts/unity-platformer/00/crop-windowbox-1080p.webp)

Khung nhìn khoá chặt `32 × 18`, phần thừa thành viền đen bốn phía (an toàn cho mọi tỉ lệ cửa sổ, hơn hẳn `Pillarbox` hay `Letterbox` chỉ cắt một chiều). Bẫy dễ bỏ qua: trong Editor ở `1536 × 864` để `None` vẫn thấy đúng `32 × 18`, nhưng build lên WebGL với canvas `1600 × 900` sẽ lập tức bung thành `40 × 22.5`.

## Cỡ Game view chia hết cho 288

Pixel Perfect Camera chỉ phóng theo số nguyên (1×, 2×, 3×). Ở `1920 × 1080`, `1080 / 288 = 3.75` nên nó lùi về 3× và sinh viền đen quanh khung.

Để làm việc vừa khít trong Editor, mở dropdown độ phân giải của Game view, bấm **+**, tạo Fixed Resolution tên `Platformer 512x288 x3` kích thước `1536 × 864` (đúng `512 × 288` nhân 3) rồi chọn nó:

![Thanh trên của Game view đang chọn Platformer 512x288 x3](/images/posts/unity-platformer/00/gameview-size.webp)

Danh sách độ phân giải được lưu riêng cho từng nền tảng build: khi chuyển sang WebGL ở bài 15 bạn sẽ cần thêm lại mục này một lần nữa.

## Kiểm tra

Kéo `Idle_0` vào scene ở `(1, 0, 0)`, nhân bản đặt tại `(31, 16, 0)` rồi bấm Play:

![Game view lúc Play: một nhân vật ở góc dưới trái với chân chạm mép dưới, một nhân vật ở góc trên phải với đầu sát mép trên](/images/posts/unity-platformer/00/verify-corners.webp)

Kiểm tra ba điểm (ảnh trên có đặt thêm một nhân vật ở giữa để đối chiếu): nhân vật ở `(1, 0)` có chân chạm đúng mép dưới màn hình (pivot đáy và gốc `y = 0` khớp); nhân vật ở `(31, 16)` có đỉnh ô `2 unit` chạm đúng mép trên `y = 18` (khe hở nhỏ là khoảng trống sẵn trong ô vẽ 32×32); và khi chọn `Main Camera` lúc Play, Size là `9` còn Current Pixel Ratio là `3:1`. Zoom vào mép sprite: mỗi pixel gốc phải là khối vuông 3×3 sắc cạnh, không nhoè (Point) và không loang màu (Compression None).

Thoát Play rồi xoá hai sprite thử.

## Thông số giữ xuyên suốt series

| Thông số | Giá trị | Hệ quả |
|---|---|---|
| Pixels Per Unit | 16 | 1 tile = 1 unit, toạ độ nguyên |
| Pivot nhân vật | Bottom Center | `transform.position.y` là cao độ chân |
| Reference Resolution | 512 × 288 | Camera Size 9, khung nhìn 32 × 18 tile |
| Crop Frame | Windowbox | Khoá khung nhìn mọi cỡ cửa sổ |
| Game view | 1536 × 864 | Phóng tròn 3× |

Bài 1 dùng lưới này dựng căn phòng 64 × 36 tile bằng RuleTile và Composite Collider 2D.
