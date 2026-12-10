---
title: "Object trong JavaScript: thuộc tính, optional chaining và method"
description: "Cách tạo và thao tác với object trong JavaScript hiện đại: dấu chấm vs ngoặc vuông, optional chaining ?., Object.hasOwn, Object.entries, method và destructuring."
section: "Collection"
order: 11
tags: ["object javascript", "thuộc tính", "optional chaining", "destructuring"]
---

Mảng rất hợp để lưu một danh sách các mục cùng loại theo thứ tự. Nhưng khi muốn mô tả một thực thể có nhiều thông tin khác nhau như một tài khoản người dùng (tên, email, vai trò, trạng thái kích hoạt) hay một nhân vật game (tên, máu, cấp độ), gom tất cả thành từng cặp **tên - giá trị** bên trong một **object** sẽ mạch lạc hơn rất nhiều.

## Tạo object

Object được bọc bởi cặp ngoặc nhọn `{ }`, bên trong liệt kê các cặp `key: value` ngăn cách bởi dấu phẩy:

```js
const player = {
  name: "Aki",
  hp: 100,
  level: 3,
  isOnline: true,
};

console.log(player);
```

Mỗi cặp gọi là một **thuộc tính (property)**, trong đó `name` là khóa (key) và `"Aki"` là giá trị (value). Gom lại thế này giúp bạn tạo bao nhiêu người dùng hay bao nhiêu món hàng cũng không bị loạn biến `player1Hp`, `player2Hp`.

## Đọc và sửa: dấu chấm `.` hay ngoặc vuông `[]`?

Trong đa số trường hợp bạn đã biết chắc tên thuộc tính lúc gõ code, hãy dùng **dấu chấm** cho ngắn gọn:

```js
console.log(player.name); // "Aki"

player.hp -= 20;
player.level += 1;
console.log(player.hp, player.level); // 80 4
```

Dù `player` khai báo bằng `const`, bạn vẫn thay đổi từng thuộc tính bên trong nó bình thường (chỉ không được gán `player = {}`).

Còn khi **tên thuộc tính nằm động bên trong một biến**, hoặc khóa có chứa dấu gạch ngang hay khoảng trắng (như `"dark-mode"`), bắt buộc phải dùng **ngoặc vuông**:

```js
const stats = { str: 5, agi: 3, int: 7 };
const selectedStat = "agi";

console.log(stats.selectedStat);  // undefined (tìm key tên thật là "selectedStat")
console.log(stats[selectedStat]); // 3 (lấy giá trị "agi" rồi mới tra cứu)

stats[selectedStat] += 1;
console.log(stats.agi); // 4
```

## Đọc an toàn với Optional Chaining `?.`

Dữ liệu lấy từ API hoặc hồ sơ chưa điền đầy đủ rất hay bị thiếu nhánh con. Nếu bạn viết `user.profile.avatar` trong khi `profile` chưa tồn tại (`undefined`), toàn bộ script sẽ dừng đột ngột với lỗi `TypeError: Cannot read properties of undefined`.

Toán tử **`?.`** (optional chaining) giải quyết chuyện này gọn ơ: nếu vế trước là `null` hoặc `undefined`, biểu thức dừng lại và trả về `undefined` thay vì làm sập trang. Kết hợp thêm `??` để gắn giá trị mặc định là chuẩn bài JS hiện đại:

```js
const user = { name: "Aki" };

const avatarUrl = user.profile?.avatar ?? "/images/default-avatar.png";
console.log(avatarUrl); // "/images/default-avatar.png"
```

## Thêm, xóa và kiểm tra thuộc tính tồn tại

Gán vào một key chưa có sẽ tự động thêm thuộc tính mới; muốn xóa hẳn key khỏi object thì dùng `delete`:

```js
const item = { name: "Tai nghe", price: 500 };
item.inStock = true;
delete item.price;

console.log("inStock" in item);             // true
console.log(Object.hasOwn(item, "price"));  // false
```

`Object.hasOwn(obj, key)` (chuẩn ES2022) là cách kiểm tra thuộc tính riêng của object an toàn và hiện đại nhất hiện nay.

## Object lồng nhau và Method

Giá trị của một thuộc tính có thể là bất cứ thứ gì: mảng, object khác, thậm chí là một [hàm](/docs/javascript/ham). Khi hàm nằm trong object, nó được gọi là **method** và dùng từ khóa `this` để trỏ tới chính object đang gọi nó:

```js
const character = {
  name: "Goblin",
  stats: { hp: 30, attack: 8 },
  drops: ["vàng", "bình máu"],
  takeDamage(amount) {
    this.stats.hp = Math.max(0, this.stats.hp - amount);
    console.log(`${this.name} còn ${this.stats.hp} máu`);
  },
};

character.takeDamage(12); // Goblin còn 18 máu
character.takeDamage(50); // Goblin còn 0 máu (Math.max giữ máu không xuống số âm)
console.log(character.drops[0]); // "vàng"
```

## Rút trích nhanh và duyệt qua object

Trong dự án thực tế, bạn sẽ thấy hai kỹ thuật này xuất hiện liên tục:

**Destructuring** giúp bóc nhiều thuộc tính ra thành biến độc lập trên cùng một dòng:

```js
const { name, level } = player;
console.log(`${name} đang ở cấp ${level}`); // Aki đang ở cấp 4
```

**`Object.keys`, `Object.values`, `Object.entries`** chuyển object thành mảng để bạn dễ đếm hoặc kết hợp với `map`, `filter` hay vòng lặp `for...of`:

```js
const config = { theme: "dark", fontSize: 16 };
console.log(Object.keys(config));    // [ 'theme', 'fontSize' ]
console.log(Object.values(config));  // [ 'dark', 16 ]
console.log(Object.entries(config)); // [ ['theme', 'dark'], ['fontSize', 16] ]
```

Nếu muốn chuyển đổi object sang dạng văn bản để lưu vào `localStorage` hoặc gửi qua mạng, anh em có thể đánh dấu sẵn trang [JSON](/docs/javascript/json). Còn bây giờ, mình bước sang nhóm điều khiển luồng với bài [If else trong JavaScript](/docs/javascript/if-else) nha.
