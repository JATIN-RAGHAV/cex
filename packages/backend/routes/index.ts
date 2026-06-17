import express from "express";
import { authMiddleware } from "./auth";
import { spotOrderHandler } from "../handlers/CexOrder";

const spotRoutes = express();
spotRoutes.use(express.json());


spotRoutes.post("/spot/order",authMiddleware,spotOrderHandler);

spotRoutes.delete("/order/:orderId", (req, res) => {
  // 1. find order, check ownership
  // 2. remove from ORDERBOOK price level
  // 3. unlock remaining reserved balance
  // 4. mark status = CANCELLED
});

spotRoutes.get("/orders", (req, res) => {
  // query: ?status=OPEN  (or all)
  // return current user's orders
});

// --- Market data ---
spotRoutes.get("/orderbook/:symbol", (req, res) => {
  // return aggregated depth — totalQty per price level for bids and asks
  // (don't expose individual userIds to other users)
});

spotRoutes.get("/fills/:symbol", (req, res) => {
  // recent trades for this stock — the "tape"
});

spotRoutes.get("/stocks", (req, res) => {
    //
});

// --- User data ---
spotRoutes.get("/balance", (req, res) => {
  // return BALANCES[userId] for the authed user
});

export default spotRoutes;
