import * as z from "zod";

const profileSchema = z.object({
  fullName: z.string().min(2, "Họ tên phải có ít nhất 2 ký tự"),
  email: z.email("Email không hợp lệ"),
});

type Profile = z.infer<typeof profileSchema>;

const profiles: Profile[] = [
  {
    fullName: "Nguyen Van A",
    email: "error-email",
  },
  {
    fullName: "a",
    email: "vanb@example.com",
  },
  {
    fullName: "a",
    email: "error-email",
  },
  {
    fullName: "Nguyen Van C",
    email: "vanc@example.com",
  },
];

function App() {
  profiles.forEach((profile) => {
    const result = profileSchema.safeParse(profile);
    console.log(result);
  });
  return <div>Hello F8</div>;
}

export default App;
