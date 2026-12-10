---
title: "Stylized water cho Unity URP: nước có độ sâu, bọt và sóng"
date: "2026-09-27"
lang: vi
translationKey: shader-stylized-water-urp
series: "shader"
order: 2
excerpt: "Chào anh em, lại là Bill đây. Bài này mình sẽ cùng viết shader nước stylized cho Unity 6 URP qua mười bước: đo độ sâu bằng depth texture, khúc xạ không lem, bọt bờ, bọt mặt nước, specular và sóng Gerstner."
coverImage: "/images/lab/shaders/water-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Water"]
published: true
featured: true
---

![Stylized water: đảo nhỏ, vòng nước nông quanh bờ, bọt chạy dọc bờ đá và sóng Gerstner](/images/lab/shaders/water.webp)

Chào anh em, lại là Bill đây! Hôm nay chúng ta sẽ cùng làm một trong những shader mà cá nhân mình cực kỳ mê: nước stylized cho Unity 6 URP. Lý do mình thích làm shader nước là vì nó không có hình dạng cố định nào cả. Mặt nước trông ra sao phụ thuộc hoàn toàn vào thứ nằm bên dưới và xung quanh nó: bờ cát thoai thoải thì hiện dải nước nông màu nhạt, tảng đá nhô lên thì ôm một vòng bọt trắng, chỗ sâu thì tối và đục dần. Shader trong bài sẽ đọc mấy thông tin đó từ depth texture của camera rồi quyết định màu cho từng pixel.

Cảnh minh họa lần này là một hòn đảo nhỏ với vài tảng đá. Con chuột chũi Burrow đứng trên đảo chỉ làm nền cho vui thôi, nhân vật chính của bài là mặt nước nha. Mỗi bước mình đều chụp lại đúng cùng một góc máy, để anh em nhìn thấy rõ mặt nước lột xác từng chút một mỗi khi shader biết thêm một thứ mới.

**Môi trường mình dùng:** Unity 6 (6000.3), URP 17.3. Anh em nhớ bật cả **Depth Texture** và **Opaque Texture** trên URP Asset, hoặc bật riêng trên camera trong phần Rendering nhé.

**Tải mã nguồn:** [bill-stylized-water-urp.zip](/downloads/shaders/bill-stylized-water-urp.zip).

