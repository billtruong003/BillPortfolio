---
title: "Async/Await và Fetch API trong JavaScript"
description: "Hiểu Promise, viết code bất đồng bộ dễ đọc với async/await, gọi API bằng fetch, kiểm tra response.ok, xử lý lỗi try/catch/finally và chạy song song với Promise.all."
section: "Dữ liệu"
order: 20
tags: ["javascript", "async", "await", "Promise", "fetch", "Promise.all"]
---

Gần như ai mới đụng tới gọi API trong JavaScript cũng từng gõ một đoạn code kiểu này rồi ngẩn người nhìn console:

```js
const result = fetch("/api/level1.json");
console.log(result); // Promise { <pending> }
```

Tại sao `result` không phải là dữ liệu JSON? Vì tải file qua mạng mất thời gian (vài chục mili-giây tới vài giây). JavaScript chạy trên một luồng chính duy nhất; nếu nó đứng im chờ mạng phản hồi thì cả trang web sẽ đơ cứng, không cuộn được, không bấm được nút nào. Thay vào đó, `fetch` trả ngay về một **Promise**, giống như tờ giấy hẹn "cứ làm việc khác đi, khi nào dữ liệu về mình báo".

## Hiểu nhanh về Promise

Một Promise luôn nằm ở một trong ba trạng thái:

- **pending**: đang chờ kết quả.
- **fulfilled**: hoàn thành và có giá trị trả về.
- **rejected**: thất bại (mất mạng, timeout, ném lỗi...).

Trong công việc hàng ngày anh em chủ yếu nhận Promise từ các hàm có sẵn như `fetch`, ít khi phải tự tạo. Tuy nhiên tự viết một hàm `sleep` nhỏ giúp thấy rõ cơ chế bên trong:

```js
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
```

## Viết code chờ đợi mạch lạc với `async` và `await`

Đặt `await` trước một Promise có nghĩa là tạm dừng riêng hàm hiện tại ở dòng đó cho tới khi Promise có kết quả, còn các phần khác của trang web vẫn chạy mượt mà:

```js
async function countdown() {
  console.log("3");
  await wait(1000);
  console.log("2");
  await wait(1000);
  console.log("1");
  await wait(1000);
  console.log("Bắt đầu!");
}

countdown();
console.log("Đang nạp tài nguyên nền...");
// Thứ tự in ra:
// 3
// Đang nạp tài nguyên nền...
// 2
// 1
// Bắt đầu!
```

Nhìn thứ tự in là thấy ngay điểm hay của bất đồng bộ: `countdown` gặp `await` đầu tiên thì nhường luồng để dòng `"Đang nạp tài nguyên nền..."` chạy trước.

Hai quy tắc cần nhớ:

- `await` chỉ dùng được bên trong hàm có từ khóa `async`, hoặc ở cấp ngoài cùng của một ES Module (`<script type="module">`).
- Một hàm `async` **luôn luôn** trả về một Promise, kể cả khi bạn `return 42`.

## Tải dữ liệu bằng `fetch` và bắt lỗi với `try / catch / finally`

Giả sử dự án có file `level1.json` (hoặc một API endpoint) trả về cấu hình màn chơi:

```json
{ "name": "Rừng tối", "enemies": ["Slime", "Goblin"], "timeLimit": 90 }
```

Cách viết chuẩn thực chiến luôn kèm kiểm tra `response.ok` và dọn trạng thái loading trong `finally`:

```js
async function loadLevel(url) {
  let isLoading = true;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Lỗi HTTP ${response.status} khi tải ${url}`);
    }
    return await response.json();
  } catch (error) {
    console.error("Không tải được màn chơi:", error.message);
    return null;
  } finally {
    isLoading = false; // luôn chạy dù thành công hay lỗi, rất hợp để tắt spinner
  }
}
```

Có hai chi tiết cực quan trọng ở đoạn code trên mà người mới rất hay bỏ sót:

1. **Phải `await` hai lần:** lần đầu chờ server trả phần header (`fetch`), lần hai chờ đọc xong thân dữ liệu và giải mã [JSON](/docs/javascript/json) (`response.json()`).
2. **`fetch` không coi mã 404 hay 500 là lỗi mạng:** với `fetch`, chỉ khi rớt mạng hoặc bị chặn CORS thì Promise mới `rejected`. Server trả về 404 vẫn tính là có phản hồi, nên anh em bắt buộc kiểm tra `if (!response.ok)` và tự `throw` lỗi.

Lưu ý môi trường chạy: nếu mở trực tiếp file `index.html` bằng cách nhấp đúp (địa chỉ `file://`), trình duyệt sẽ chặn `fetch` vì lý do bảo mật. Hãy chạy qua local server như tiện ích Live Server trong VS Code, Vite, hoặc gõ `npx serve` trong terminal.

## Chạy song song nhiều yêu cầu bằng `Promise.all`

Khi tải một trang dashboard cần gọi cả thông tin người dùng lẫn danh sách thông báo, nếu viết hai dòng `await` nối tiếp nhau thì tổng thời gian chờ bị cộng dồn một cách lãng phí:

```js
// Chậm: chờ xong user mới bắt đầu tải notifications
const user = await fetchJson("/api/user");
const notifications = await fetchJson("/api/notifications");

// Nhanh: gửi cả hai cùng lúc, chờ cả hai xong
const [userData, notifData] = await Promise.all([
  fetchJson("/api/user"),
  fetchJson("/api/notifications"),
]);
```

Nếu hai yêu cầu độc lập nhau, `Promise.all` giúp giảm thời gian tải xuống gần một nửa. Trường hợp anh em muốn lấy kết quả của các yêu cầu thành công ngay cả khi một yêu cầu trong nhóm bị lỗi, hãy đổi sang `Promise.allSettled`.

## Thử viết nhanh

Viết hàm `async function loadConfig()` tải file `config.json` (có dạng `{ "startHp": 100 }`). Nếu tải được thì trả về `config.startHp`, còn nếu file không tồn tại (404) hoặc lỗi mạng thì in cảnh báo và trả về giá trị mặc định `50`.

<details>
<summary>Xem đáp án gợi ý</summary>

```js
async function loadConfig() {
  try {
    const response = await fetch("config.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const config = await response.json();
    return config.startHp ?? 50;
  } catch (error) {
    console.warn("Dùng cấu hình mặc định vì:", error.message);
    return 50;
  }
}

loadConfig().then((hp) => console.log(`Bắt đầu với ${hp} máu`));
```

</details>
