# Buổi 26: Shadcn/ui trong React

## shadcn/ui là gì và cách đưa vào dự án

### Lý thuyết

shadcn/ui cung cấp các component giao diện như Button, Card, Input. Điểm khác với việc chỉ import component từ một package UI có sẵn là CLI **thêm mã nguồn component vào dự án**. Ta có thể mở file, đọc, sửa và chịu trách nhiệm bảo trì phần code đó. CLI còn tạo cấu hình trong `components.json` để biết vị trí file giao diện, CSS và đường dẫn import. Nó không thay React: state, xử lý click, dữ liệu và API vẫn do ứng dụng viết. [Tài liệu giới thiệu và thêm component](https://ui.shadcn.com/docs/new).

shadcn/ui dùng Tailwind CSS để tạo kiểu. Vì thế trước khi dùng Button cần có dự án đã được CLI cấu hình, thay vì chỉ dán `<Button>` vào một app React bất kỳ. Để buổi này tập trung vào cách dùng component, ta khởi tạo **một dự án Vite mới** theo hướng dẫn chính thức. Code trong buổi dùng `App.tsx` của dự án Vite; JSX ở đây vẫn là cách viết component React quen thuộc. Nếu dùng lại dự án JavaScript hiện có thì phải theo nhánh “Existing Project” và cấu hình Tailwind cùng alias riêng, không chạy lẫn hai quy trình. [Hướng dẫn Vite](https://ui.shadcn.com/docs/installation/vite).

### Thực hành

Trong terminal, khởi tạo dự án Vite bằng CLI, chọn npm và cấu hình một ứng dụng đơn khi được hỏi. Tên thư mục dự kiến là `shadcn-day26`:

```bash
npx shadcn@latest init -t vite -n shadcn-day26
cd shadcn-day26
npx shadcn@latest add button
npm run dev
```

Nếu CLI tạo thư mục với tên khác, dùng tên thư mục thực tế ở lệnh `cd`. Sau `init`, mở `components.json` và tìm cấu hình alias/CSS; sau `add button`, tìm file Button được tạo trong thư mục UI mà cấu hình chỉ tới (thông thường là `src/components/ui/button.tsx`). Mở file đó để quan sát component được lưu trong dự án.

Thay `src/App.tsx` bằng:

```tsx
import { Button } from "@/components/ui/button";

export default function App() {
  return (
    <main className="flex min-h-svh items-center justify-center">
      <Button onClick={() => alert("Đã bấm nút")}>Thử Button</Button>
    </main>
  );
}
```

Mở URL Vite in ra terminal. Trang hiển thị nút “Thử Button”; bấm nút thấy thông báo. Thử bỏ dòng import để quan sát lỗi component chưa được định nghĩa, rồi khôi phục. Điểm cần phân biệt: CLI tạo code và giao diện cho nút, còn `onClick` là logic React mình tự viết.

### Áp dụng thực tế

Một ứng dụng quản lý lớp có nhiều màn hình cần nút “Tạo lớp”, “Lưu” và “Hủy”. Ta thêm Button một lần, dùng lại với những nội dung và kiểu thể hiện khác nhau để giao diện nhất quán. Tác vụ “Tạo lớp” thật vẫn cần form, kiểm tra dữ liệu và API; component Button tự nó không tạo dữ liệu hay gọi server.

## Ghép Button, Card, Input và Label thành giao diện

### Lý thuyết

Mỗi component giải quyết một phần giao diện. `Card` nhóm nội dung thành một khối; `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` xác định các vùng bên trong. `Input` hiển thị ô nhập, còn `Label htmlFor` nối nhãn với `Input id` để người dùng và công cụ hỗ trợ nhận biết ô đó. `Button` nhận các prop như `variant="outline"` để đổi mức nhấn mạnh. Các component này vẫn nhận prop React thông thường, chẳng hạn `value`, `onChange` và `onClick`. [Card](https://ui.shadcn.com/docs/components/base/card), [Input](https://ui.shadcn.com/docs/components/base/input), [Label](https://ui.shadcn.com/docs/components/base/label), [Button](https://ui.shadcn.com/docs/components/base/button).

Ta sẽ ghép một màn hình tìm và chọn sản phẩm. Dữ liệu sản phẩm là một mảng trong code, còn từ khóa tìm kiếm và sản phẩm đang chọn nằm trong React state. shadcn/ui chỉ đảm nhiệm phần hiển thị; phép lọc và thao tác chọn vẫn do mình quyết định.

### Thực hành

Trong dự án vừa tạo, thêm ba component còn lại:

```bash
npx shadcn@latest add card input label
```

Thay `src/App.tsx` bằng đoạn code đầy đủ sau:

```tsx
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const products = [
  { id: "p1", name: "Bàn phím cơ", price: 850000 },
  { id: "p2", name: "Chuột không dây", price: 350000 },
  { id: "p3", name: "Tai nghe", price: 620000 },
];

export default function App() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const visibleProducts = products.filter((product) =>
    product.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Danh sách sản phẩm</h1>

      <div className="space-y-2">
        <Label htmlFor="product-search">Tìm sản phẩm</Label>
        <Input
          id="product-search"
          placeholder="Nhập tên sản phẩm..."
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {visibleProducts.map((product) => (
          <Card key={product.id}>
            <CardHeader>
              <CardTitle>{product.name}</CardTitle>
              <CardDescription>
                {product.price.toLocaleString("vi-VN")} ₫
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                type="button"
                variant={selectedId === product.id ? "secondary" : "outline"}
                onClick={() => setSelectedId(product.id)}
              >
                {selectedId === product.id ? "Đã chọn" : "Chọn sản phẩm"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {visibleProducts.length === 0 && <p>Không tìm thấy sản phẩm.</p>}
      {selectedId && (
        <p role="status">
          Đang chọn:{" "}
          {products.find((product) => product.id === selectedId)?.name}
        </p>
      )}
    </main>
  );
}
```

Thử tìm “chuột” để thấy một Card; nhập từ không có trong danh sách để thấy thông báo rỗng; xóa từ khóa để hiện lại ba Card. Bấm “Chọn sản phẩm” và quan sát tên được chọn cùng `variant` của nút. Nếu gõ vào Input mà danh sách không đổi, kiểm tra `value`, `onChange` và biểu thức lọc; nếu bấm nút không đổi trạng thái, kiểm tra `onClick` và `selectedId`.

### Áp dụng thực tế

Trang quản trị bán hàng có thể dùng cùng bố cục để hiển thị sản phẩm từ API, cho nhân viên tìm và chọn sản phẩm cần sửa. Khi đưa vào sản phẩm thật, ta thay mảng `products` cố định bằng dữ liệu tải từ server, bổ sung trạng thái đang tải/lỗi và thực hiện thao tác lưu khi nhân viên xác nhận. Bộ component giúp dựng giao diện và duy trì sự nhất quán, không tự tải hay lưu sản phẩm.

## Tùy biến component trong dự án

### Lý thuyết

Sau khi CLI thêm component, file của nó nằm trong source dự án. Ta có hai mức tùy biến: đổi cách dùng ở một nơi bằng prop và `className`, hoặc sửa code component/biến màu dùng chung khi muốn thay đổi nhất quán toàn ứng dụng. `variant` biểu thị ý nghĩa thị giác của Button; `className` thêm các lớp Tailwind cho một chỗ sử dụng. Theme có các token như `primary`, `background`, `border`, được dùng qua các class như `bg-primary`, `text-foreground`, `border-border`. [Hướng dẫn theme](https://ui.shadcn.com/docs/theming).

Không nên sửa trực tiếp component dùng chung chỉ để thay đổi một nút riêng lẻ: thay đổi đó sẽ tác động tới mọi nơi dùng component. Trước khi sửa source do CLI tạo, mở file và xem nó đang định nghĩa những variant, class và hành vi nào.

### Thực hành

Trong `src/App.tsx` của phần trước, thay Card và Button ở danh sách bằng các dòng dưới đây; giữ nguyên dữ liệu, state và các phần còn lại:

```tsx
<Card key={product.id} className="border-primary/30 shadow-sm">
  <CardHeader>
    <CardTitle>{product.name}</CardTitle>
    <CardDescription>{product.price.toLocaleString("vi-VN")} ₫</CardDescription>
  </CardHeader>
  <CardContent>
    <Button
      type="button"
      size="sm"
      className="rounded-full"
      variant={selectedId === product.id ? "secondary" : "outline"}
      onClick={() => setSelectedId(product.id)}
    >
      {selectedId === product.id ? "Đã chọn" : "Chọn sản phẩm"}
    </Button>
  </CardContent>
</Card>
```

Quan sát viền Card và hình dáng nút thay đổi, còn tìm kiếm/chọn sản phẩm vẫn hoạt động. Sau đó mở `src/components/ui/button.tsx` và xác định nơi định nghĩa variant `outline` trong bản CLI đã sinh; chỉ đọc để thấy lý do nút `outline` được tạo kiểu như vậy. Chạy `npm run build` để kiểm tra dự án biên dịch sau khi sửa. Nếu muốn đổi màu thương hiệu cho **toàn bộ** ứng dụng, tìm token `--primary` trong file CSS mà `components.json` trỏ tới và xem [quy tắc theme](https://ui.shadcn.com/docs/theming) trước khi chỉnh, thay vì sửa từng Button.

### Áp dụng thực tế

Trong trang quản trị, nút hành động chính có thể dùng kiểu mặc định, nút phụ dùng `outline`, còn một Card cần nhấn mạnh có thể thêm viền bằng `className`. Khi nhiều màn hình cùng dùng màu thương hiệu, chỉnh token theme chung và kiểm tra lại độ tương phản, trạng thái hover/focus trên các màn hình. Ví dụ này mới tùy biến giao diện của một trang; dữ liệu và luồng nghiệp vụ vẫn là phần code React/API của ứng dụng.
