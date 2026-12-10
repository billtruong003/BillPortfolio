---
title: "Dissolve shader cho Unity URP, phần 2: tan theo hướng, từ tâm ra và từ ngoài vào"
date: "2026-09-27"
lang: vi
translationKey: shader-dissolve-shapes-urp
series: "shader"
order: 4
excerpt: "Chào anh em, quay lại với phần 2 của series dissolve nhé. Bài này mình cho dissolve có hình dạng rõ ràng: tan từ chân lên như dịch chuyển, cháy loang từ chỗ trúng đòn, co dần từ ngoài vào tâm, kèm script tự đo khoảng khỏi gõ tay."
coverImage: "/images/lab/shaders/dissolve-shapes-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Dissolve"]
published: true
featured: false
---

![Ba con Burrow cùng tan: trái tan từ chân lên màu xanh, giữa cháy loang từ ngực, phải co dần từ ngoài vào màu tím](/images/lab/shaders/dissolve-shapes.webp)

Chào anh em, quay lại với chuỗi bài dissolve nhé! Ở [phần 1](/lab/shader-dissolve-urp), mình đã làm xong phần nền móng: mỗi điểm trên bề mặt có một thời điểm biến mất `t` lấy từ noise, nên con Burrow tan lốm đốm đều khắp người. Nhìn thì cũng bắt mắt đó, nhưng để đưa vào game thật thì nó chưa kể được câu chuyện gì hết. Trong game, cách một vật tan biến thường phải gợi cho người chơi biết lý do ngay lập tức:

- Nhân vật **dịch chuyển** thì tan từ chân lên đầu, kiểu như có một luồng sáng quét qua.
- Quái **trúng phép** thì cháy loang ra từ đúng chỗ đạn găm vào.
- Vật bị **hút năng lượng** thì co dần từ ngoài rìa vào tâm.

Cái hay của bộ khung phần 1 là cả ba hiệu ứng trên chỉ khác nhau đúng một chỗ: `t` lấy từ đâu. Toàn bộ phần cắt, viền cháy, mặt trong với bóng đổ giữ nguyên xi, không cần sửa lấy một dòng.

**Tải mã nguồn:** vẫn chung gói [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip) của phần 1 nha anh em, mọi thứ trong bài này mình đã để sẵn trong đó rồi.

Ok, không dài dòng nữa, mình vô thẳng bước 1 luôn nè!

## Bước 1: cộng độ cao với noise

Phản xạ đầu tiên của hầu hết anh em khi muốn làm kiểu tan từ chân lên chắc chắn là: lấy độ cao của điểm, cộng thêm tí noise cho mép cắt nham nhở rồi trừ `_DissolveAmount` thôi.

```hlsl
float height = TransformObjectToWorld(input.restPositionOS).y;
half t = height + DissolveNoise(DissolveSpace(input.restPositionOS), input.restNormalOS) - _DissolveAmount;
clip(t);
```

Kéo thanh trượt Amount lên kịch kim 1 thử xem:

![Bước 1: Amount đã kéo hết lên 1 mà Burrow mới mất phần chân, cả nửa trên vẫn còn](/images/lab/dissolve/dissolve-p2-01-naive.webp)

Tới đây nhìn hơi sai sai rồi đúng không! Burrow cao khoảng 1.2 mét, cộng thêm noise sau remap chạy từ 0 tới 1 thì `t` trải tận từ 0 tới 2.2, trong khi thanh trượt mới chỉ chạy tới 1. Kết quả là nửa người trên của Burrow đứng trơ ra đó, kéo cỡ nào cũng chẳng chịu tan.

Có bạn chữa cháy bằng cách nới thanh trượt lên 2.2. Cách đó tạm ổn được đúng một lúc, cho tới hôm gắn shader lên cái cây cao 5 mét là lại phải đi dò số mới. Gốc rễ vấn đề nằm ở đây: `t` bắt buộc phải luôn nằm gọn trong khoảng 0 tới 1, mặc kệ vật cao bao nhiêu hay noise mạnh yếu cỡ nào, thì Amount từ 0 tới 1 mới luôn có nghĩa "từ nguyên vẹn tới biến mất hoàn toàn" nha anh em.

## Bước 2: gradient từ 0 tới 1

Muốn độ cao chạy từ 0 tới 1 thì phải biết vật trải từ đâu tới đâu theo hướng đó. Gọi hai đầu là `min` và `max`, nằm trong `_DissolveRange.x` và `_DissolveRange.y`:

