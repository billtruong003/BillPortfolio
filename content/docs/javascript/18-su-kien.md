---
title: "Xử lý sự kiện trong JavaScript"
description: "Cách bắt sự kiện trong JavaScript với addEventListener: click, form submit, bàn phím keydown, event delegation cho danh sách động và gỡ listener gọn bằng AbortController."
section: "Trình duyệt"
order: 18
tags: ["javascript", "sự kiện", "addEventListener", "event delegation", "keydown", "AbortController"]
---

DOM giúp trang web hiện ra nội dung, còn **sự kiện (event)** mới là thứ biến trang web từ một tấm áp phích tĩnh thành ứng dụng hoặc mini game có tương tác thật. Người dùng bấm nút, gửi form, gõ phím hay chọn dòng trong bảng, mọi thứ đều phát ra sự kiện để JavaScript lắng nghe và phản hồi.

## Lắng nghe bằng `addEventListener`

```html
<p>Điểm: <span id="score">0</span></p>
<button id="attack-btn">Tấn công</button>
```

```js
const attackBtn = document.querySelector("#attack-btn");
const scoreText = document.querySelector("#score");
let score = 0;

function handleAttack() {
  score += 10;
  scoreText.textContent = String(score);
}

attackBtn.addEventListener("click", handleAttack);
```

`addEventListener` nhận tên sự kiện (`"click"`) và **tham chiếu tới một hàm** (event handler). Trình duyệt giữ hàm đó lại và chỉ gọi mỗi khi nút được bấm.

Nhớ kỹ một chi tiết rất dễ nhầm: truyền `handleAttack`, **không** viết `handleAttack()`. Nếu có thêm dấu ngoặc tròn, hàm sẽ chạy ngay lập tức lúc trang vừa tải rồi truyền giá trị trả về (`undefined`) vào `addEventListener`, kết quả là bấm nút không thấy phản ứng gì.

## Object `event` và form `submit`

Khi sự kiện xảy ra, trình duyệt tự truyền một object `event` vào handler chứa toàn bộ ngữ cảnh (phần tử nào vừa bị bấm, phím nào vừa nhấn, tọa độ chuột ở đâu...).

Với form trên web hay dashboard, luôn lắng nghe sự kiện `submit` trên thẻ `<form>` thay vì `click` trên nút gửi (để người dùng nhấn phím Enter trong ô nhập cũng chạy), và gọi `event.preventDefault()` để chặn trình duyệt reload cả trang:

```js
const searchForm = document.querySelector("#search-form");

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const keyword = new FormData(event.currentTarget).get("q");
  console.log("Đang tìm:", keyword);
});
```

Trong đó `event.currentTarget` luôn là phần tử mà bạn gắn listener (`searchForm`), còn `event.target` là phần tử sâu nhất bên trong nhận cú click thực tế.

## Sự kiện bàn phím với `keydown`

Khi làm game web hoặc thêm phím tắt cho dashboard, anh em thường gắn `keydown` lên `document`:

```js
document.addEventListener("keydown", (event) => {
  if (event.repeat) return; // bỏ qua khi người chơi giữ lì phím

  switch (event.code) {
    case "KeyA":
    case "ArrowLeft":
      console.log("Sang trái");
      break;
    case "KeyD":
    case "ArrowRight":
      console.log("Sang phải");
      break;
    case "Space":
      event.preventDefault(); // chặn trang tự cuộn xuống
      handleAttack();
      break;
  }
});
```

Kinh nghiệm thực chiến khi xử lý bàn phím game hoặc phím tắt: dùng `event.code` thay vì `event.key` nếu anh em muốn bám theo **vị trí vật lý của phím**. Lý do là khi người dùng bật Caps Lock, giữ Shift hoặc bật bộ gõ tiếng Việt (Unikey), `event.key` có thể ra `"A"`, `"ă"` thay vì `"a"`, trong khi `event.code` vẫn luôn ổn định là `"KeyA"`. Ngược lại, nếu cần đúng ký tự người dùng đang gõ thì dùng `event.key`.

## Event delegation: một listener cho cả danh sách động

Giả sử anh em có một bảng đơn hàng hoặc danh sách kho đồ có 50 nút "Xóa", lại còn thêm bớt dòng liên tục. Đừng chạy vòng lặp gắn 50 listener lên từng nút. Thay vào đó, gắn **một** listener duy nhất lên thẻ cha và dùng `.closest()` để kiểm tra nút vừa được bấm:

```js
const taskList = document.querySelector("#task-list");

taskList.addEventListener("click", (event) => {
  const deleteBtn = event.target.closest("button[data-action='delete']");
  if (!deleteBtn) return;

  const row = deleteBtn.closest("li");
  console.log("Xóa mục:", row.dataset.id);
  row.remove();
});
```

Kỹ thuật này gọi là **event delegation** (nhờ cơ chế event bubbling, sự kiện nổi từ phần tử con lên phần tử cha). Nó tốn cực ít bộ nhớ và tự động chạy luôn với các dòng mới được tạo thêm sau này bằng `createElement`.

## Gỡ listener gọn gàng: `{ once: true }` và `AbortController`

Khi nút chỉ nên chạy đúng một lần (như nút "Nhận thưởng"), anh em khỏi cần gỡ thủ công, chỉ cần thêm option `{ once: true }`:

```js
claimBtn.addEventListener("click", claimReward, { once: true });
```

Nếu một màn chơi hoặc một hộp thoại (modal) gắn 4, 5 listener khác nhau và cần dọn sạch tất cả cùng lúc khi đóng (tránh rò rỉ bộ nhớ), cách truyền thống phải gọi `removeEventListener` cho từng hàm có tên riêng. Trong JS hiện đại, `AbortController` giải quyết gọn trong một nốt nhạc:

```js
const controller = new AbortController();
const { signal } = controller;

attackBtn.addEventListener("click", handleAttack, { signal });
document.addEventListener("keydown", handleShortcut, { signal });

// Khi game over hoặc đóng modal: gỡ toàn bộ listener dùng chung signal này
function cleanup() {
  controller.abort();
}
```

## Vài bẫy sự kiện nên rà nhanh khi debug

- **Nút bấm im re:** kiểm tra xem có lỡ gọi `fn()` thay vì truyền `fn` lúc đăng ký hay không.
- **Form bấm gửi là trắng trang / reload:** quên gọi `event.preventDefault()`.
- **Gỡ bằng `removeEventListener` không ăn:** do lúc gắn dùng arrow function ẩn danh `() => {}`; hai arrow function viết giống nhau vẫn là hai tham chiếu khác nhau. Hãy tách thành hàm có tên hoặc dùng `AbortController`.

Khi ứng dụng đã nhận tương tác mượt rồi, bước tiếp theo là lưu trạng thái lại để reload trang không bị mất sạch dữ liệu. Anh em xem tiếp ở trang [JSON và localStorage](/docs/javascript/json) nha.
