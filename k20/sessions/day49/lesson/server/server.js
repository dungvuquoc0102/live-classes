// import { sum } from "./lib.js";
// // const { sum } = require("./lib");

// console.log(sum(1, 2));
import http from "http";

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.write("<h1>Hello World</h1>");
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/products") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.write(JSON.stringify([{ id: 1, name: "Product 1" }]));
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === "/user") {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.write(
      JSON.stringify({
        "X-Client": req.headers["x-client"],
        keyword: url.searchParams.get("keyword"),
      }),
    );
    res.end();
    return;
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end("Not Found");
});

server.listen(8080, "127.0.0.1", () => {
  console.log("Server is running on http://127.0.0.1:8080");
});
