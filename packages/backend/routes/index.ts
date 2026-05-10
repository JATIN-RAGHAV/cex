import express from "express";
import { BALANCES, STOCKS, USERS } from "../data";
import {makeOrderZod,userCreateZod,type makeOrder} from "@cex/common/zod";
import { hashPassword,verifyPassword } from "../utils/hash";
import { getToken, verifyToken } from "../utils/token";

const app = express();
app.use(express.json());

// --- Auth ---
app.post("/signup", async (req, res) => {
    const result = userCreateZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    const {username,password} = result.data;

    if(USERS.has(username)){
        res.status(400).json({
            error:"Username taken"
        })
        return;
    }

    const hashedPassword = await hashPassword(password);
    const userId = crypto.randomUUID();

    USERS.set(username,{
        username,
        hashedPassword,
        userId
    })

    // TODO: add to DB

    // Give 20 INR at start for free
    BALANCES.set(userId,new Map());
    BALANCES.get(userId)?.set("INR",{
        balance:20,
        locked:0
    })

    console.log(`User ${username} create with id ${userId} balance ${BALANCES.get(userId)}`)

    const token = getToken({
        username,
        userId
    })

    res.send({
        token
    })
    return;
});

app.post("/login", (req, res) => {
    
    const result = userCreateZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    const {username,password} = result.data;

    // Verify user

    if(!USERS.has(username)){
        res.status(404).json({
            error:"User not found"
        })
        return;
    }

    const isPasswordOk = verifyPassword(password, USERS.get(username)?.hashedPassword);
    if(!isPasswordOk){
        res.status(400).json({
            error:"Wrong password"
        })
    }

    const userId = USERS.get(username)?.userId as string;

    console.log(`User ${username} logged in with id ${userId} balance ${BALANCES.get(userId)}`)

    const token = getToken({
        username,
        userId
    })

    res.send({
        token
    })

});

// --- Orders ---
app.post("/order", (req, res) => {
    // Get userId and name from token
    const token = req.headers.authorization?.split(" ")[1];
    if(!token){
        res.status(401).json({
            error:"Unauthorized"
        })
        return;
    }
    
    const isTokenOk = verifyToken(token as string);
    if(!isTokenOk){
        res.status(401).json({
            error:"Unauthorized"
        })
        return;
    }

    const {username,userId} = isTokenOk;
    const result = makeOrderZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }
    
    // Get data
    const {quantity,price,stock,orderSide,orderType} = result.data;
    const orderId = crypto.randomUUID();
    
    // Does stock exist?
    if(!STOCKS.has(stock)){
        res.status(400).send({
            error:"Stocke donesn't exist"
        })
        return;
    }
    // Validate the order here and handle logic in cpp


    // user cpp socket to make order and then get back transaction details
    


  // body: { userId, side: "BUY"|"SELL", type: "LIMIT"|"MARKET", symbol, price?, qty }
  // 1. validate input + stock exists
  // 2. check + lock balance (INR for BUY, stock for SELL)
  // 3. run matching engine against opposite side of ORDERBOOK
  // 4. write fills to FILLS, update filledQty + status on ORDERS
  // 5. if leftover qty and LIMIT, rest on book; if MARKET, cancel remainder
  // 6. settle balances on each fill (move locked -> other asset's available)
});

app.delete("/order/:orderId", (req, res) => {
  // 1. find order, check ownership
  // 2. remove from ORDERBOOK price level
  // 3. unlock remaining reserved balance
  // 4. mark status = CANCELLED
});

app.get("/orders", (req, res) => {
  // query: ?status=OPEN  (or all)
  // return current user's orders
});

// --- Market data ---
app.get("/orderbook/:symbol", (req, res) => {
  // return aggregated depth — totalQty per price level for bids and asks
  // (don't expose individual userIds to other users)
});

app.get("/fills/:symbol", (req, res) => {
  // recent trades for this stock — the "tape"
});

app.get("/stocks", (req, res) => {
  res.json(STOCKS);
});

// --- User data ---
app.get("/balance", (req, res) => {
  // return BALANCES[userId] for the authed user
});

export default app;
