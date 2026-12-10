---
title: "Thao tác DOM trong JavaScript"
description: "Cách JavaScript đọc và cập nhật giao diện trang web qua DOM: querySelector, textContent, classList, thuộc tính dataset, createElement và vẽ lại danh sách với replaceChildren."
section: "Trình duyệt"
order: 17
tags: ["javascript", "DOM", "querySelector", "classList", "createElement", "dataset"]
---

Tới đây anh em đã quen xử lý dữ liệu trong console rồi, giờ là lúc chạm tay vào giao diện người dùng thật trên trình duyệt. Khi tải một file HTML, trình duyệt dựng lên một cây object gọi là **DOM (Document Object Model)**. Mỗi thẻ HTML (`<p>`, `<button>`, `<ul>`...) tương ứng với một object trong cây đó; JavaScript chỉ cần sửa object là màn hình tự cập nhật ngay lập tức.

Lưu ý nhỏ là mọi ví dụ bên dưới chạy trên trình duyệt nhé, vì môi trường Node.js không có sẵn `document`.

## Mẫu HTML cho các ví dụ

```html
<section id="hud" data-role="player-panel">
  <p>Máu: <span id="hp">100</span></p>
  <p>Điểm: <span class="score">0</span></p>
  <div id="hp-bar" class="bar"></div>
  <ul id="inventory"></ul>
</section>
<script src="app.js" defer></script>
```

Thuộc tính `defer` trên thẻ `<script>` giúp trình duyệt tải script song song và chỉ chạy sau khi dựng xong DOM (chi tiết xem lại ở trang [Chạy JavaScript](/docs/javascript/chay-javascript)). Nhờ vậy anh em không còn lo lỗi tìm thẻ lúc HTML chưa kịp tải xong nữa.

## Chọn phần tử bằng `querySelector` và `querySelectorAll`

`document.querySelector` nhận đúng cú pháp CSS selector và trả về phần tử **đầu tiên** khớp:

```js
const hpText = document.querySelector("#hp");       // tìm theo id
const scoreText = document.querySelector(".score"); // tìm theo class
const firstP = document.querySelector("p");         // tìm theo tên thẻ
```

Muốn lấy toàn bộ các thẻ khớp thì dùng `querySelectorAll`. Kết quả là một `NodeList` duyệt được thẳng bằng `for...of`:

```js
const labels = document.querySelectorAll("#hud p");
for (const p of labels) {
  console.log(p.textContent);
}
```

Khi `querySelector` không tìm thấy thẻ nào (hay gặp nhất là gõ thiếu dấu `#` hoặc `.`, kiểu `querySelector("hp")`), nó trả về `null`. Dòng sau mà gán `hpText.textContent = 80` sẽ văng ngay `TypeError: Cannot set properties of null`. Gặp lỗi này cứ kiểm tra lại selector và thuộc tính `defer` trước tiên nhé.

## Đổi nội dung chữ bằng `textContent`

```js
let hp = 100;
const hpText = document.querySelector("#hp");

hp -= 25;
hpText.textContent = String(hp);
// Giao diện hiển thị: Máu: 75
```

Anh em nên tìm các phần tử hay cập nhật một lần lúc khởi tạo rồi lưu vào biến `const`, thay vì mỗi frame hoặc mỗi lần bấm nút lại gọi `document.querySelector` lại từ đầu.

Về mặt bảo mật, luôn ưu tiên `textContent` thay cho `innerHTML` khi hiển thị dữ liệu từ người dùng hoặc API. `textContent` chỉ chèn chữ thuần, nên lỡ có ai đặt tên chứa thẻ `<script>` thì trình duyệt cũng chỉ in ra như văn bản bình thường (xem thêm ở trang [Output](/docs/javascript/output)).

## Bật tắt giao diện qua `classList` và `dataset`

Thay vì viết hàng loạt dòng `element.style.color = ...`, `element.style.border = ...` rải rác trong JS, cách làm sạch hơn nhiều là định nghĩa sẵn trạng thái bên CSS rồi dùng `classList` để bật tắt:

```css
.bar { height: 12px; background: #22c55e; transition: width 0.2s; }
.bar.low { background: #ef4444; }
```

```js
const hpBar = document.querySelector("#hp-bar");

hpBar.classList.add("low");
hpBar.classList.remove("low");
hpBar.classList.toggle("low", hp < 30); // true thì thêm, false thì gỡ
```

Tham số thứ hai của `classList.toggle(className, condition)` cực kỳ tiện cho mấy thanh trạng thái hoặc badge cảnh báo trên dashboard: không cần viết `if / else` để `add` và `remove` riêng nữa. Chỉ những giá trị biến thiên liên tục như độ rộng thanh máu (chẳng hạn gán `hpBar.style.width` theo phần trăm máu) mới nên chỉnh qua `style`.

Ngoài ra, khi cần gắn thêm metadata (như ID bản ghi, mã vật phẩm, trạng thái) lên thẻ HTML, dùng thuộc tính `data-*` và đọc qua `dataset`:

```js
const hud = document.querySelector("#hud");
console.log(hud.dataset.role); // "player-panel"
hud.dataset.status = "active"; // tự thêm data-status="active" lên thẻ
```

## Tạo mới, xóa và vẽ lại danh sách

Để thêm một phần tử mới vào trang, anh em tạo thẻ bằng `document.createElement`, gắn chữ hoặc class, rồi chèn vào thẻ cha bằng `append`:

```js
const inventoryList = document.querySelector("#inventory");

function renderInventory(items) {
  const fragment = document.createDocumentFragment();

  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item.name;
    li.dataset.itemId = item.id;
    fragment.append(li);
  }

  inventoryList.replaceChildren(fragment);
}

renderInventory([
  { id: "sw-01", name: "Kiếm gỗ" },
  { id: "pt-02", name: "Bình máu nhỏ" },
]);
```

Ở đoạn trên có hai kỹ thuật rất đáng dùng cho web app thực tế:

- Gom các thẻ con mới vào `DocumentFragment` rồi gắn một lần, tránh làm trình duyệt tính toán lại layout nhiều lượt.
- Gọi `inventoryList.replaceChildren(fragment)` vừa dọn sạch con cũ vừa thay toàn bộ con mới chỉ trong một dòng. (Muốn xóa sạch một phần tử đơn lẻ thì gọi `element.remove()`.)

Giữ dữ liệu nguồn trong [mảng](/docs/javascript/mang) và coi DOM chỉ là bản hiển thị của mảng đó sẽ giúp code ít bug hơn hẳn.

## Thực hành ngắn

Dựa vào đoạn HTML ở đầu trang, viết hàm `updateHp(value)` kẹp `value` trong khoảng `0..100`, cập nhật chữ trong `#hp`, đổi chiều rộng `#hp-bar` theo phần trăm, và tự bật class `low` khi máu dưới `30`.

<details>
<summary>Xem lời giải tham khảo</summary>

```js
const hpText = document.querySelector("#hp");
const hpBar = document.querySelector("#hp-bar");

function updateHp(value) {
  const clamped = Math.max(0, Math.min(100, value));
  hpText.textContent = String(clamped);
  hpBar.style.width = `${clamped}%`;
  hpBar.classList.toggle("low", clamped < 30);
}

updateHp(20);
```

</details>
