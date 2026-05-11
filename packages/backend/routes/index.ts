import express from "express";
import type { Request, Response } from "express";
import { orderType as orderTypeEnum, stocksAvailable, orderSide as orderSideEnum } from "@cex/common/schemas";
import { BALANCES, STOCKS, type stockBalance } from "../data";
import { makeOrderZod } from "@cex/common/zod";
import  redis from "redis";
import { REDIS_URL } from "../utils/config";
import { orderQueueName } from "../utils/variables";
import { authMiddleware } from "./auth";

const orderQueue = redis.createClient({
   url: REDIS_URL
});
orderQueue.connect();

const app = express();
app.use(express.json());

app.use(authMiddleware).post("/order",async (req:Request, res:Response) => {
    const {userId} = req.user;

    const result = makeOrderZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }
    
    // Get data
    const {stock,orderSide,orderType} = result.data;
    let {quantity,price} = result.data;
    const orderId = crypto.randomUUID();
    
    // Does stock exist?
    if(!STOCKS.has(stock)){
        res.status(400).send({
            error:"Stocke donesn't exist"
        })
        return;
    }

    /*
    * Limit order must have both quantity and price
    * Market order must have either quantity or price
    */

    if(orderType == orderTypeEnum.LIMIT && (quantity == undefined || price == undefined )){
        res.status(400)
        .send({
            error:"Limit order must have quantity and price both."
        })
        return
    }
    if(orderType == orderTypeEnum.MARKET && (quantity == undefined 
    && price == undefined)){
        res.status(400)
        .send({
            error:"Market order must have eith quanityt "
        })
        return
    }

    /*
     *  Check for locks
     *
     * Then put locks
     *  In case of Limit order remove max spend from balance and add to log
     *  In case of Market order -> 
     *  -> if quantity is given -> sieze the whole price, since we don't know
     *  the money what is going to be spent
     *  -> if price is given -> just remove from balance and add to log
     *  and we can't know in advance the max spend
     *
    */

    let resolve!:(value: boolean) => void;
    let stocksBalance = BALANCES.get(userId);
    if(stocksBalance == undefined){
        throw new Error("User doesn't exist");
    }

    /*
     *
     *  BID
     *
    */
    // In case of Bid lock the INR, since that is being spent
    if(orderSide == orderSideEnum.BID){
        // Lock and release now if Limit
        let stockBalance = stocksBalance.get(stocksAvailable.INR);
        if(stockBalance == undefined){
            throw new Error("No INR Present");
        }
        stockBalance = stockBalance;

        // Lock and process
        stockBalance.isLocked = new Promise((resolve) => {
            resolve = resolve;
        })

        /*
         *  LIMIT
        */
        if(orderType == orderTypeEnum.LIMIT){
            // Check balance
            quantity = quantity as number;
            price = price as number;
            if(stockBalance.balance < quantity*price){
                res.status(400).send({
                    error:"Not enough balance"
                })
                resolve(true);
                return;
            }

            const potentialSpent = quantity*price;
            stockBalance.balance -= potentialSpent;
            stockBalance.lockedBalance += potentialSpent;

            // Remove lock at the end
            resolve(true);
            stockBalance.isLocked = null;
        }
        // Lock for the whole transaction if Market Order
        /*
         *  MARKET
        */
        else{
            // If Price is givein subtract it now and release lock
            if(price != undefined){

                // Check balance
                price = price as number;
                if(stockBalance.balance < price){
                    res.status(400).send({
                        error:"Not enough balance"
                    })
                }

                stockBalance.balance -= price;
                stockBalance.lockedBalance += price;
                // Remove lock at the end
                resolve(true);
                stockBalance.isLocked = null;
            }
            // If quantity is given then don't release the lock
            else{
                // send to order book now then release
            }
        }


    /*
     *
     *  ASK
     *
    */
    // In case of Ask lock the stock since that is being spent
    }else{
        let stockBalance = stocksBalance.get(stock);
        if(stockBalance == undefined){
            throw new Error("Stock doesn't exist");
        }

        // Await the lock
        if(stockBalance.isLocked != null){
            await stockBalance.isLocked;
        }

        // Put the lock
        stockBalance.isLocked = new Promise((resolve) => {
            resolve = resolve;
        })

        /*
         *  LIMIT
        */
        if(orderType == orderTypeEnum.LIMIT){

            // Check balance
            quantity = quantity as number;
            price = price as number;
            if(stockBalance.balance < quantity){
                res.status(400).send({
                    error:"Not enough stocks"
                })
                resolve(true);
                return;
            }

            stockBalance.balance -= quantity;
            stockBalance.lockedBalance += quantity;

            // Remove lock at the end
            resolve(true);
            stockBalance.isLocked = null;
        }
        // Lock for the whole transaction if Market Order
        /*
         *  MARKET
        */
        else{
            // If Quantity is givein subtract it now and release lock
            if(quantity != undefined){

                // Check balance
                quantity = quantity as number;
                if(stockBalance.balance < quantity){
                    res.status(400).send({
                        error:"Not enough balance"
                    })
                }

                stockBalance.balance -= quantity;
                stockBalance.lockedBalance += quantity;
                // Remove lock at the end
                resolve(true);
                stockBalance.isLocked = null;
            }
            // If price is given then don't release the lock
            else{
                // send to order book now then release
            }
        }
    }

    // After validating the order send it to queue to be processed by engine.
    orderQueue.lPush(orderQueueName,JSON.stringify({...result.data,orderId}));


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
