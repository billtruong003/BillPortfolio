---
title: "Kiểu dữ liệu và suy luận kiểu trong TypeScript"
description: "Cách dùng kiểu dữ liệu trong TypeScript 5: kiểu cơ bản, suy luận kiểu (type inference), kiểu hàm và mảng, union type, thu hẹp kiểu, literal union và lý do tránh any."
section: "TypeScript"
order: 23
tags: ["typescript", "type inference", "union type", "unknown", "kiểu dữ liệu"]
---

Nhiều bạn mới sang TypeScript thường bị ngợp vì nghĩ dòng nào cũng phải gắn `: number`, `: string` chi chít. Tin vui là TypeScript thông minh hơn thế nhiều: nó tự suy luận được phần lớn kiểu dữ liệu từ giá trị bạn gán, anh em chỉ cần ghi rõ ở những chỗ nó không thể tự đoán mà thôi.

## Kiểu cơ bản và suy luận kiểu (Type Inference)

Cú pháp ghi kiểu tường minh là dấu hai chấm ngay sau tên biến:

```ts
let hp: number = 100;
let playerName: string = "Aki";
let isOnline: boolean = true;
```

Tuy nhiên khi bạn đã gán giá trị khởi tạo rõ ràng ngay trên cùng một dòng, bỏ phần `: number`, `: string` đi kết quả vẫn an toàn y hệt:

```ts
let hp = 100;           // TypeScript tự hiểu là number
let playerName = "Aki"; // TypeScript tự hiểu là string

hp = "nhiều";
// Error TS2322: Type 'string' is not assignable to type 'number'.
```

Riêng với `const`, TypeScript còn suy luận hẹp tới tận **giá trị cụ thể** (literal type):

```ts
const role = "admin"; // kiểu là "admin", không phải string chung chung
```

Quy tắc thực tế để code TypeScript vừa sạch vừa chặt:

- **Biến có sẵn giá trị ban đầu:** để TypeScript tự suy luận.
- **Tham số hàm:** luôn khai báo kiểu (vì hàm có thể bị gọi từ nhiều nơi).
- **Kiểu trả về của hàm:** nên ghi với các hàm logic quan trọng hoặc hàm export ra ngoài, giúp bắt ngay lỗi quên `return` hoặc trả nhầm nhánh.

## Kiểu cho hàm và mảng

```ts
function calcDiscount(price: number, percent = 10): number {
  return Math.round(price * (1 - percent / 100));
}

calcDiscount(200000);      // hợp lệ, percent tự suy luận là number
calcDiscount(200000, 15);  // hợp lệ
// calcDiscount(200000, 15, 1); // Error TS2554: Expected 1-2 arguments, but got 3.

const formatTag = (label: string): string => `#${label.toLowerCase()}`;
```

Với mảng, thêm `[]` sau kiểu phần tử. Mảng đã có dữ liệu sẵn sẽ tự suy luận, còn **mảng rỗng** thì anh em nhớ ghi kiểu tường minh ngay lúc khai báo:

```ts
const scores = [120, 45, 300]; // tự suy luận: number[]
const selectedIds: string[] = [];

selectedIds.push("ord-01"); // hợp lệ
// selectedIds.push(101);   // Error TS2345: number không gán được cho string
```

Khi dùng `map`, `filter`, `find` trên mảng có kiểu, TypeScript tự biết luôn kiểu của phần tử bên trong callback nên anh em không cần ghi lại kiểu cho tham số `(s)`:

```ts
const doubled = scores.map((s) => s * 2); // tự suy luận là number[]
```

## Union type và thu hẹp kiểu (Type Narrowing)

Trong ứng dụng thực tế, rất nhiều biến có thể mang một trong vài kiểu, phổ biến nhất là "có giá trị hoặc `null`" (ví dụ mục tiêu đang chọn trên bản đồ, hoặc người dùng đang đăng nhập). Ta nối các kiểu bằng dấu `|`:

```ts
let selectedTarget: string | null = null;
selectedTarget = "Goblin";
```

Sức mạnh thật sự của union type nằm ở chỗ TypeScript **ép bạn phải kiểm tra** trường hợp `null` trước khi gọi method của `string`:

```ts
function formatTarget(target: string | null): string {
  // return target.toUpperCase(); // Error TS18047: 'target' is possibly 'null'.

  if (target === null) {
    return "Chưa chọn mục tiêu";
  }
  return target.toUpperCase(); // Từ đây trở xuống TS chắc chắn target là string
}
```

Cơ chế tự nhận biết kiểu còn lại sau câu lệnh `if` gọi là **type narrowing**. Hàng loạt lỗi `TypeError: Cannot read properties of null` kinh điển của JS biến mất ngay từ bước viết code.

### Literal union thay thế cho chuỗi tự do

Một kỹ thuật anh em sẽ dùng mỗi ngày trong cả dashboard lẫn game tool là khóa chặt tập giá trị hợp lệ của một chuỗi bằng `type`:

```ts
type OrderFilter = "all" | "pending" | "paid" | "cancelled";

let currentFilter: OrderFilter = "pending";
// currentFilter = "panding"; // Gõ sai chính tả là báo lỗi ngay lập tức!
```

Vừa có gợi ý tự động (autocomplete) trong VS Code, vừa triệt tiêu hoàn toàn bug sai chính tả.

## Tại sao nên né `any` và dùng `unknown` khi chưa rõ kiểu

Mới học TypeScript, gặp lỗi đỏ rất dễ nảy sinh cám dỗ gắn `: any` cho hết báo lỗi. Nhưng `any` tương đương với việc tắt hẳn trình kiểm tra kiểu cho biến đó: lỗi không hề biến mất mà chỉ chui xuống nằm chờ tới lúc chạy thật mới nổ.

Khi nhận dữ liệu chưa chắc chắn cấu trúc (chẳng hạn kết quả trả về từ `JSON.parse` hoặc một API lạ), hãy dùng **`unknown`**. Khác với `any`, `unknown` buộc bạn phải kiểm tra bằng `typeof` hoặc hàm xác thực trước khi sử dụng:

```ts
function parseLabel(input: unknown): string {
  if (typeof input === "string") {
    return input.trim();
  }
  return "Không hợp lệ";
}
```

## Thử sửa lỗi kiểu

Viết hàm `findEnemy(names: string[], wanted: string)` trả về đúng tên quái nếu tìm thấy trong mảng, ngược lại trả về `null`. Ghi rõ kiểu trả về cho hàm, rồi gọi thử và in ra độ dài chuỗi tìm được (nhớ xử lý nhánh `null` để TypeScript không báo lỗi).

<details>
<summary>Xem đáp án gợi ý</summary>

```ts
function findEnemy(names: string[], wanted: string): string | null {
  const found = names.find((name) => name === wanted);
  return found ?? null;
}

const result = findEnemy(["Slime", "Goblin", "Bat"], "Goblin");
if (result !== null) {
  console.log(`Tìm thấy ${result} (${result.length} ký tự)`);
} else {
  console.log("Không thấy mục tiêu");
}
```

Vì `Array.prototype.find` trả về `string | undefined`, toán tử `?? null` chuyển `undefined` thành `null` để khớp chính xác kiểu trả về `string | null`.

</details>

Ở trang cuối cùng, anh em sẽ dùng [Interface và Type cho object](/docs/javascript/typescript-interface) để mô tả các cấu trúc dữ liệu phức tạp hơn như người dùng, đơn hàng hay nhân vật game.
