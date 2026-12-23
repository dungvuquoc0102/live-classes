window.accessToken = null; // chỉ nằm trong bộ nhớ, tải lại trang là mất
let refreshing = null;

const $ = (id) => document.getElementById(id);
const say = (text) => ($("msg").textContent = text);

function postJson(url, body) {
  console.log(body + "Hello");

  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Nhiều request cùng 401 thì chỉ gọi refresh một lần, các request khác chờ chung kết quả
function refresh() {
  refreshing ??= fetch("/auth/refresh", { method: "POST" })
    .then(async (res) => {
      accessToken = res.ok ? (await res.json()).accessToken : null;
      return res.ok;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

// fetch có đính access token; gặp 401 thì refresh một lần rồi gửi lại
async function api(url, options = {}) {
  const send = () =>
    fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      },
    });

  let res = await send();
  if (res.status === 401 && (await refresh())) res = await send();
  return res;
}

function render(user) {
  $("auth-form").hidden = Boolean(user);
  $("user-box").hidden = !user;
  if (user) {
    $("user-email").textContent = user.email;
    $("user-role").textContent = user.role;
  }
}

async function loadProducts() {
  const products = await (await fetch("/products")).json();
  $("products").replaceChildren(
    ...products.map((p) => {
      const li = document.createElement("li");
      li.textContent = `${p.title} - ${p.price}`; // textContent, không dùng innerHTML
      return li;
    }),
  );
}

async function load() {
  const res = await api("/auth/me");
  render(res.ok ? await res.json() : null);
  if (res.ok) loadProducts();
}

$("auth-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const res = await postJson("http://localhost:8080/auth/login", {
    email: $("email").value,
    password: $("password").value,
  });

  const data = await res.json();

  if (!res.ok) return say(data.message);
  accessToken = data.data.accessToken;
  say("");
  load();
});

$("register").addEventListener("click", async () => {
  const res = await postJson("http://localhost:8080/auth/register", {
    email: $("email").value,
    password: $("password").value,
  });
  console.log(res);

  if (res.ok) {
    return say("Đăng ký xong, bấm Đăng nhập");
  }
  const data = await res.json();
  console.log(data);

  say(data.fieldErrors.password[0]);
});

$("reload-me").addEventListener("click", load);

$("logout").addEventListener("click", async () => {
  await fetch("/auth/logout", { method: "POST" });
  accessToken = null;
  render(null);
});

load(); // mở trang: chưa có token thì /auth/me trả 401, api() tự refresh bằng cookie

// Server nhận dc 1 req của client và server biết chắc client này là ông A
// Server sẽ tạo 1 mã và nói rằng: trình duyệt hãy lưu mã này và gửi lên cho tôi mỗi lần có
// yêu cầu mới
