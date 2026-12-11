---
title: "Interface và Type cho Object trong TypeScript"
description: "Cách dùng interface và type mô tả cấu trúc object trong TypeScript: thuộc tính optional (?), readonly, kế thừa extends, mảng object và cách chọn giữa interface với type."
section: "TypeScript"
order: 24
tags: ["typescript", "interface", "type", "optional", "readonly", "extends"]
---

Kiểu đơn lẻ như `number` hay `string` mới chỉ là bước khởi động. Trong dự án web hay game tool thực tế, gần như toàn bộ dữ liệu đi qua hàm và API đều là **object**: thông tin người dùng, chi tiết đơn hàng, chỉ số nhân vật hay cấu hình một màn chơi. `interface` là bản hợp đồng mô tả chính xác hình dạng của những object đó để TypeScript kiểm tra ở mọi nơi chúng xuất hiện.

## Định nghĩa `interface` và dùng cho tham số hàm

Trong JavaScript, chỉ cần gõ nhầm `hero.hP` thay vì `hero.hp` là nhận về `undefined` âm thầm rồi phép tính phía sau ra `NaN`. Với `interface`, sai một chữ cái là editor báo ngay:

```ts
interface Hero {
  name: string;
  hp: number;
  level: number;
}

const aki: Hero = {
  name: "Aki",
  hp: 100,
  level: 3,
};

function takeDamage(hero: Hero, amount: number): void {
  hero.hp = Math.max(0, hero.hp - amount);
  console.log(`${hero.name} còn ${hero.hp} máu`);
}

takeDamage(aki, 30); // Aki còn 70 máu
```

Tên interface thường viết theo quy ước `PascalCase` (`Hero`, `OrderItem`, `ApiResponse`). Chỉ cần gõ `hero.` bên trong hàm `takeDamage`, VS Code sẽ bung đầy đủ danh sách trường `name`, `hp`, `level`. Nếu object khởi tạo thiếu một trường bắt buộc (ví dụ thiếu `level`) hoặc gõ dư một trường không tồn tại trong `Hero`, `tsc` chặn ngay lập tức.

## Thuộc tính tùy chọn (`?`) và `readonly`

Không phải trường nào cũng luôn có mặt. Nhân vật mới tạo có thể chưa trang bị vũ khí, hoặc một đơn hàng chưa có ghi chú giao hàng. Thêm dấu `?` sau tên thuộc tính để đánh dấu nó là tùy chọn (optional):

```ts
interface Order {
  readonly id: string;
  customerName: string;
  total: number;
  note?: string;
}

const order: Order = {
  id: "ORD-2026-01",
  customerName: "Minh",
  total: 450000,
};

// order.id = "ORD-999"; // Error TS2540: Cannot assign to 'id' because it is a read-only property.
```

Hai chi tiết quan trọng khi dùng `?` và `readonly`:

- **`readonly`** ngăn mọi thao tác gán đè sau khi object đã tạo (cực hữu ích cho `id`, `createdAt`, mã cấu hình cố định).
- Thuộc tính optional `note?: string` có kiểu thực tế là `string | undefined`, nên khi dùng anh em luôn xử lý nhánh vắng mặt bằng `if` hoặc toán tử `??`:

```ts
function getOrderNote(order: Order): string {
  return order.note?.trim() || "Không có ghi chú";
}
```

Đừng lạm dụng dấu `?` lên mọi thuộc tính chỉ để đỡ bị báo lỗi thiếu trường. Làm vậy chẳng những mất cảnh báo lúc quên điền dữ liệu quan trọng, mà còn khiến mọi chỗ đọc object đều phải kiểm tra `undefined` rất rườm rà.

## Kết hợp mảng, lồng nhau và kế thừa với `extends`

Các interface ghép với nhau rất tự nhiên, tạo ra cấu trúc dữ liệu rõ ràng cho cả dự án:

```ts
interface Entity {
  readonly id: string;
  name: string;
  hp: number;
}

interface Stats {
  attack: number;
  defense: number;
}

interface Enemy extends Entity {
  stats: Stats;
  drops: string[];
}

const wave: Enemy[] = [
  {
    id: "en-1",
    name: "Slime",
    hp: 30,
    stats: { attack: 4, defense: 1 },
    drops: ["gel"],
  },
  {
    id: "en-2",
    name: "Goblin",
    hp: 50,
    stats: { attack: 8, defense: 3 },
    drops: ["coin", "dagger"],
  },
];

const aliveNames = wave
  .filter((enemy) => enemy.hp > 0)
  .map((enemy) => enemy.name);
console.log(aliveNames); // [ 'Slime', 'Goblin' ]
```

Nhờ `extends Entity`, `Enemy` tự động có đủ `id`, `name`, `hp` mà không cần chép lại, sau này tạo thêm `Npc extends Entity` hay `Boss extends Enemy` cũng rất sạch.

## Nên chọn `interface` hay `type`?

Từ khóa `type` hoàn toàn mô tả được object giống như `interface`:

```ts
type Product = {
  readonly id: string;
  name: string;
  price: number;
};
```

Điểm khác biệt chính anh em cần nhớ:

| Tiêu chí | `interface` | `type` |
| --- | --- | --- |
| Mô tả hình dạng object | Rất hợp, hỗ trợ `extends` rõ ràng | Làm được tương đương |
| Union / Literal (`"easy" \| "hard"`, `string \| null`) | Không làm được | Bắt buộc dùng `type` |
| Tổ hợp kiểu tiện ích (`Partial<T>`, `Pick<T, ...>`) | Không viết trực tiếp | Rất tự nhiên với `type` |

Ví dụ một chút nâng cao anh em sẽ sớm gặp trong các dự án TypeScript 5: dùng `Partial<Hero>` khi viết hàm cập nhật một phần dữ liệu thay vì phải gửi lại cả object đầy đủ:

```ts
type HeroPatch = Partial<Hero>;

function updateHero(hero: Hero, patch: HeroPatch): Hero {
  return { ...hero, ...patch };
}

const leveledUp = updateHero(aki, { level: 4 });
```

Quy ước thực chiến dễ nhớ nhất: dùng **`interface`** cho các mô hình dữ liệu dạng object (`User`, `Order`, `Hero`, `Enemy`), dùng **`type`** cho union, literal và các kiểu dẫn xuất (`OrderStatus`, `HeroPatch`). Quan trọng hơn cả là cả dự án giữ một phong cách nhất quán.

Tới đây anh em đã đi trọn lộ trình từ cú pháp JavaScript cơ bản, thao tác DOM, bất đồng bộ `async/await`, ES Module cho tới nền tảng TypeScript 5. Bước tiếp theo tốt nhất không phải là đọc thêm lý thuyết nữa, mà hãy mở editor lên dựng một dự án nhỏ (một bảng theo dõi chi tiêu, một mini game trình duyệt hay một tool quản lý cấu hình) bằng TypeScript để mọi mảnh ghép này thực sự dính vào tay nhé.
