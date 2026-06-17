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

app.post("/admin/market", async (req, res) => {
    const { symbol, imageUrl } = req.body;
    const token = req.headers.token;
    console.log("hellooooeoeo");
    console.log(process.env.ADIMN_SECRET)
    console.log(token)
    
    if (token != process.env.ADIMN_SECRET) {
        res.status(403).json({})
        return;
    }

    console.log("hellohello")

    const response = await prisma.market.create({
        data: {
            slug: symbol,
            imageUrl
        }
    })

    // const queueResponse = await client.xAdd("engine-queue", "*", );
    console.log("hi")

    const queueLoopbackResponse = await loopback({
        messageType: "create_market",
        marketId: response.id
    })
    console.log("hello")


    res.json({
        id: response.id
    })

})

app.post("/api/v1/onramp", authMiddleware, async (req, res) => {
    const userId: string = req.userId!;

    const queueLoopbackResponse = await loopback({
        messageType: "onramp",
        userId: userId,
        amount: req.body.amount.toString()
    })

    console.log(response);

})


app.post("/api/v1/order", authMiddleware, (req, res) => {
    const userId = req.userId;
})

app.listen(3000);
