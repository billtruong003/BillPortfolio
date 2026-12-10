---
title: "JSON và localStorage trong JavaScript"
description: "Định dạng JSON là gì, chuyển đổi giữa object và chuỗi với JSON.stringify, JSON.parse, lưu cài đặt và bảng điểm cao bền vững trong localStorage, kèm lưu ý structuredClone."
section: "Dữ liệu"
order: 19
tags: ["javascript", "JSON", "localStorage", "JSON.stringify", "JSON.parse"]
---

Biến và object trong JavaScript chỉ nằm trên RAM; người dùng bấm F5 tải lại trang là mọi thứ bay sạch. Để lưu cài đặt giao diện, giỏ hàng, file cấu hình màn chơi hay gửi dữ liệu qua mạng cho server, ta cần biến object thành văn bản thuần. Định dạng chuẩn cho việc đó chính là **JSON (JavaScript Object Notation)**.

## Quy tắc cú pháp của JSON

Nhìn JSON rất giống object của JavaScript, nhưng luật của nó chặt hơn nhiều:

```json
{
  "theme": "dark",
  "volume": 0.8,
  "pinnedTabs": ["overview", "orders"]
}
```

Bốn điểm anh em cần nhớ khi tự viết file `.json`:

- Tên key **bắt buộc** bọc trong dấu nháy kép (`"theme"`), không dùng nháy đơn hay bỏ nháy.
- Chuỗi giá trị cũng phải dùng nháy kép.
- Không được để dấu phẩy thừa ở phần tử cuối cùng.
- Không chứa hàm, `undefined` hay comment `//`.

## Đóng gói bằng `JSON.stringify` và mở gói bằng `JSON.parse`

Hai hàm này đi thành một cặp đảo ngược nhau:

```js
const userPrefs = {
  theme: "dark",
  sidebarCollapsed: false,
  recentProjects: ["portfolio", "level-editor"],
};

const serialized = JSON.stringify(userPrefs);
console.log(typeof serialized); // "string"

const restored = JSON.parse(serialized);
console.log(restored.recentProjects[0]); // "portfolio"
```

Lúc debug hoặc cần xuất file cấu hình cho dễ nhìn bằng mắt thường, anh em truyền thêm tham số thụt lề `2` vào `JSON.stringify`:

```js
console.log(JSON.stringify(userPrefs, null, 2));
```

Một lưu ý nhỏ khi dùng `JSON.stringify`: những thuộc tính có giá trị là `undefined` hoặc hàm sẽ bị tự động bỏ qua, còn đối tượng `Date` sẽ bị biến thành chuỗi ISO (lúc `JSON.parse` ra nó là chuỗi chứ không tự quay về `Date` đâu nha).

> **Lưu ý khi dùng `JSON.parse`:** nếu chuỗi đầu vào bị hỏng định dạng, rỗng hoặc bị người dùng sửa tay sai cú pháp, `JSON.parse` sẽ văng `SyntaxError` làm dừng luôn script. Với mọi dữ liệu đọc từ bên ngoài (kể cả `localStorage`), anh em cứ bọc `JSON.parse` trong `try...catch` cho chắc ăn.

## Lưu dữ liệu trên trình duyệt với `localStorage`

`localStorage` là kho lưu trữ nhỏ gắn theo từng tên miền trên trình duyệt. Đóng tab hay tắt máy bật lại dữ liệu vẫn còn nguyên. Tuy nhiên nó **chỉ lưu được chuỗi**.

Một lỗi rất quen của người mới là ném thẳng object vào `setItem`:

```js
const record = { player: "Aki", score: 250 };
localStorage.setItem("record", record);
console.log(localStorage.getItem("record")); // "[object Object]" -> mất sạch dữ liệu!
```

Cách đúng là luôn đi qua `JSON.stringify` lúc ghi và `JSON.parse` lúc đọc:

```js
const STORAGE_KEY = "mini_game_high_scores";

function loadHighScores() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveScore(name, score) {
  const scores = loadHighScores();
  const nextTop5 = [...scores, { name, score }]
    .toSorted((a, b) => b.score - a.score)
    .slice(0, 5);

  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextTop5));
  return nextTop5;
}

saveScore("Aki", 250);
saveScore("Mira", 410);
console.log(loadHighScores());
// [ { name: 'Mira', score: 410 }, { name: 'Aki', score: 250 } ]
```

Hàm `loadHighScores` ở trên xử lý trọn vẹn cả hai tình huống khó chịu: lần đầu người dùng vào trang (`getItem` trả về `null`) và trường hợp dữ liệu cũ trong trình duyệt vô tình bị hỏng JSON.

## Đừng dùng `JSON.parse(JSON.stringify(...))` để clone object nữa

Trước đây trên mạng hay truyền nhau mẹo dùng `JSON.parse(JSON.stringify(obj))` để copy sâu (deep clone) một object. Nhưng cách đó làm mất `Date`, `Map`, `Set`, `undefined` và lỗi nếu object có tham chiếu vòng.

Trong JavaScript hiện đại (trình duyệt hiện nay và Node 17+), anh em dùng thẳng hàm tích hợp **`structuredClone()`** vừa nhanh vừa giữ nguyên kiểu dữ liệu:

```js
const template = { name: "Slime", stats: { hp: 30, atk: 5 }, createdAt: new Date() };
const copy = structuredClone(template);
copy.stats.hp = 10;

console.log(template.stats.hp); // vẫn là 30
console.log(copy.createdAt instanceof Date); // true
```

## Giới hạn cần nhớ về `localStorage`

- Dung lượng khá nhỏ (thường tầm 5MB mỗi origin), hợp với cài đặt giao diện, bản nháp form, save game nhẹ; dữ liệu lớn hoặc nhị phân thì dùng IndexedDB hoặc lưu trên server.
- Bất kỳ script nào chạy trên trang đều đọc được `localStorage`, nên tuyệt đối không lưu mật khẩu hay thông tin nhạy cảm vào đây.
- Người dùng xóa cache trình duyệt hoặc mở tab ẩn danh xong đóng lại là dữ liệu sẽ mất.

Lưu trữ cục bộ xong rồi, bước tiếp theo là cách tải file JSON và gọi API từ server mà không làm treo trang web. Anh em chuyển sang trang [Async await](/docs/javascript/async-await) nhé.
