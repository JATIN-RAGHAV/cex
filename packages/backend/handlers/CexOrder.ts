import type {Request, Response}from "express";
import { makeOrderZod } from "@cex/common/zod";
import { validateCexOrder } from "../utils/cex";
import { orderType as orderTypeEnum, stocksAvailable, type orderQueueItem, type orderResponse ,orderSide as orderSideEnum} from "@cex/common/schemas";
import { orderQueueName } from "@cex/common/variables";
import { redisClient } from "../data/redis";
import { waitForOrderCompletition } from "../utils/asyncAwait";
import { BALANCES, type stockBalance, type stocksBalance } from "../data";
import { filledQueueName } from "../utils/variables";

export const handleOrder = async (req:Request, res:Response) => {
    const orderId = crypto.randomUUID();
    const {userId} = req.user;

    // Validate order schema
    const result = makeOrderZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    // Get data and verify order type and and user balances
    const {orderType,quantity,price,stock,orderSide} = result.data;
    const {error,main}= await validateCexOrder(result.data,userId)

    if(error || typeof main == "string"){
        res.status(400).send({
            error:true,
            message:main
        })
        return
    }
    // Resolve after order completion to remove lock
    const resolve = main;

    /*
    * We wait here, since we need the filled
    * quantity to send back to the user in this same request.
    */

    const orderQueueItem:orderQueueItem= {
        ...result.data,
        orderId,
        filledQueueName
    }

    const fillPromise = waitForOrderCompletition(orderId);

    redisClient.lPush(orderQueueName,JSON.stringify(orderQueueItem));

    // Await for the fill to complete
    const fill = await fillPromise;

    const orderResponse:orderResponse= {
        error: false,
        fill,
        cancelled: 0,
    };

    // We prepare a response and for Limit order the remaining order sits on
    // orderbook
    // and for Market order it is cancelled, either price or quantity
    if(orderType == orderTypeEnum.MARKET){
        if(quantity != undefined){
            orderResponse.cancelled = quantity - fill.totalFilledQuantity;
        }
        else if(price != undefined){
            orderResponse.cancelled = price - fill.totalFilledQuantity;
        }
    }
    // Resolve all the locks if there were any,
    // There is no problem if we resolve the same promise twice
    const stocksBalance:stocksBalance = (BALANCES.get(userId)) as stocksBalance;
    res.send({
        ...orderResponse,
        balanceINR:stocksBalance.get(stocksAvailable.INR),
        balanceBTC:stocksBalance.get(stocksAvailable.BTC),
        balanceETH:stocksBalance.get(stocksAvailable.ETH),
        balanceSOL:stocksBalance.get(stocksAvailable.SOL),
    });
    resolve();
    if(orderSide == orderSideEnum.ASK){
        const stockBalanceStock:stockBalance = stocksBalance.get(stock) as stockBalance;
        stockBalanceStock.isLocked = null;
    }
    else{
        const stockBalanceINR:stockBalance = stocksBalance.get(stocksAvailable.INR) as stockBalance;
        stockBalanceINR.isLocked = null;
    }

    // TODO: Update the balance
    // TODO: Add order and fill and balance to DB

    // body: { userId, side: "BUY"|"SELL", type: "LIMIT"|"MARKET", symbol, price?, qty }
    // 1. validate input + stock exists
    // 2. check + lock balance (INR for BUY, stock for SELL)
    // 3. run matching engine against opposite side of ORDERBOOK
    // 4. write fills to FILLS, update filledQty + status on ORDERS
    // 5. if leftover qty and LIMIT, rest on book; if MARKET, cancel remainder
    // 6. settle balances on each fill (move locked -> other asset's available)
}