```hlsl
float along = dot(TransformObjectToWorld(positionOS), normalize(_DissolveDirection.xyz));
half shape = saturate((along - _DissolveRange.x) / max(_DissolveRange.y - _DissolveRange.x, 1e-4));
```

`dot` với hướng cho ra vị trí của điểm dọc theo hướng đó. Hướng (0, 1, 0) thì `along` chính là độ cao. Hướng (1, 0, 0) thì vật tan từ trái sang phải, như bị gạt đi. Trừ `min` rồi chia cho độ dài khoảng thì điểm thấp nhất ra 0, điểm cao nhất ra 1.

Nhớ nha, chỗ này mình tính gradient trong **world space**, khác với noise ở phần 1 dùng object space. Noise thì phải bám dính vào thân vật để hoa văn không bị trượt lúc nhân vật chạy nhảy. Còn hướng dịch chuyển thì nên cố định theo thế giới: luồng sáng quét từ đất lên trời thì dù nhân vật đang đứng, nằm hay nhào lộn nó vẫn phải quét từ dưới lên.

Giờ mình chạy thử gradient trơn không có noise trước xem chuẩn chưa nhé:

![Bước 2: mép cắt phẳng như dao, kèm một dải sáng dày quanh ngực](/images/lab/dissolve/dissolve-p2-02-gradient.webp)

Gradient đúng, Burrow mất đúng nửa dưới ở Amount 0.5. Viền sáng lúc này dày thành một cái đai: `_EdgeWidth` tính theo đơn vị của `t`, mà `t` giờ là độ cao chia cho chiều cao vật, nên độ rộng 0.1 thành 10% chiều cao. Với noise thì `t` đổi nhanh trên bề mặt và viền mỏng; với gradient trơn thì `t` đổi chậm và viền dày. Sang bước sau, trộn noise vào thì viền mỏng lại.

## Bước 3: trộn noise vào gradient

