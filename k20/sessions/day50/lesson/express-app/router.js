import express from "express";
const router = express.Router();

let products = [
  { id: 1, name: "Product 1", price: 100 },
  { id: 2, name: "Product 2", price: 200 },
];

router.get("/", (req, res) => {
  throw new Error("Something went wrong!");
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

router.get("/:id", (req, res) => {
  console.log(req.params.id);
  const product = products.find((p) => p.id === Number(req.params.id));
  res.json(product);
});

router.post("/", (req, res) => {
  products.push(req.body);
  res.status(201).json(products);
});

router.delete("/:id", (req, res) => {
  products = products.filter((p) => p.id !== Number(req.params.id));
  res.status(204).end();
});

export default router;