**Texture noise:** [SBS Noise Texture Pack](https://screamingbrainstudios.itch.io/noise-texture-pack) của Screaming Brain Studios, giấy phép CC0 nên anh em dùng thương mại thoải mái. Mình dùng bản 128x128 cho nhẹ.

Ok, không vòng vo nữa, bắt đầu ngay bước 1 thôi!

## Bước 1: một mặt phẳng màu xanh

Mình bắt đầu từ cái tối giản nhất: mặt nước là một lưới phẳng, và shader ban đầu chỉ tô nguyên một màu xanh đậm lên đó.

```hlsl
half4 WaterFragment(Varyings input) : SV_Target
{
    return half4(_DeepColor.rgb, 1);
}
```

![Bước 1: nước là một tấm nhựa xanh che kín chân đảo](/images/lab/water/water-01-flat.webp)

Ai mới tập làm nước chắc cũng từng đi qua bước này: nhìn y chang một tấm nhựa xanh cắm ngang qua cảnh luôn. Chân đảo với chân đá bị cắt phẳng lì, chẳng có dấu hiệu nào cho biết chỗ nào nông chỗ nào sâu. Muốn hết phèn, bước tiếp theo shader cần biết **dưới mỗi pixel mặt nước có bao nhiêu nước**.

## Bước 2: đo độ sâu của nước

Camera của URP có thể giữ lại depth texture: hiểu nôm na là tấm ảnh lưu khoảng cách tới vật đục gần nhất ở từng pixel, chụp xong trước khi vẽ nước. Do nước nằm trong hàng đợi Transparent (vẽ sau vật đục), nên lúc shader nước chạy là depth texture đã có sẵn, cứ thế đọc ra vị trí đáy biển, chân đá, chân đảo nằm ngay dưới mình thôi.

Cách hay thấy trên mạng là lấy khoảng cách của đáy trừ khoảng cách mặt nước, cả hai đều đo dọc theo tia nhìn từ camera. Cách đó chạy vẫn ổn, nhưng con số đo ra thực chất là độ dài đoạn tia nhìn đi xuyên trong nước chứ không phải độ sâu thật. Khi camera hạ thấp góc nhìn nghiêng đi, đoạn tia đó dài ra, làm bờ nước nông tự dưng co lại và cả mặt nước sẫm màu xuống dù đáy chẳng đổi gì.

Nên ở đây mình đo theo phương thẳng đứng luôn: dựng lại vị trí world của đáy từ depth, rồi lấy độ cao mặt nước trừ độ cao đáy là chuẩn đét.

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"

float3 SceneWorldPosition(float2 screenUV)
{
    float rawDepth = SampleSceneDepth(screenUV);
#if !UNITY_REVERSED_Z
    rawDepth = lerp(UNITY_NEAR_CLIP_VALUE, 1.0, rawDepth);
#endif
    return ComputeWorldSpacePosition(screenUV, rawDepth, UNITY_MATRIX_I_VP);
}
```

`ComputeWorldSpacePosition` nhận UV màn hình và depth, nhân ngược với ma trận view-projection để ra vị trí world. Dòng `lerp` cho các nền tảng như OpenGL, nơi depth chạy từ -1 tới 1 thay vì 0 tới 1.

Trong fragment:

```hlsl
float2 screenUV = GetNormalizedScreenSpaceUV(input.positionCS);
float surfaceHeight = input.positionWS.y;
float waterDepth = surfaceHeight - SceneWorldPosition(screenUV).y;

half depthFade = 1.0h - exp(-max(waterDepth, 0.0) / _DepthDistance);
return half4(depthFade.xxx, 1);
```

`depthFade` đi từ 0 ở bờ lên gần 1 ở chỗ sâu. Mình dùng hàm mũ chứ không chia tuyến tính, vì ánh sáng bị nước hấp thụ theo hàm mũ: mét nước đầu tiên làm màu đổi nhiều nhất, các mét sau đổi ít dần. `_DepthDistance` là khoảng cách mà nước đạt khoảng 63% độ đục.

![Bước 2: độ sâu hiện thành ảnh xám, đen sát bờ và trắng dần ra xa](/images/lab/water/water-02-depthgray.webp)

Ảnh xám này là bước quan trọng nhất của cả bài nên mình cố tình giữ lại làm ảnh debug luôn nè. Anh em để ý bờ đảo với quanh mấy tảng đá có màu đen, ra xa thì trắng dần. Nếu máy anh em ra trắng tinh một màu thì chắc chắn depth texture đang trống rồi đó. Lúc đó nhớ kiểm tra lại hai chỗ: đã bật Depth Texture trên URP Asset chưa, và mấy vật dưới nước có đang dùng shader có pass `DepthNormals` không nha. Hồi trước mình dính đúng cái lỗi thứ hai và ngồi debug muốn lú luôn, mình có kể lại trong [bài toon shader](/lab/shader-toon-urp) rồi đó.

## Bước 3: nông và sâu

Độ sâu ngon lành rồi, giờ thay ảnh xám bằng màu nước thôi:

```hlsl
half4 waterColor = lerp(_ShallowColor, _DeepColor, depthFade);
return half4(waterColor.rgb, 1);
```

![Bước 3: vòng nước nông màu tím ôm lấy bờ đảo và các tảng đá](/images/lab/water/water-03-depthcolor.webp)

Chỉ đúng một dòng mà cả cảnh nhìn khác hẳn luôn đúng không anh em! Vòng nước nông tự ôm sát theo hình dáng bờ đảo và từng tảng đá, khỏi ai phải ngồi vẽ tay mấy vòng đó cực khổ.

Kênh alpha của hai màu lúc này mình chưa đụng tới. Qua bước 4 sẽ dùng nó để chỉnh độ đục nha.

Anh em kéo chuột xoay thử mặt nước GLSL 3D chạy trực tiếp ngay bên dưới (logic chuyển màu nông sang sâu tương đương đoạn HLSL trên):

<div class="glsl-embed" data-demo="lab-stylized-water" data-step="1"></div>

## Bước 4: nhìn xuyên xuống đáy

Ở chỗ nước nông thì người chơi phải nhìn thấy được đáy cát bên dưới. Cách nhanh nhất ai cũng nghĩ tới là bật alpha blending: shader trả về alpha thấp để GPU tự trộn với cảnh phía sau. Nhưng làm kiểu đó thì shader không bao giờ chạm tay được vào màu của đáy, thế là bước khúc xạ ngay sau đây coi như bó tay.

Vậy nên mình để pass vẽ đục bình thường (không ghi dòng `Blend`), rồi tự đọc màu cảnh phía sau từ opaque texture, tấm ảnh mà URP chụp lại ngay sau khi vẽ xong mọi vật đục:

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareOpaqueTexture.hlsl"

half3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);
half horizon = pow(1.0h - saturate(viewDirWS.y), _HorizonPower);
waterColor = lerp(waterColor, _HorizonColor, horizon);

half3 color = lerp(SampleSceneColor(screenUV), waterColor.rgb, waterColor.a);
return half4(color, 1);
```

Alpha của màu nông và màu sâu giờ quyết định nước trong tới đâu. Mình để nước nông gần như trong suốt (alpha 0.2) và nước sâu gần như đục (0.9).

Dòng `horizon` làm mặt nước ở xa ngả sang một màu khác. Nhìn gần như song song với mặt nước thì `viewDirWS.y` gần 0, horizon gần 1. Ngoài đời đó là lúc mặt nước phản chiếu bầu trời. Ở đây mình dùng màu xanh ngọc để tách phần nước xa khỏi phần nước gần.

Trong `SubShader`, hàng đợi đặt ở `Transparent-100` để nước được vẽ sau mọi vật đục nhưng trước các hiệu ứng trong suốt khác, cùng với `ZWrite Off`.

![Bước 4: thấy được bờ cát chìm dưới nước, màu xa ngả xanh ngọc](/images/lab/water/water-04-seethrough.webp)

## Bước 5: gợn sóng và khúc xạ

Mặt nước vẫn phẳng lì như tấm kính. Để có gợn, mình dùng normal map: hai texture normal cuộn theo hai hướng khác nhau, cộng lại để không bao giờ trùng nhịp.

Normal map lấy thẳng từ pack SBS: chọn hai tile trong nhóm Perlin, import với **Texture Type: Normal map**, bật **Create from Grayscale**. Unity biến ảnh xám thành bản đồ độ cao rồi tính normal từ đó.

```hlsl
half3 SampleRippleNormal(float2 worldXZ)
{
    float2 uvA = worldXZ / _NormalTiling + _Time.y * _NormalSpeed.xy / _NormalTiling;
    float2 uvB = worldXZ / (_NormalTiling * 1.37) + _Time.y * _NormalSpeed.zw / _NormalTiling;
    half3 a = UnpackNormalScale(SAMPLE_TEXTURE2D(_NormalMapA, sampler_NormalMapA, uvA), _NormalStrength);
    half3 b = UnpackNormalScale(SAMPLE_TEXTURE2D(_NormalMapB, sampler_NormalMapB, uvB), _NormalStrength);
    return BlendNormal(a, b);
}
```

UV lấy từ vị trí world chia cho kích thước tile tính bằng mét, nên mặt nước to bao nhiêu thì gợn vẫn giữ nguyên cỡ. Hệ số 1.37 cho map thứ hai một cỡ lệch với map đầu, để hai lớp không bao giờ khớp nhau. `BlendNormal` là hàm của URP, cộng hai normal mà không làm chúng bẹt đi như khi cộng thẳng rồi chuẩn hóa.

Khúc xạ là khi nhìn qua nước, đáy bị lệch đi theo mặt gợn. Thực hiện bằng cách lệch UV khi đọc màu và độ sâu của đáy:

```hlsl
half3 normalTS = SampleRippleNormal(input.positionWS.xz);
float2 refractedUV = screenUV + normalTS.xy * _RefractionStrength * saturate(waterDepth);
float refractedDepth = surfaceHeight - SceneWorldPosition(refractedUV).y;
```

Phần `saturate(waterDepth)` làm khúc xạ yếu dần khi nước cạn, để đường bờ không bị rung. Từ đây, mọi chỗ trước đó dùng `screenUV` và `waterDepth` để lấy màu và độ sâu của đáy đều đổi sang `refractedUV` và `refractedDepth`.

![Bước 5: đáy nhòe theo gợn sóng](/images/lab/water/water-05-refractionnaive.webp)

Nhìn tổng thể thì thấy khá ổn áp rồi. Cơ mà anh em thử phóng to chỗ bờ đảo và mấy tảng đá là thấy có biến liền nè.

## Bước 6: sửa khúc xạ lem vật nổi

![Trái: khúc xạ lem màu vàng của đảo và xám của đá xuống nước. Phải: đã sửa](/images/lab/water/water-refraction-compare.webp)

Nhìn ảnh bên trái anh em sẽ thấy có mấy mảng vàng với xám lấm tấm trôi lơ lửng trên mặt nước. Lý do là UV bị lệch đã trượt trúng vào mấy pixel của đảo và đá **nằm trên** mặt nước, xong shader cứ tưởng đó là đáy rồi bê xuống luôn. Opaque texture vốn đâu biết thứ gì ở trên nước, thứ gì ở dưới nước, với nó thì tất cả chỉ là một tấm ảnh phẳng thôi.

May là depth thì biết! Nếu tại UV bị lệch mà độ sâu ra số âm, tức là vật đó đang nằm cao hơn mặt nước, thì mình bỏ khúc xạ ở pixel đó, quay về lấy UV gốc cho an toàn:

```hlsl
if (refractedDepth < 0.0)
{
    refractedUV = screenUV;
    refractedDepth = waterDepth;
}
```

Mẹo này mình học từ loạt bài nước của [Catlike Coding](https://catlikecoding.com/unity/tutorials/flow/looking-through-water/). Khác biệt là mình so bằng độ cao world, thống nhất với cách đo độ sâu ở bước 2.

![Bước 6: khúc xạ còn nguyên, hết lem](/images/lab/water/water-06-refractionfixed.webp)

## Bước 7: bọt trên mặt nước

Nước stylized gần như luôn có những vệt trắng chạy trên mặt, kiểu nước trong Zelda: Wind Waker hay A Short Hike. Mình tạo vệt bằng một texture noise và một ngưỡng: chỗ nào noise vượt ngưỡng thì thành bọt.

```hlsl
float2 foamUV = input.positionWS.xz / _SurfaceFoamTiling + _Time.y * _SurfaceFoamSpeed
              + normalTS.xy * _SurfaceFoamDistortion;
half surfaceNoise = SAMPLE_TEXTURE2D(_SurfaceFoamMap, sampler_SurfaceFoamMap, foamUV).r;
half foam = smoothstep(_SurfaceFoamCutoff, _SurfaceFoamCutoff + 0.03h, surfaceNoise);

Light mainLight = GetMainLight();
color = lerp(color, _FoamColor.rgb * (mainLight.color * 0.8h + 0.2h), foam * _FoamColor.a);
```

Noise mình lấy từ nhóm **Super Perlin** của pack SBS (SuperPerlin_03). Nhóm này có mấy vệt dài uốn lượn sẵn, cắt ngưỡng một phát là ra đúng chất vệt bọt luôn. Có một lưu ý nhỏ khi import texture noise: anh em nhớ đổi sang **Single Channel**, kênh **Red**, chứ đừng để Default nha. Kiểu Default mặc định bật ô sRGB nên Unity tưởng đó là ảnh màu rồi đổi gamma khi đọc, làm giá trị noise bị lệch và ngưỡng cắt chạy sai theo. Chuyển qua Single Channel thì nó đọc thẳng giá trị gốc (định dạng R8), trong Inspector cũng khỏi có ô sRGB nào để lo.

Dòng `normalTS.xy * _SurfaceFoamDistortion` giúp gợn sóng uốn nhẹ mấy vệt bọt, nhìn bọt như đang trôi trên mặt nước thật chứ không phải tấm decal dán đè lên. Mình cũng nhân bọt với màu đèn để lúc đổi sang nắng chiều, bọt tự ngả cam theo cho hợp cảnh.

![Bước 7: vệt bọt trắng chạy khắp mặt nước](/images/lab/water/water-07-surfacefoam.webp)

## Bước 8: bọt bờ

Chỗ nước chạm đá và bờ cát cần một dải bọt dày. Độ sâu đã có sẵn từ bước 2, chỉ việc lấy chỗ nào đủ cạn:

```hlsl
half shoreMask = saturate(1.0h - waterDepth / _IntersectionDistance);
float2 shoreUV = input.positionWS.xz / _IntersectionTiling + _Time.y * _IntersectionSpeed;
half shoreNoise = SAMPLE_TEXTURE2D(_IntersectionMap, sampler_IntersectionMap, shoreUV).r;
foam = saturate(foam + smoothstep(0.5h, 0.53h, shoreMask - (1.0h - shoreNoise) * _IntersectionNoise));
```

Nếu chỉ lấy `shoreMask` rồi cắt ngưỡng thì dải bọt sẽ thành một đường viền đều tăm tắp quanh mọi vật, nhìn giống lỗi render hơn là bọt biển. Trừ đi thêm một ít noise là mép ngoài của dải bọt bị gặm nham nhở tự nhiên liền, còn sát bờ vẫn ôm kín. `_IntersectionNoise` cho anh em chỉnh xem mép bị gặm nhiều hay ít.

Noise cho bọt bờ mình chọn SuperPerlin_09, một tile khác hẳn với bọt mặt nước. Anh em đừng tiết kiệm mà xài chung một tile nhé, hai lớp bọt lặp cùng một hình là nhìn phát ra ngay đó.

Ở đây nhớ dùng `waterDepth` chứ đừng dùng `refractedDepth`, để dải bọt bám chặt vào bờ thật thay vì bị khúc xạ kéo lệch đi nha.

![Bước 8: dải bọt ôm lấy bờ đảo và chân từng tảng đá](/images/lab/water/water-08-intersectionfoam.webp)

Xoay thử mặt nước 3D và kéo thanh `_FoamAmount` ngay trên bản GLSL bên dưới để xem lớp lưới caustics cuộn chéo hòa cùng bọt vùng nông và đỉnh sóng:

<div class="glsl-embed" data-demo="lab-stylized-water" data-step="2"></div>

## Bước 9: specular

Nước dưới nắng có những chấm lóe sáng. Mình dùng lại công thức Blinn-Phong như bài toon, nhưng lần này normal là normal gợn sóng, nên chấm sáng vỡ ra theo từng gợn:

```hlsl
half3 normalWS = normalize(half3(normalTS.x, normalTS.z, normalTS.y));
half3 halfDir = SafeNormalize(mainLight.direction + viewDirWS);
half specular = pow(saturate(dot(normalWS, halfDir)), _SpecularPower);
specular = smoothstep(_SpecularThreshold, _SpecularThreshold + 0.02h, specular) * (1.0h - foam);
color += _SpecularColor.rgb * mainLight.color * specular;
```

Normal map lưu theo tangent space, trục Z hướng ra khỏi mặt. Mặt nước nằm ngang, nên đổi sang world chỉ là tráo Y với Z. Nhân `(1 - foam)` để chỗ có bọt không lóe thêm, nếu không thì bọt trắng cộng specular trắng sẽ cháy thành một mảng.

![Bước 9: vệt lóe sáng phía xa, chỗ mặt nước hướng về phía mặt trời](/images/lab/water/water-09-specular.webp)

## Bước 10: sóng Gerstner

Tới bước 9 mặt nước nhìn đã có hồn lắm rồi, nhưng hình khối vẫn còn phẳng lì. Cộng hàm `sin` vào độ cao đỉnh là cách dễ nhất, cơ mà sóng `sin` đỉnh tròn, đáy cũng tròn, nhìn cứ như tấm vải phất phơ. Sóng ngoài đời thì đỉnh nhọn, đáy thoải vì mỗi hạt nước chạy theo quỹ đạo tròn chứ không chỉ nhấp nhô lên xuống. Sóng Gerstner mô tả chuẩn luôn chuyển động đó.

```hlsl
float3 GerstnerWave(float4 wave, float3 positionWS, inout float3 tangent, inout float3 binormal)
{
    float steepness = wave.z;
    float k = TWO_PI / max(wave.w, 0.001);
    float c = sqrt(9.81 / k);
    float2 d = normalize(wave.xy);
    float f = k * (dot(d, positionWS.xz) - c * _Time.y);
    float a = steepness / k;

    float sinF = sin(f);
    float cosF = cos(f);

    tangent += float3(-d.x * d.x * steepness * sinF,
                       d.x * steepness * cosF,
                      -d.x * d.y * steepness * sinF);
    binormal += float3(-d.x * d.y * steepness * sinF,
                        d.y * steepness * cosF,
                       -d.y * d.y * steepness * sinF);

    return float3(d.x * a * cosF, a * sinF, d.y * a * cosF);
}
```

Mỗi sóng có bốn thông số gói trong một `float4`: hướng (xy), độ dốc (z) và bước sóng tính bằng mét (w). Tốc độ không cần thông số riêng: công thức `c = sqrt(g / k)` của sóng nước sâu cho sóng dài chạy nhanh hơn sóng ngắn, đúng như ngoài biển.

Đạo hàm của độ dời theo X và theo Z cho hai vector tiếp tuyến, tích có hướng của chúng là normal mới. Cách rút ra các đạo hàm này, Catlike Coding có giải thích từng bước trong bài [Waves](https://catlikecoding.com/unity/tutorials/flow/waves/).

Mình cộng ba con sóng lệch hướng và lệch bước sóng cho tự nhiên. Có một quy tắc anh em nhớ giữ chặt nha: tổng độ dốc của tất cả các sóng phải nhỏ hơn 1. Lỡ tay kéo quá 1 là đỉnh sóng tự gập ngược lên chính nó, mặt nước rách tùm lum liền.

Vì sóng đẩy trực tiếp trên đỉnh lưới nên lưới phải đủ dày. Lưới trong cảnh mình dùng rộng 36 mét, chia 240 ô mỗi chiều, tức mỗi ô tầm 15 cm. Anh em cũng nhớ nới rộng bounds của mesh theo chiều cao nhé, tại Unity cull vật thể theo bounds gốc, không nới là tới lúc camera liếc qua mép màn hình, đỉnh sóng cao bị cắt mất tiêu luôn.

Normal từ sóng giờ không còn thẳng đứng, nên normal gợn sóng phải đổi sang world qua ma trận tiếp tuyến của sóng:

```hlsl
half3x3 tangentToWorld = half3x3(input.tangentWS, input.binormalWS, input.normalWS);
half3 normalWS = normalize(mul(normalTS, tangentToWorld));
```

Màu chân trời cũng đổi sang dùng normal của sóng thay cho trục Y cố định, để sườn sóng quay về phía camera có màu khác với sườn quay đi:

```hlsl
half horizon = pow(1.0h - saturate(dot(input.normalWS, viewDirWS)), _HorizonPower);
```

Cuối cùng là `MixFog` để nước chìm vào sương cùng với phần còn lại của cảnh. Bản đầy đủ nằm trong `BillWaterPass.hlsl` và `BillGerstner.hlsl` của gói tải về.

![Bước 10: bản hoàn chỉnh, sóng nhấp nhô, bọt, specular](/images/lab/water/water-10-waves.webp)

Anh em có thể xoay và kéo thử `_WaveHeight` trên bản GLSL 3D tách riêng bước sóng vertex bên dưới (hoặc bấm sang Bước 3 ngay trên khung để xem đầy đủ sóng kết hợp độ sâu và bọt):

<div class="glsl-embed" data-demo="lab-stylized-water" data-step="0"></div>

## Vài điều khi dùng trong game thật

- Ngoài xa thì lưới dày 240 ô là hơi phí. Làm game thật anh em có thể dùng vài mức lưới giảm mật độ dần theo khoảng cách, hoặc tắt hẳn sóng bằng keyword `_WAVES` trên mobile rồi chỉ giữ normal map thôi.
- Shader này đọc cả depth texture lẫn opaque texture nên hơi tốn băng thông. Trên mobile, anh em cân nhắc hạ Opaque Downsampling trên URP Asset xuống 2x: khúc xạ vốn đã nhòe sẵn rồi nên mắt thường gần như không thấy khác biệt gì đâu.
- Muốn thuyền hay thùng gỗ nổi dập dềnh đúng theo nhịp sóng, anh em cứ chép lại đúng hàm `GerstnerWave` lên CPU với cùng bộ thông số rồi lấy độ cao tại vị trí của vật. [Bài của Alexander Ameye](https://ameye.dev/notes/stylized-water-shader/) có hẳn một phần nói rất kỹ về vụ này.

Vậy là xong trọn bộ shader nước stylized rồi đó anh em! Tải gói ZIP ở dưới về thử chỉnh lại bảng màu nông, sâu, chân trời xem có ra đúng vibe game mình muốn không nhé. Hẹn anh em ở loạt bài dissolve tiếp theo nha!

## File và texture trong bài

**[bill-stylized-water-urp.zip](/downloads/shaders/bill-stylized-water-urp.zip)** (133 KB). Giải nén rồi chép nguyên thư mục `BillShaderLab` vào `Assets`. Các file `.meta` đi kèm giữ sẵn import settings và nối material với texture. Material `StylizedWater` trong gói mang đúng thông số đã dùng để chụp ảnh trong bài.

| Thư mục | Nội dung |
| --- | --- |
| `Shaders/Water` | Shader `Bill/StylizedWater` hoàn chỉnh, sóng Gerstner bật tắt bằng keyword `_WAVES` |
| `Shaders/Tutorial/Water` | Mỗi bước trong bài là một shader riêng, từ `01 Flat` tới `09 Specular`. Bước 10 chính là shader hoàn chỉnh |
| `Textures` | Hai normal map gợn sóng và hai tile noise cho bọt, kèm giấy phép của pack SBS |
| `Materials` | `StylizedWater` |

Mặt nước cần lưới dày thì sóng mới mượt. Cảnh trong bài dùng lưới 36 mét, 240 ô mỗi chiều. Plane có sẵn của Unity chỉ có 10 ô mỗi chiều, gán shader lên sẽ thấy sóng gãy khúc.

Từng file lẻ ở dưới. Đường dẫn trong ngoặc đơn là thư mục cần đặt file vào, tính từ `BillShaderLab`: các shader include nhau bằng đường dẫn tương đối, đặt sai thư mục là Unity báo không tìm thấy file.

- **Shader hoàn chỉnh** (`Shaders/Water`): [BillWater.shader](/downloads/shaders/files/water/BillWater.shader) (3 KB), [BillWaterInput.hlsl](/downloads/shaders/files/water/BillWaterInput.hlsl) (1 KB), [BillWaterPass.hlsl](/downloads/shaders/files/water/BillWaterPass.hlsl) (6 KB), [BillGerstner.hlsl](/downloads/shaders/files/water/BillGerstner.hlsl) (2 KB)
- **Shader từng bước** (`Shaders/Tutorial/Water`): [WaterTutorialPass.hlsl](/downloads/shaders/files/water/WaterTutorialPass.hlsl) (5 KB), [Water_01_Flat.shader](/downloads/shaders/files/water/Water_01_Flat.shader) (3 KB), [Water_02_DepthGray.shader](/downloads/shaders/files/water/Water_02_DepthGray.shader) (3 KB), [Water_03_DepthColor.shader](/downloads/shaders/files/water/Water_03_DepthColor.shader) (3 KB), [Water_04_SeeThrough.shader](/downloads/shaders/files/water/Water_04_SeeThrough.shader) (3 KB), [Water_05_RefractionNaive.shader](/downloads/shaders/files/water/Water_05_RefractionNaive.shader) (3 KB), [Water_06_RefractionFixed.shader](/downloads/shaders/files/water/Water_06_RefractionFixed.shader) (3 KB), [Water_07_SurfaceFoam.shader](/downloads/shaders/files/water/Water_07_SurfaceFoam.shader) (3 KB), [Water_08_IntersectionFoam.shader](/downloads/shaders/files/water/Water_08_IntersectionFoam.shader) (3 KB), [Water_09_Specular.shader](/downloads/shaders/files/water/Water_09_Specular.shader) (3 KB)

Texture dùng trong bài (bấm vào tên để tải ảnh gốc):

| Preview | Texture | Mô tả |
| --- | --- | --- |
| ![Ripple A](/downloads/shaders/textures/water/Water_Ripple_A.png) | [Water_Ripple_A](/downloads/shaders/textures/water/Water_Ripple_A.png) | Normal map gợn sóng thứ nhất, từ tile Perlin_02 |
| ![Ripple B](/downloads/shaders/textures/water/Water_Ripple_B.png) | [Water_Ripple_B](/downloads/shaders/textures/water/Water_Ripple_B.png) | Normal map gợn sóng thứ hai, từ tile Perlin_07 |
| ![SuperPerlin 03](/downloads/shaders/textures/water/SuperPerlin_03-128x128.png) | [SuperPerlin_03](/downloads/shaders/textures/water/SuperPerlin_03-128x128.png) | Bọt mặt nước |
| ![SuperPerlin 09](/downloads/shaders/textures/water/SuperPerlin_09-128x128.png) | [SuperPerlin_09](/downloads/shaders/textures/water/SuperPerlin_09-128x128.png) | Bọt bờ |

Hai ảnh ripple là ảnh xám. Unity chỉ biến chúng thành normal map khi import với **Texture Type: Normal map** và bật **Create from Grayscale**. Hai tile noise import với **Texture Type: Single Channel**, **Channel: Red**. Cả bốn ảnh đều để **Wrap Mode: Repeat**.

## Tham khảo

- [Alexander Ameye: Stylized Water Shader](https://ameye.dev/notes/stylized-water-shader/), bài viết đầy đủ nhất mình từng đọc về nước stylized trong URP.
- [Catlike Coding: Looking Through Water](https://catlikecoding.com/unity/tutorials/flow/looking-through-water/), khúc xạ và cách chặn lem vật nổi.
- [Catlike Coding: Waves](https://catlikecoding.com/unity/tutorials/flow/waves/), sóng Gerstner và cách tính normal.
- [SBS Noise Texture Pack](https://screamingbrainstudios.itch.io/noise-texture-pack), texture noise CC0.

Tảng đá, đảo và con chuột chũi là asset từ Asset Store (Low Poly Desert, Monsters Ultimate Pack), chỉ dùng để minh họa và không có trong gói tải về.