Bài [breakdown dissolve của Cyanilux](https://www.cyanilux.com/tutorials/dissolve-shader-breakdown/) cộng gradient với noise rồi remap tổng về 0 tới 1. Cách đó đúng, nhưng mỗi lần đổi độ mạnh của noise lại phải tính lại khoảng remap. Mình dùng `lerp`:

```hlsl
return lerp(shape, noise, _NoiseStrength);
```

`lerp` giữa hai số cùng nằm trong khoảng 0 tới 1 thì kết quả cũng nằm trong khoảng đó, với mọi giá trị `_NoiseStrength`. Không cần remap lại, không có vùng chết trên thanh trượt. `_NoiseStrength` bằng 0 là gradient trơn, bằng 1 là noise thuần như phần 1, và mọi thứ ở giữa là pha trộn.

![Noise Strength 0.12, 0.3 và 0.7 ở cùng Amount 0.5: mép cắt từ gần phẳng, sang lởm chởm, sang lốm đốm khắp người](/images/lab/dissolve/dissolve-p2-strength-compare.webp)

Mình để 0.3 cho kiểu dịch chuyển: vẫn đọc rõ là tan từ dưới lên, mép cắt đủ lởm chởm để không giống máy quét. Noise ở đây mạnh thì thành một đường biên rộng hơn, chứ không làm hướng biến mất.

Hàm `DissolveTime` của phần 1 giờ có đủ các nhánh:

**Shaders/Dissolve/BillDissolveCore.hlsl**

```hlsl
half DissolveTime(float3 positionOS, half3 normalOS)
{
    float3 p = DissolveSpace(positionOS);
    half noise = DissolveNoise(p, normalOS);

#if defined(_SHAPE_DIRECTION)
    float along = dot(TransformObjectToWorld(positionOS), normalize(_DissolveDirection.xyz));
    half shape = saturate((along - _DissolveRange.x) / max(_DissolveRange.y - _DissolveRange.x, 1e-4));
#elif defined(_SHAPE_SPHERE)
    float3 positionWS = TransformObjectToWorld(positionOS);
    half shape = saturate(distance(positionWS, _SphereCenter.xyz) / max(_SphereRadius, 1e-4));
    shape = _SphereInvert > 0.5h ? 1.0h - shape : shape;
#else
    half shape = noise;
#endif

    return lerp(shape, noise, _NoiseStrength);
}
```

Hình dạng được chọn bằng keyword. Trong khối `Properties`:

```hlsl
[KeywordEnum(Noise, Direction, Sphere)] _Shape ("Shape", Float) = 0
```

và trong mọi pass:

```hlsl
#pragma shader_feature_local _SHAPE_NOISE _SHAPE_DIRECTION _SHAPE_SPHERE
```

`KeywordEnum` tạo một ô chọn trong Inspector và tự bật đúng keyword `_SHAPE_` tương ứng.

![Inspector của material Dissolve_Burrow_Direction: ô Shape đang chọn Direction, Noise Strength 0.3, viền màu xanh](/images/lab/dissolve/dissolve-p2-inspector-material.webp)

Dùng keyword thay vì `if` theo một số thực, vì mỗi material chỉ dùng một hình dạng, và Unity sẽ biên dịch riêng một bản shader không chứa code của hai nhánh kia. `shader_feature` (khác `multi_compile`) chỉ build những bản có material thật sự dùng, nên không phình build.

Một chỗ cực kỳ dễ quên nè anh em: phải khai báo dòng keyword này ở **mọi** pass, kể cả `ShadowCaster` và `DepthOnly` nha. Lỡ quên một pass nào đó là pass đó cứ hồn nhiên chạy nhánh noise mặc định, thế là thân nhân vật tan từ chân lên còn cái bóng trên sàn lại thủng lỗ chỗ lốm đốm nhìn hài lắm.

Anh em kéo chuột xoay thử quả cầu 3D và gạt thanh `_Progress` trên bản GLSL bên dưới (logic quét Planar từ dưới lên kèm noise y hệt đoạn HLSL trên):

<div class="glsl-embed" data-demo="lab-dissolve-shapes" data-step="0"></div>

## Bước 4: đừng gõ khoảng bằng tay

`_DissolveRange` gồm hai con số `min` và `max`. Gõ tay vào material thì chạy được đó, nhưng chỉ đúng cho một vật duy nhất, đứng yên một chỗ duy nhất. Anh em thử đặt Burrow lên cái thùng cao 0.8 mét là thấy có vấn đề ngay:

![Trái: khoảng gõ tay từ 0 tới 1.2, Burrow đứng trên thùng thì ở Amount 0.5 gần như chưa tan. Phải: script đo khoảng theo vị trí thật, tan đúng một nửa](/images/lab/dissolve/dissolve-p2-crate-compare.webp)

Khoảng 0 tới 1.2 là của Burrow khi đứng dưới đất. Lên thùng thì Burrow trải từ 0.8 tới 2.0, gradient bị dồn về phía 1, và nửa đầu thanh trượt không làm gì. Gradient tính theo world space nên phải cập nhật theo vị trí thật của vật, mỗi frame.

Để giải quyết gọn vụ này, mình viết script `DissolveShape`. Hồi mới viết, cách đầu tiên mình thử là lấy `Renderer.bounds`, tức cái hộp bao quanh nhân vật. Nghe hợp lý lắm, với kiểu tan theo hướng thì chạy đúng thật, nhưng qua tới hình cầu ở bước sau là toang ngay: bán kính lại đo ra tận góc xa nhất của cái hộp. Burrow dang hai tay nên cái hộp toàn không khí là chính, làm bán kính bị phồng lên gần gấp đôi, kéo nửa thanh trượt chẳng thấy cắt trúng pixel nào. Thế là mình đổi sang lấy mẫu vài trăm điểm trực tiếp từ chính mesh luôn cho chuẩn:

**Scripts/DissolveShape.cs** (trích)

```csharp
public void Refit()
{
    var points = new List<Vector3>();
    var baked = new Mesh();
    foreach (var r in renderers)
    {
        Vector3[] vertices;
        Matrix4x4 toWorld;
        if (r is SkinnedMeshRenderer skinned)
        {
            skinned.BakeMesh(baked, true);
            vertices = baked.vertices;
            toWorld = Matrix4x4.TRS(r.transform.position, r.transform.rotation, Vector3.one);
        }
        else if (r.TryGetComponent<MeshFilter>(out var filter) && filter.sharedMesh != null)
        {
            vertices = filter.sharedMesh.vertices;
            toWorld = r.transform.localToWorldMatrix;
        }
        else continue;

        int stride = Mathf.Max(1, vertices.Length / Mathf.Max(1, samplePoints / renderers.Length));
        for (int i = 0; i < vertices.Length; i += stride)
            points.Add(transform.InverseTransformPoint(toWorld.MultiplyPoint3x4(vertices[i])));
    }
    // ... hủy mesh tạm ...
    localPoints = points.ToArray();
}
```

Nhân vật dùng `SkinnedMeshRenderer`, mesh gốc của nó ở tư thế T chứ không phải tư thế đang đứng. `BakeMesh` chụp lại mesh theo đúng tư thế hiện tại. Tham số `true` áp luôn tỷ lệ của vật, nên khi đổi sang world chỉ cần vị trí và hướng xoay.

Các điểm được lưu theo local space của chính object gắn script, chỉ tính một lần. Mỗi frame, `LateUpdate` đổi chúng sang world rồi tìm khoảng:

```csharp
for (int i = 0; i < localPoints.Length; i++)
{
    world[i] = transform.TransformPoint(localPoints[i]);
    float along = Vector3.Dot(world[i], dir);
    min = Mathf.Min(min, along);
    max = Mathf.Max(max, along);
    sum += world[i];
}
```

Vài trăm phép nhân ma trận mỗi frame là không đáng kể, và vật đi đâu, xoay thế nào, khoảng cũng theo tới đó. Giá trị được đẩy vào shader bằng `MaterialPropertyBlock`, như cách điều khiển Amount ở phần 1.

Script có `[ExecuteAlways]` để chạy cả trong Edit Mode, kéo thanh trượt trong Inspector là thấy ngay. Nếu tư thế thay đổi nhiều (một đòn tấn công vươn tay dài chẳng hạn), gọi `Refit()` trước khi bắt đầu tan. Với các tư thế đứng yên thì chụp một lần là đủ.

![Bước 4: tan từ chân lên, mép lởm chởm, viền xanh kiểu dịch chuyển](/images/lab/dissolve/dissolve-p2-03-direction.webp)

## Bước 5: cháy loang từ chỗ trúng đòn

Hình dạng thứ hai là hình cầu: `t` là khoảng cách từ điểm tới một tâm, chia cho bán kính.

```hlsl
float3 positionWS = TransformObjectToWorld(positionOS);
half shape = saturate(distance(positionWS, _SphereCenter.xyz) / max(_SphereRadius, 1e-4));
```

Điểm sát tâm có `t` gần 0 nên đi trước, điểm xa nhất có `t` bằng 1 nên đi sau cùng. Ý tưởng mặt nạ hình cầu mình tham khảo từ bài [Spherical mask dissolve của Harry Alisavakis](https://halisavakis.com/my-take-on-shaders-spherical-mask-dissolve/). Bài đó dùng biến global cho cả cảnh, ở đây mỗi vật một tâm riêng; phần 4 sẽ quay lại với biến global.

Bán kính do script tính: khoảng cách từ tâm tới điểm xa nhất trong các điểm mẫu, để Amount 1 luôn phủ hết vật.

```csharp
Vector3 center = sphereCenter != null ? sphereCenter.position : sum / world.Length;
float radius = 0f;
foreach (var p in world) radius = Mathf.Max(radius, Vector3.Distance(center, p));
```

Tâm lấy từ một Transform. Khi đạn trúng quái, tạo một object con tại điểm trúng rồi gán vào `sphereCenter`:

```csharp
void OnHit(RaycastHit hit, DissolveShape shape)
{
    var point = new GameObject("HitPoint").transform;
    point.SetParent(shape.transform, true);
    point.position = hit.point;
    shape.sphereCenter = point;
    shape.Refit();
}
```

Làm con của quái thì lúc quái đang giãy hay ngã xuống, lỗ cháy vẫn bám đúng vị trí trúng đạn trên người nó. Chứ anh em mà lưu cứng tọa độ `hit.point` lúc bắn trúng là quái ngã một nơi còn lỗ cháy lơ lửng giữa không trung một nẻo đó.

Trong cảnh mẫu, `HitPoint` là một object con đặt trước ngực Burrow, kéo thả vào ô Sphere Center:

![Inspector của BurrowSphereOut: Property Ping Pong đẩy _DissolveAmount từ 0 tới 1 trong 4 giây, Dissolve Shape có Sphere Center là HitPoint, Sample Points 512](/images/lab/dissolve/dissolve-p2-inspector-shape.webp)

![Bước 5: một lỗ cháy mở ra từ giữa ngực, các chỗ khác còn nguyên](/images/lab/dissolve/dissolve-p2-04-sphere-out.webp)

Thử xoay quả cầu 3D và kéo `_Progress` ngay trên bản GLSL bên dưới để xem mặt nạ hình cầu loang tan biến từ một điểm tâm năng lượng:

<div class="glsl-embed" data-demo="lab-dissolve-shapes" data-step="1"></div>

## Bước 6: co dần từ ngoài vào

Đảo ngược gradient thì thứ tự đảo theo: điểm xa tâm nhất đi trước, tâm đi sau cùng.

```hlsl
shape = _SphereInvert > 0.5h ? 1.0h - shape : shape;
```

`_SphereInvert` là một số thực chứ không phải keyword, vì nó chỉ lật một phép trừ, rẻ hơn tạo thêm một bộ biến thể shader. Để tâm trống thì script dùng trọng tâm của các điểm mẫu. Kiểu này hợp với vật bị hút năng lượng, hoặc linh hồn thu dần vào một điểm trước khi biến mất.

![Bước 6: hai tay và rìa người tan trước, viền tím, phần thân giữa còn nguyên](/images/lab/dissolve/dissolve-p2-05-sphere-in.webp)

Viền tím, viền xanh, viền cam ở trên thực ra chỉ là đổi `_EdgeColor` với `_InsideColor` trên ba material khác nhau thôi. Anh em sẽ thấy màu viền kể chuyện mạnh không kém gì hình dạng: xanh lạnh nhìn phát ra chất công nghệ, cam rực là lửa cháy, còn tím là phép thuật liền.

Ngoài mặt phẳng và hình cầu, anh em có thể kéo thử thêm kiểu cắt theo hình hộp Box SDF ngay trên bản GLSL 3D bên dưới (nền tảng cho phần mặt nạ nhiều hình dạng ở bài chốt):

<div class="glsl-embed" data-demo="lab-dissolve-shapes" data-step="2"></div>

## Tiếp theo

Xong gọn phần 2 rồi nha anh em! Tải gói ZIP bên dưới về nghịch thử đổi qua lại giữa Direction, Sphere rồi pha thêm màu viền xem ra được bao nhiêu kiểu hiệu ứng nhé. Tới giờ mình mới chỉ dừng ở cắt pixel nên mesh vẫn đứng yên một chỗ. Sang [phần 3](/lab/shader-dissolve-vertex-urp), mình sẽ cho vertex chuyển động theo mép dissolve luôn: vỏ phồng lên đúng chỗ đang cháy, và cả thân nhân vật bị kéo dãn rồi hút gọn vào một điểm như cổng không gian. Hẹn anh em ở bài kế tiếp nha!

## File trong bài

Mọi file nằm trong [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip). Các file liên quan tới phần này:

- **Shader** (`Shaders/Dissolve`): [BillDissolveCore.hlsl](/downloads/shaders/files/dissolve/BillDissolveCore.hlsl) (6 KB), [BillDissolve.shader](/downloads/shaders/files/dissolve/BillDissolve.shader) (6 KB)
- **Shader từng bước** (`Shaders/Tutorial/Dissolve`): [DissolveTutorialPass.hlsl](/downloads/shaders/files/dissolve/DissolveTutorialPass.hlsl) (3 KB), [Dissolve_07_HeightNaive.shader](/downloads/shaders/files/dissolve/Dissolve_07_HeightNaive.shader) (5 KB)
- **Script** (`Scripts`): [DissolveShape.cs](/downloads/shaders/files/dissolve/DissolveShape.cs) (5 KB)

Noise vẫn là Perlin_02, xem cách import ở [phần 1](/lab/shader-dissolve-urp#file-và-texture-trong-bài).

## Tham khảo

- [Cyanilux: Dissolve Shader Breakdown](https://www.cyanilux.com/tutorials/dissolve-shader-breakdown/), dissolve theo độ cao và chuyện phải đưa tổng gradient với noise về đúng khoảng.
- [Harry Alisavakis: Spherical mask dissolve](https://halisavakis.com/my-take-on-shaders-spherical-mask-dissolve/), mặt nạ hình cầu và viền phát sáng theo mask.
- [Unity: SkinnedMeshRenderer.BakeMesh](https://docs.unity3d.com/ScriptReference/SkinnedMeshRenderer.BakeMesh.html).

Burrow là asset từ Asset Store (Monsters Ultimate Pack), chỉ dùng để minh họa và không có trong gói tải về.
