import express from "express";
import { STOCKS } from "../data";
import { authMiddleware } from "./auth";
import { handleOrder } from "../handlers/CexOrder";

const orderRoutes = express();
orderRoutes.use(express.json());

orderRoutes.use(authMiddleware).post("/order",handleOrder);

orderRoutes.delete("/order/:orderId", (req, res) => {
  // 1. find order, check ownership
  // 2. remove from ORDERBOOK price level
  // 3. unlock remaining reserved balance
  // 4. mark status = CANCELLED
});

orderRoutes.get("/orders", (req, res) => {
  // query: ?status=OPEN  (or all)
  // return current user's orders
});

// --- Market data ---
orderRoutes.get("/orderbook/:symbol", (req, res) => {
  // return aggregated depth — totalQty per price level for bids and asks
  // (don't expose individual userIds to other users)
});

orderRoutes.get("/fills/:symbol", (req, res) => {
  // recent trades for this stock — the "tape"
});

orderRoutes.get("/stocks", (req, res) => {
  res.json(STOCKS);
});

// --- User data ---
orderRoutes.get("/balance", (req, res) => {
  // return BALANCES[userId] for the authed user
});

export default orderRoutes;
