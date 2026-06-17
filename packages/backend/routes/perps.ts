import  express from "express";
import { authMiddleware } from "./auth";
import { perpOrderHandler } from "../handlers/PerpOrder";

const perpRoutes = express();
perpRoutes.use(express.json());

perpRoutes.post("/perp/order",authMiddleware, perpOrderHandler);


// app.post("/admin/market", async (req, res) => {
//
//     // Zod validation
//     const result = createMarketZod.safeParse(req.body);
//
//     if(!result.success){
//         res.status(403).send({
//             error:true,
//             message: "Invalid format for creating market"
//         })
//         return
//     }
//
//     const { symbol, imageUrl, title } = result.data;
//
//     const token = req.headers.token;
//     if (token != process.env.ADMIN_SECRET) {
//         res.status(403).json({})
//         return;
//     }
//
//     const response = await prisma.market.create({
//         data: {
//             title,
//             symbol,
//             imageUrl
//         }
//     })
//
//     // const queueResponse = await client.xAdd("engine-queue", "*", );
//
//     const queueLoopbackResponse = await perpLoopback({
//     })
//
//     res.json({
//         error:false,
//         message: "Market created successfully"
//     })
//
// })
//
// app.post("/api/v1/onramp", authMiddleware, async (req, res) => {
//     const userId: string = req.userId!;
//
//     const queueLoopbackResponse = await loopback({
//         messageType: "onramp",
//         userId: userId,
//         amount: req.body.amount.toString()
//     })
//
//     console.log(response);
//
// })



export {
    perpRoutes
};
