import express from "express";

const app = express();

let products = [
  { id: 1, name: "Product 1", price: 100 },
  { id: 2, name: "Product 2", price: 200 },
];

app.use(express.json());
// app.use((req, res, next) => {
//   req.abc = "Hello World";
//   res.send(`<h1>Hello World</h1>`);
// });

app.get("/", (req, res) => {
  console.log(req.abc);
  res.send("<h1>Hello World</h1>\n");
});

app.get("/products", (req, res) => {
  const name = req.query.name;
  if (name) {
    const filteredProducts = products.filter((p) =>
      p.name.toLowerCase().includes(name.toLowerCase()),
    );
    res.json(filteredProducts);
    return;
  }
  res.json(products);
});

app.get("/products/:id", (req, res) => {
  console.log(req.params.id);
  const product = products.find((p) => p.id === Number(req.params.id));
  res.json(product);
});

app.post("/products", (req, res) => {
  products.push(req.body);
  res.status(201).json(products);
});

app.delete("/products/:id", (req, res) => {
  products = products.filter((p) => p.id !== Number(req.params.id));
  res.status(204).end();
});

app.listen(8080, () => {
  console.log("Server is running on http://127.0.0.1:8080");
});
