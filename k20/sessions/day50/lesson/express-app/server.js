import express from "express";
import router from "./router.js";

const app = express();

app.use(express.json());
app.use(express.static("public"));
// app.use((req, res, next) => {
//   req.abc = "Hello World";
//   res.send(`<h1>Hello World</h1>`);
// });

app.get("/", (req, res) => {
  console.log(req.abc);
  res.send("<h1>Hello World</h1>\n");
});

app.use("/products", router);

app.use((req, res) => {
  res.status(404).send("Not Found");
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

app.listen(8080, () => {
  console.log("Server is running on http://127.0.0.1:8080");
});
