---
title: "Dissolve shader cho Unity URP, phần 4: transition nhiều hình dạng, nhìn xuyên tường và X-ray"
date: "2026-09-28"
lang: vi
translationKey: shader-dissolve-transition-urp
series: "shader"
order: 6
excerpt: "Chào anh em, tới phần chốt của chuỗi dissolve rồi nè. Bài này mình làm một mặt nạ dùng chung cho cả cảnh, ghép từ hình cầu, hộp và viên nhộng bằng signed distance để làm transition cho level, khoét tường khi nhân vật bị che và vẽ bóng X-ray."
coverImage: "/images/lab/shaders/dissolve-transition-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Dissolve", "SDF"]
published: true
featured: false
---

![Một level prototype hiện ra rồi biến mất bên trong ba hình dạng lần lượt mở ra: một hình cầu, một hình hộp và một viên nhộng chạy chéo qua sàn](/images/lab/shaders/dissolve-transition.webp)

Chào anh em, cuối cùng cũng tới phần 4, bài chốt hạ của chuỗi dissolve rồi nè! Trước khi vào code, mình kể nhanh nguồn cảm hứng của bài này: Minions Art có một mẹo world position shader cực kỳ gọn. Script gửi vị trí một vật vào shader bằng `Shader.SetGlobalVector`, xong shader đo khoảng cách từ mỗi pixel tới điểm đó: trong bán kính thì xài texture này, ngoài bán kính xài texture khác. Nhờ vậy cỏ tự mọc quanh chân nhân vật, tuyết tự tan quanh ngọn lửa, cả cảnh đồng loạt phản ứng với đúng một tọa độ.

Ba phần trước mình mới làm dissolve cho **từng vật riêng lẻ**: mỗi con Burrow có một thanh Amount, một tâm cầu riêng. Bài này mình sẽ đi theo hướng world position ở trên để làm một mặt nạ dùng chung cho **cả cảnh**, đồng thời nâng cấp thêm hai món ăn chơi nữa:

- Mặt nạ ghép được từ **nhiều hình dạng** cùng lúc: cầu, hộp, viên nhộng, thích đặt mấy cái cũng được.
- Xài chung đúng mặt nạ đó cho ba tình huống thực chiến trong game: **transition** mở màn chơi, **khoét tường** khi nhân vật đi khuất sau vật cản, và **X-ray** vẽ bóng nhân vật xuyên tường.

**Tải mã nguồn:** [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip), vẫn chung gói với ba phần trước nha anh em.

Ok, vào việc luôn thôi!

## Bước 1: từ biến của material sang biến global

Tâm cầu ở phần 2 nằm trong material (hoặc property block) của từng con Burrow. Với transition cả level thì cách đó không dùng được: một level có hàng trăm mảnh tường, sàn, thùng, mỗi cái một material. Không ai muốn mỗi frame đi gán lại tâm cầu cho từng cái.

Biến global thì chỉ có một giá trị cho cả cảnh. Mọi shader khai báo biến cùng tên đều đọc được giá trị đó. Trong HLSL, biến global là biến khai báo **ngoài** khối `UnityPerMaterial`:

**Shaders/Dissolve/BillTransition.hlsl**

```hlsl
#define TRANSITION_MAX_SHAPES 16

float4 _TransitionShapeA[TRANSITION_MAX_SHAPES];
float4 _TransitionShapeB[TRANSITION_MAX_SHAPES];
int    _TransitionShapeCount;
```

Nằm ngoài CBUFFER nên chúng không ảnh hưởng tới SRP Batcher: batcher chỉ quan tâm khối per-material có giống nhau giữa các material hay không.

Mỗi hình dạng gói trong hai `float4`, vì mảng của shader chỉ chứa được kiểu số:

| | `.xyz` | `.w` |
| --- | --- | --- |
| A | tâm cầu, tâm hộp, hoặc đầu viên nhộng | loại: 0 cầu, 1 hộp, 2 viên nhộng |
| B | nửa kích thước hộp, hoặc đuôi viên nhộng | bán kính (với hộp là độ bo góc) |

