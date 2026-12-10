---
title: "Giới thiệu TypeScript cho người đã biết JavaScript"
description: "TypeScript là gì, vì sao thêm kiểm tra kiểu tĩnh giúp bắt bug ngay trong editor, cách cài TypeScript 5, biên dịch bằng tsc và cấu hình tsconfig.json chuẩn."
section: "TypeScript"
order: 22
tags: ["typescript", "tsc", "tsconfig", "kiểu tĩnh", "javascript"]
---

Nếu anh em từng mất cả tiếng đồng hồ chỉ để đi dò một lỗi kiểu `NaN` hay `Cannot read properties of undefined` vì ở đâu đó truyền nhầm chuỗi `"20"` thay vì số `20`, thì TypeScript chính là thứ sinh ra để chấm dứt cảnh đó.

Nói ngắn gọn, **TypeScript là JavaScript cộng thêm hệ thống kiểu tĩnh**. Anh em mô tả rõ hàm này nhận số, object kia có những trường nào; TypeScript sẽ rà soát toàn bộ codebase ngay lúc gõ trong editor, chặn lỗi trước cả khi trình duyệt hay Node kịp chạy dòng code đầu tiên.

## Một ví dụ thực tế về lỗi mà JavaScript bỏ qua

Trong JavaScript thuần, dữ liệu lấy từ thẻ `<input>` trên web luôn là chuỗi. Rất dễ xảy ra chuyện cộng nhầm như sau:

```js
function calcInvoiceTotal(subtotal, shippingFee) {
  return subtotal + shippingFee;
}

const feeFromInput = "30000";
console.log(calcInvoiceTotal(250000, feeFromInput)); // "25000030000" (nối chuỗi!)
```

Không có bất kỳ cảnh báo nào. Code chạy êm ru, chỉ có hóa đơn khách hàng nhảy lên 25 tỷ đồng.

Viết lại đúng đoạn đó bằng TypeScript:

```ts
function calcInvoiceTotal(subtotal: number, shippingFee: number): number {
  return subtotal + shippingFee;
}

const feeFromInput = "30000";
calcInvoiceTotal(250000, feeFromInput);
// Error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

Chưa cần chạy thử, VS Code đã gạch đỏ ngay dưới `feeFromInput` và báo rõ bạn đang đưa `string` vào vị trí yêu cầu `number`.

## TypeScript chạy như thế nào?

Trình duyệt không chạy trực tiếp file `.ts`. Quy trình chuẩn gồm 3 bước:

1. Viết code trong file `.ts`.
2. Trình biên dịch TypeScript (`tsc`) kiểm tra kiểu, rồi xóa sạch các phần khai báo kiểu để xuất ra file `.js` thuần.
3. Trình duyệt hoặc Node chạy file `.js` đó như bình thường.

Điều này dẫn tới hai hệ quả rất dễ chịu:

- **Không tốn hiệu năng lúc chạy:** toàn bộ phần khai báo kiểu biến mất sau khi biên dịch, code thực thi vẫn là JavaScript tinh gọn.
- **Tận dụng 100% kiến thức JS đã học:** toàn bộ phần biến, hàm, DOM, `async/await`, ES Module ở các trang trước đều giữ nguyên trong TypeScript.

Trong các dự án thực tế dùng Vite, Next.js, Bun hay Node 22+, công cụ build sẽ tự động tước bỏ kiểu rất nhanh để chạy ngay, còn `tsc --noEmit` đảm nhận vai trò kiểm tra kiểu chặt chẽ trước khi commit hoặc deploy.

## Cài đặt TypeScript 5 và thử biên dịch

Đảm bảo máy đã cài Node 20 trở lên. Mở terminal trong thư mục dự án rồi chạy:

```bash
npm init -y
npm install --save-dev typescript
npx tsc --version
```

Thấy in ra `Version 5.x.x` là ổn rồi nha. Giờ tạo thử một file `combat.ts`:

```ts
const maxHp = 100;
let currentHp = maxHp;

function takeDamage(amount: number): void {
  currentHp = Math.max(0, currentHp - amount);
  console.log(`Còn ${currentHp}/${maxHp} máu`);
}

takeDamage(35);
```

Biên dịch sang JavaScript và chạy thử:

```bash
npx tsc combat.ts
node combat.js
# Còn 65/100 máu
```

Mở file `combat.js` vừa sinh ra, anh em sẽ thấy code gần như giống hệt bản gốc, chỉ lược bỏ mỗi `: number` và `: void` (`void` nghĩa là hàm không trả về giá trị).

> **Lưu ý khi dùng `tsc`:** mặc định dù phát hiện lỗi kiểu, `tsc` vẫn cứ xuất ra file `.js`. Nhiều bạn thấy có file `.js` nên chạy luôn rồi thắc mắc sao bug vẫn còn. Hãy bật `"noEmitOnError": true` trong `tsconfig.json` để chặn xuất file mỗi khi còn lỗi kiểu.

## File cấu hình `tsconfig.json` gọn nhẹ cho dự án mới

Khi dự án có nhiều file hơn, đừng biên dịch lẻ từng file mà hãy tạo một `tsconfig.json` ở thư mục gốc (`npx tsc --init` hoặc tự tạo gọn như dưới):

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "strict": true,
    "outDir": "dist",
    "noEmitOnError": true,
    "verbatimModuleSyntax": true
  },
  "include": ["src"]
}
```

Vài dòng quan trọng trong file cấu hình TypeScript 5 này:

- `"strict": true`: **luôn bật**. Nếu tắt đi, TypeScript sẽ bỏ qua hàng loạt lỗi liên quan tới `null`, `undefined` và `any`, mất đi phần lớn giá trị bảo vệ của nó.
- `"outDir": "dist"` cùng `"include": ["src"]`: viết toàn bộ file `.ts` trong `src/`, gõ `npx tsc`, kết quả `.js` sạch sẽ nằm gọn bên `dist/`.
- `"verbatimModuleSyntax": true`: khuyến khích tách rõ `import type { ... }` cho kiểu dữ liệu, giúp công cụ build hiện đại (như Vite) xử lý nhanh và không bị lỗi thừa import.

## Khi nào nên chuyển sang TypeScript?

Nếu anh em mới chỉ viết một script 30 dòng để test nhanh ý tưởng thì JavaScript thuần là quá đủ. Nhưng hễ bắt đầu làm web app nhiều màn hình, dashboard quản trị, game web nhiều module hay làm chung từ 2 người trở lên, Bill khuyên cứ khởi tạo bằng TypeScript ngay từ đầu.

Để viết TypeScript gọn mà không phải gõ kiểu thừa thãi, anh em sang ngay trang [Kiểu dữ liệu trong TypeScript](/docs/javascript/typescript-kieu) nhé.
