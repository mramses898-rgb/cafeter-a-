import express from "express";
import cors from "cors";
import path from "path";
import { ACTIONS_CORS_HEADERS } from "@solana/actions";
import { getQuickSaleAction, postQuickSaleAction } from "./src/api/action";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

app.options("/api/actions/venta-rapida", (_req, res) => {
  res.set(ACTIONS_CORS_HEADERS).sendStatus(200);
});

app.get("/api/actions/venta-rapida", getQuickSaleAction);
app.post("/api/actions/venta-rapida", postQuickSaleAction);

app.listen(PORT, () => {
  console.log(`Servidor Solana Actions corriendo en http://localhost:${PORT}`);
});
