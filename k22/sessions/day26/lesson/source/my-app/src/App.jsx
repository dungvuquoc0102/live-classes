import * as z from "zod";
import { Button } from "./components/ui/Button";
const schema = z.creditCard();

// Trang web A: Stripe
// Stripe: email -> thông tin thẻ

// Trang web B: Stripe
// Nhấn thanh toán

// try {
//   const result = schema.parse("hello");

//   console.log("Validate thành công", result);
// } catch (error) {
//   console.dir(error.issues[0].message);
// }

const result = schema.safeParse("4111 1111 1111 1112");

if (result.success) {
  console.log(`Validate thành công: ${result.data}`);
} else {
  console.log(`Validate thất bại: ${result.error.issues[0].message}`);
}

function App() {
  return (
    <div>
      <div>Hello F8</div>
      <Button>Click me</Button>
    </div>
  );
}

export default App;
