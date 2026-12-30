const token = new URLSearchParams(location.search).get("token") ?? "";
const msg = document.querySelector("#msg");

document.querySelector("#form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = document.querySelector("#password").value;

  const res = await fetch("/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  const data = await res.json();

  msg.textContent =
    data.fieldErrors?.password?.[0] ??
    data.fieldErrors?.token?.[0] ??
    data.message;
});