Phía C#, mình gửi dữ liệu lên bằng `Shader.SetGlobalVectorArray`. Có một cái bẫy rất dễ dính ở đây nha anh em: Unity chốt cứng kích thước của mảng global ngay ở **lần gán đầu tiên** và không bao giờ tự nới thêm. Lần đầu lỡ gửi mảng 2 phần tử thì về sau có gửi 10 phần tử, shader cũng chỉ đọc đúng 2 cái đầu thôi. Nên kinh nghiệm là script cứ gửi sẵn đủ 16 phần tử ngay từ đầu, kèm thêm một biến đếm số hình thực tế đang bật:

**Scripts/TransitionMask.cs**

```csharp
readonly Vector4[] shapeA = new Vector4[MaxShapes];
readonly Vector4[] shapeB = new Vector4[MaxShapes];

void LateUpdate()
{
    int count = Mathf.Min(TransitionShape.Active.Count, MaxShapes);
    for (int i = 0; i < count; i++)
        TransitionShape.Active[i].Encode(out shapeA[i], out shapeB[i]);

    Shader.SetGlobalVectorArray(ShapeAId, shapeA);
    Shader.SetGlobalVectorArray(ShapeBId, shapeB);
    Shader.SetGlobalInteger(CountId, count);
}
```

Nhớ gọi `SetGlobalInteger` chứ đừng gọi `SetGlobalInt` nha: cái tên sau là hàng cũ từ xưa, bên dưới nó lại ghi ra số thực nên biến `int` trong shader đọc vào bị sai bét liền. Hồi trước mình từng dính đúng quả này ngồi nhìn màn hình đen thui một lúc mới nhớ ra đó.

Kết quả là một mặt nạ duy nhất chạy xuyên qua mọi object. Trong ảnh dưới, sàn, bức tường, bậc thang, bệ và thùng là năm object riêng với năm material riêng, nhưng cùng bị cắt theo một đường. Khung cam là gizmo của ba hình đang chọn.

![Scene view: ba hình (cầu, hộp, viên nhộng) vẽ bằng khung cam, cắt ngang qua sàn, tường, bậc thang và thùng cùng một lúc](/images/lab/dissolve/dissolve-p4-sceneview-shapes.webp)

## Bước 2: signed distance

Với một hình cầu, "pixel có nằm trong không" là so khoảng cách tới tâm với bán kính. Muốn ghép nhiều hình khác loại thì cần một cách hỏi chung cho mọi hình. Signed distance function (SDF) là cách đó: một hàm trả về khoảng cách từ điểm tới **bề mặt** của hình, âm nếu điểm nằm trong, dương nếu nằm ngoài, bằng 0 ngay trên bề mặt.

```hlsl
float SdSphere(float3 p, float3 center, float radius)
{
    return length(p - center) - radius;
}

float SdBox(float3 p, float3 center, float3 halfSize, float rounding)
{
    float3 q = abs(p - center) - halfSize;
    return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - rounding;
}

float SdCapsule(float3 p, float3 a, float3 b, float radius)
{
    float3 pa = p - a;
    float3 ba = b - a;
    float h = saturate(dot(pa, ba) / max(dot(ba, ba), 1e-6));
    return length(pa - ba * h) - radius;
}
```

- **Hình cầu** là khoảng cách tới tâm trừ bán kính.
- **Hình hộp** gập điểm về góc phần tám dương bằng `abs`, vì hộp đối xứng. Sau đó đo xem điểm vượt khỏi mặt hộp bao xa. Trừ thêm `rounding` thì góc hộp được bo tròn.
- **Viên nhộng** là mọi điểm cách một đoạn thẳng không quá `radius`. `h` là vị trí gần nhất trên đoạn `a` tới `b`, kẹp trong 0 tới 1 để không trượt ra ngoài hai đầu.

Đọc công thức chay không thì hơi khó tưởng tượng, nên mình viết thêm sẵn một shader debug (`Dissolve_10_SdfDebug`, nằm trong gói tải về luôn nhé). Nó tô màu mọi bề mặt theo khoảng cách SDF: đỏ là bên trong hình, xanh là bên ngoài, cứ mỗi vạch cách nhau 25 cm, còn vạch trắng sáng là đúng bề mặt có khoảng cách bằng 0.

![Bốn ảnh debug. Hình cầu: các vòng tròn đồng tâm. Hình hộp: vạch chạy song song các mặt, bo tròn ở góc. Viên nhộng: dải thẳng bo tròn hai đầu. Ảnh cuối: cả ba ghép lại, các vạch nối liền mạch ở chỗ hai hình gặp nhau](/images/lab/dissolve/dissolve-p4-sdf-debug.webp)

Ba công thức này là công thức chuẩn, mình lấy từ danh sách của [Inigo Quilez](https://iquilezles.org/articles/distfunctions/). Trang đó có thêm vài chục hình khác, đều gắn vào đây được theo cùng một cách.

Ghép nhiều hình SDF rất rẻ: phép hợp (điểm nằm trong **bất kỳ** hình nào) chỉ là lấy `min` của các khoảng cách:

```hlsl
float TransitionDistance(float3 positionWS)
{
    float d = 1e5;
    [loop]
    for (int i = 0; i < _TransitionShapeCount; i++)
    {
        float4 a = _TransitionShapeA[i];
        float4 b = _TransitionShapeB[i];
        float shape = a.w < 0.5 ? SdSphere(positionWS, a.xyz, b.w)
                    : a.w < 1.5 ? SdBox(positionWS, a.xyz, b.xyz, b.w)
                    :             SdCapsule(positionWS, a.xyz, b.xyz, b.w);
        d = min(d, shape);
    }
    return d;
}
```

`[loop]` dặn compiler giữ nguyên vòng lặp chứ không trải ra, vì số hình thay đổi theo từng frame. Trong vòng lặp không có lệnh đọc texture nào, nên không vướng lỗi đạo hàm như ở [bài toon](/lab/shader-toon-urp).

## Bước 3: cắt theo mặt nạ

Có khoảng cách rồi thì cắt giống hệt dissolve, chỉ khác đơn vị: khoảng cách tính bằng mét, nên `_EdgeWidth` và độ lởm chởm của mép cũng tính bằng mét.

```hlsl
half TransitionClip(float3 positionOS, half3 normalOS)
{
    float3 positionWS = TransformObjectToWorld(positionOS);
    half3 normalWS = TransformObjectToWorldNormal(normalOS);
    half noise = DissolveNoise(positionWS, normalWS) - 0.5h;

    float d = TransitionDistance(positionWS) + noise * _NoiseStrength;
    d = _SphereInvert > 0.5h ? -d : d;
    clip(d);
    return 1.0h - saturate(d / max(_EdgeWidth, 1e-4h));
}
```

Noise được trừ 0.5 để dao động quanh 0: có chỗ mép lấn vào, có chỗ lùi ra, còn mép trung bình vẫn nằm đúng trên bề mặt hình. `_NoiseStrength` giờ là số mét mép được phép lệch.

![Trái: Noise Strength 0, mép cắt là đường tròn, đường thẳng sạch sẽ như vẽ bằng compa. Phải: Noise Strength 0.35, mép lởm chởm và viền sáng chạy dọc theo](/images/lab/dissolve/dissolve-p4-noise-compare.webp)

Ở đây noise đọc theo **world space**, ngược hẳn với [phần 1](/lab/shader-dissolve-urp) vốn dùng object space. Lý do đảo lại vì đối tượng đã khác: tường, sàn, bậc thang là những object riêng biệt và đứng yên. Mép cắt chạy qua chỗ bức tường giáp sàn phải liền một mạch. Nếu mỗi object đọc noise theo không gian riêng của nó, tới chỗ giáp nhau hoa văn sẽ gãy khúc. Vật không di chuyển thì world space không có nhược điểm gì.

`_SphereInvert` lật dấu khoảng cách. Không lật thì mọi thứ **trong** hình bị cắt, dùng để khoét tường. Lật thì chỉ phần **trong** hình được giữ, dùng để level hiện ra dần.

![Cùng ba hình. Trái: không lật, level bị khoét thủng ở đúng chỗ ba hình. Phải: lật, level chỉ còn lại bên trong ba hình](/images/lab/dissolve/dissolve-p4-invert-compare.webp)

Anh em kéo chuột xoay khối Torus 3D và chỉnh `_Transition` ngay trên bản GLSL chạy trực tiếp bên dưới để quan sát mặt nạ chuyển tiếp kết hợp noise quét ngang bề mặt:

<div class="glsl-embed" data-demo="lab-dissolve-transition" data-step="0"></div>

## Bước 4: gắn vào shader dissolve

Mình không viết shader mới. Mặt nạ global chỉ là hình dạng thứ tư của `Bill/Dissolve`:

```hlsl
[KeywordEnum(Noise, Direction, Sphere, Global)] _Shape ("Shape", Float) = 0
```

Trên material, chọn **Shape: Global** và tick ô **Invert** nếu muốn giữ phần bên trong. Các ô Direction, Sphere Center hay Sphere Radius không còn tác dụng; mặt nạ lấy hoàn toàn từ biến global.

![Inspector của material GlobalKeep_Light: Shape là Global, ô Invert được tick, Noise Strength 0.35, Edge Width 0.08](/images/lab/dissolve/dissolve-p4-inspector-material.webp)

Trong hàm cắt chung:

**Shaders/Dissolve/BillDissolveCore.hlsl**

```hlsl
#include "BillTransition.hlsl"

half DissolveClip(float3 positionOS, half3 normalOS)
{
#if defined(_SHAPE_GLOBAL)
    return TransitionClip(positionOS, normalOS);
#else
    half t = DissolveTime(positionOS, normalOS) - DissolveThreshold();
    clip(t);
    return 1.0h - saturate(t / max(_EdgeWidth, 1e-4h));
#endif
}
```

Vì mọi pass (màu, viền, bóng, depth) đều đi qua chung một cửa `DissolveClip`, nên bao nhiêu thứ phần 1 làm chuẩn rồi thì sang đây tự động chạy ngon hết, không phải gõ thêm dòng nào: bóng của bức tường bị khoét cũng thủng theo, mặt trong bức tường có màu tối, SSAO không tô bóng bậy vào chỗ bị khoét. Tới lúc này mới thấy gom phần cắt vào một hàm chung từ đầu loạt bài nó sướng cỡ nào đúng không anh em!

## Bước 5: hình dạng là component

Mỗi hình trong cảnh là một GameObject gắn component `TransitionShape`. Kéo, xoay, scale trong Scene view như mọi object khác; Gizmo vẽ khung hình khi được chọn.

![Inspector của object Box: component Transition Shape với Kind là Box, Radius 0.25; bên dưới là Shape Pulse dùng cho ảnh động](/images/lab/dissolve/dissolve-p4-inspector-shape.webp)

**Scripts/TransitionShape.cs** (trích)

```csharp
internal void Encode(out Vector4 a, out Vector4 b)
{
    Vector3 p = transform.position;
    switch (kind)
    {
        case Kind.Box:
            a = new Vector4(p.x, p.y, p.z, 1f);
            Vector3 half = transform.lossyScale * 0.5f;
            b = new Vector4(half.x, half.y, half.z, radius);
            break;
        case Kind.Capsule:
            Vector3 end = capsuleEnd != null ? capsuleEnd.position : p;
            if (stopShortOfEnd && capsuleEnd != null)
                end -= (end - p).normalized * radius;
            a = new Vector4(p.x, p.y, p.z, 2f);
            b = new Vector4(end.x, end.y, end.z, radius);
            break;
        default:
            a = new Vector4(p.x, p.y, p.z, 0f);
            b = new Vector4(0f, 0f, 0f, radius);
            break;
    }
}
```

Hộp lấy kích thước từ scale của transform nên chỉnh bằng tay kéo Scale là thấy ngay, nhưng hộp luôn thẳng theo trục thế giới, không xoay. Muốn hộp xoay được thì phải gửi thêm ma trận xoay; với transition thì mình chưa cần.

Component tự đăng ký vào một danh sách tĩnh khi bật và tự rút ra khi tắt. `TransitionMask` (một cái duy nhất trong cảnh) đọc danh sách đó mỗi frame. Nhờ vậy bật tắt một hình chỉ là bật tắt GameObject.

![Mặt nạ lúc đứng yên: sàn chỉ còn trong hình cầu và hình hộp, bức tường sau có viền xanh bao theo cạnh hộp](/images/lab/dissolve/dissolve-p4-shapes.webp)

Ảnh động đầu bài dùng thêm `ShapePulse`: mỗi hình phình ra từ 0 tới cỡ tối đa rồi co lại, lệch pha nhau để mở ra lần lượt. Level dùng material bật `_SphereInvert` (giữ phần bên trong), nằm trên một nền tối dùng `Bill/Toon` thường. Transition vào màn chơi, hiện dần khu vực vừa mở khóa, hay một phép thuật biến đổi thế giới đều là cùng một thiết lập này, chỉ khác cách hình dạng chuyển động.

Cùng một mặt nạ chuyển tiếp đó, thay vì gọi `clip` thì anh em có thể dùng `lerp` để biến đổi mượt giữa hai bề mặt vật liệu (như đá hóa vàng kèm dải sáng ranh giới). Kéo thử `_Transition` ở bản GLSL 3D bên dưới nhé:

<div class="glsl-embed" data-demo="lab-dissolve-transition" data-step="1"></div>

## Bước 6: nhìn xuyên tường

Ai làm game góc nhìn từ trên xuống chắc chắn đều gặp cảnh này: nhân vật vừa lủi ra sau bức tường là mất hút khỏi màn hình luôn.

![Burrow đang đứng sau bức tường tối, không thấy đâu](/images/lab/dissolve/dissolve-p4-hidden.webp)

Cách xử lý bằng bộ đồ nghề mình vừa làm rất gọn: đặt một viên nhộng nối thẳng từ camera tới ngực nhân vật. Viên nhộng bám theo camera và nhân vật mỗi frame, nên bức tường nào chắn giữa hai điểm đó đều tự bị khoét lỗ. Anh em chỉ cần gắn material `Shape: Global` cho mấy vật cản (tường, cột) thôi; sàn nhà cứ dùng `Bill/Toon` bình thường nên viên nhộng có chọc xuống sàn thì sàn vẫn nguyên vẹn.

Viên nhộng là một `TransitionShape` gắn thẳng lên camera, Kind là Capsule, đầu cuối trỏ vào một object con đặt ở ngực nhân vật:

![Inspector của Main Camera: component Transition Shape với Kind là Capsule, Radius 0.75, Capsule End là Chest, ô Stop Short Of End được tick](/images/lab/dissolve/dissolve-p4-inspector-capsule.webp)

![Bức tường trước mặt bị khoét một lỗ viền cháy đúng chỗ Burrow đứng, bức tường cam phía sau còn nguyên](/images/lab/dissolve/dissolve-p4-seethrough.webp)

Viên nhộng có một cái bẫy nhỏ ở đầu cuối nha anh em. Tuy đoạn thẳng dừng ngay ngực nhân vật, nhưng đầu viên nhộng là nửa hình cầu bán kính 0.75 m, thành ra nó trùm lố ra sau lưng nhân vật thêm đúng 0.75 m nữa. Hễ nhân vật đứng áp lưng sát bức tường phía sau là bức tường đó cũng bị khoét lẹm một miếng luôn:

![Trái: viên nhộng dài tới ngực, bức tường cam sau lưng Burrow bị ăn một mảng đen. Phải: viên nhộng dừng trước ngực một đoạn bằng bán kính, tường sau nguyên vẹn](/images/lab/dissolve/dissolve-p4-capsule-compare.webp)

Tường phía sau không bao giờ che nhân vật, nên không có lý do gì để khoét nó. Sửa bằng cách lùi đầu cuối viên nhộng về phía camera đúng một khoảng bằng bán kính. Đó là dòng `stopShortOfEnd` ở trên: mép cầu của viên nhộng giờ vừa chạm ngực nhân vật và không trùm ra sau.

![Burrow đi qua đi lại sau bức tường, lỗ khoét đi theo](/images/lab/shaders/dissolve-seethrough.webp)

Bài [Wall Cutout của Daniel Ilett](https://danielilett.com/2021-03-19-tut5-15-wall-cutout/) giải bài toán này bằng cách khác: một hình tròn trong **screen space** quanh vị trí nhân vật trên màn hình. Hình tròn đó cắt mọi thứ nằm trong nó trên màn hình, kể cả tường phía sau, nên bài đó phải raycast từ camera tới nhân vật để chọn ra đúng những bức tường chắn đường, rồi mới gửi mặt nạ cho riêng chúng. Viên nhộng trong world space tự làm việc chọn lọc đó, vì nó chỉ tồn tại trong khoảng giữa camera và nhân vật. Đổi lại, lỗ có kích thước cố định theo mét: tường càng gần camera thì lỗ trên màn hình càng to. Với góc nhìn từ trên xuống, tường thường cách camera gần như nhau, nên chuyện đó không đáng kể.

## Bước 7: X-ray

Đôi khi khoét hẳn tường ra lại hơi quá tay, vì tường là vật cản trong gameplay nên người chơi vẫn cần biết nó đang đứng chắn ở đó. Lúc này X-ray sẽ nhẹ nhàng hơn: bức tường giữ nguyên không đụng tới, chỉ vẽ thêm một cái bóng phát sáng của nhân vật ở đúng phần bị che.

![Tường nguyên vẹn, bóng Burrow màu xanh phát sáng hiện xuyên qua](/images/lab/dissolve/dissolve-p4-xray.webp)

Ý tưởng dựa trên depth test. Bình thường một pixel chỉ được vẽ nếu nó **gần** camera hơn thứ đã vẽ ở đó (`ZTest LEqual`). Đảo lại thành `ZTest Greater` thì pixel chỉ được vẽ khi có thứ gì đó **che** nó. Đó chính xác là những phần bị tường che.

X-ray là một material thứ hai gắn lên nhân vật, sau material chính. Unity vẽ lại mesh lần nữa với material đó. Lần đầu mình viết, shader chỉ có một pass `ZTest Greater`, và kết quả thế này:

![Trái: không có stencil, những chỗ Burrow tự che mình (chùm tóc, bàn tay, bàn chân) bị tô xanh ngay trên phần đang nhìn thấy. Phải: có stencil, phần nhìn thấy sạch, chỉ phần sau tường mới có bóng xanh](/images/lab/dissolve/dissolve-p4-xray-compare.webp)

`ZTest Greater` không phân biệt thứ che là bức tường hay là chính nhân vật. Chùm tóc nằm trước đầu thì phần đầu phía sau chùm tóc cũng "bị che", nên X-ray tô lên đó.

Sửa bằng stencil, một bộ đệm đi kèm depth buffer mà shader có thể ghi và đọc. Shader X-ray có hai pass:

**Shaders/Dissolve/BillXRay.shader**

```hlsl
Pass
{
    Name "XRayMark"
    Tags { "LightMode" = "SRPDefaultUnlit" }
    ZWrite Off
    ZTest LEqual
    ColorMask 0
    Stencil { Ref [_StencilRef] Comp Always Pass Replace }
    // fragment trả về 0, chỉ để đánh dấu stencil
}

Pass
{
    Name "XRay"
    Tags { "LightMode" = "UniversalForward" }
    ZWrite Off
    ZTest Greater
    Blend One One
    Stencil { Ref [_StencilRef] Comp NotEqual }
    // fragment: màu X-ray, đậm ở rìa
}
```

Pass đầu vẽ lại nhân vật với depth test bình thường, không ghi màu, chỉ ghi số `_StencilRef` vào stencil ở mọi pixel mà nhân vật **đang hiện**. Pass sau là X-ray, nhưng bỏ qua những pixel đã đánh dấu. Phần tóc che đầu vẫn qua được depth test của pass sau, nhưng pixel đó đã được đánh dấu là "nhân vật đang hiện ở đây", nên bị loại.

Thứ tự hai pass dựa vào tag. Với cùng một object, URP vẽ pass `SRPDefaultUnlit` trước pass `UniversalForward`. Material X-ray nằm ở hàng đợi `Transparent-50`, tức là sau mọi vật đục và sau hàng đợi `AlphaTest` của tường dissolve, nên lúc X-ray chạy depth của tường đã có sẵn.

Màu X-ray đậm ở rìa và nhạt ở giữa, theo công thức fresnel quen thuộc:

```hlsl
half rim = pow(1.0h - saturate(dot(normalize(input.normalWS), viewDirWS)), _XRayRimPower);
return half4(_XRayColor.rgb * (_XRayFill + rim), 1.0h);
```

Nhìn qua tường, đường viền cơ thể dễ đọc hơn một mảng màu đặc. `Blend One One` cộng màu vào, nên bóng X-ray có cảm giác phát sáng và không che mất hoa văn của tường.

## Chi phí

Mỗi pixel của vật dùng Shape Global sẽ chạy vòng lặp qua danh sách các hình. Tầm 16 hình SDF chỉ tốn vài trăm phép tính, với GPU đời mới thì nhẹ hều, nhưng vì có thêm lệnh `clip` nên anh em đừng gắn bừa lên toàn bộ cảnh nhé. Kinh nghiệm của mình là chỉ những vật có khả năng chắn tầm nhìn camera (tường, cột, mái) mới dùng Shape Global, còn lúc không có hình nào bật (`_TransitionShapeCount` bằng 0) thì vòng lặp thoát cái rụp ngay đầu luôn.

Vậy là mình đã đi trọn cả bốn phần của series dissolve rồi đó anh em! Từ một dòng `clip` cơ bản tới noise triplanar, viền cháy, tan theo hướng, đẩy kéo vertex, rồi mở rộng ra mặt nạ SDF cho cả màn chơi, khoét tường và X-ray. Anh em cứ tải gói ZIP bên dưới về nghịch thoải mái, thử chế thêm vài hình SDF mới trên trang Inigo Quilez xem sao nha. Cảm ơn anh em đã theo dõi tới tận đây, hẹn gặp lại ở các bài shader tiếp theo nhé!

## File trong bài

Mọi file nằm trong [bill-dissolve-urp.zip](/downloads/shaders/bill-dissolve-urp.zip). Material `Global_Dark` (khoét phần bên trong) và `GlobalKeep_Light` (chỉ giữ phần bên trong) dùng texture prototype đi kèm gói; `XRay_Burrow` gắn làm material thứ hai trên bất kỳ nhân vật nào.

- **Shader** (`Shaders/Dissolve`): [BillTransition.hlsl](/downloads/shaders/files/dissolve/BillTransition.hlsl) (3 KB), [BillDissolveCore.hlsl](/downloads/shaders/files/dissolve/BillDissolveCore.hlsl) (6 KB), [BillDissolve.shader](/downloads/shaders/files/dissolve/BillDissolve.shader) (6 KB), [BillXRay.shader](/downloads/shaders/files/dissolve/BillXRay.shader) (3 KB)
- **Shader từng bước** (`Shaders/Tutorial/Dissolve`): [Dissolve_09_XRayNoStencil.shader](/downloads/shaders/files/dissolve/Dissolve_09_XRayNoStencil.shader) (3 KB), [Dissolve_10_SdfDebug.shader](/downloads/shaders/files/dissolve/Dissolve_10_SdfDebug.shader) (3 KB)
- **Script** (`Scripts`): [TransitionShape.cs](/downloads/shaders/files/dissolve/TransitionShape.cs) (2 KB), [TransitionMask.cs](/downloads/shaders/files/dissolve/TransitionMask.cs) (1 KB), [ShapePulse.cs](/downloads/shaders/files/dissolve/ShapePulse.cs) (1 KB), [PathPingPong.cs](/downloads/shaders/files/dissolve/PathPingPong.cs) (1 KB)

## Tham khảo

- [Minions Art: World Position Shader](https://minionsart.github.io/tutorials/), mẹo gửi vị trí vào shader bằng biến global và đổi texture trong một bán kính.
- [Inigo Quilez: distance functions](https://iquilezles.org/articles/distfunctions/), công thức SDF cho hình cầu, hộp, viên nhộng và nhiều hình khác.
- [Daniel Ilett: Wall Cutout in Shader Graph and URP](https://danielilett.com/2021-03-19-tut5-15-wall-cutout/), cách khoét tường bằng hình tròn screen space kèm raycast.
- [Unity: ShaderLab Stencil](https://docs.unity3d.com/Manual/SL-Stencil.html).

Burrow là asset từ Asset Store (Monsters Ultimate Pack), chỉ dùng để minh họa và không có trong gói tải về.
