import type { makeOrder } from "@cex/common/zod";
import { BALANCES, STOCKS } from "../data";
import { orderType as orderTypeEnum, stocksAvailable } from "@cex/common/schemas";
import { orderSide as orderSideEnum } from "@cex/common/schemas";

export const validateCexOrder = async(order:makeOrder,userId:number):Promise<{
    error:boolean,
    main:(() => void)|string
}> => {
    const {stock,orderSide,orderType} = order;
    let {quantity,price} = order;

    // Does stock exist?
    if(!STOCKS.has(stock)){
        return {
            error:true,
            main:"Stock doesn't exist"
        };
    }

    /*
    * Limit order must have both quantity and price
    * Market order must have either quantity or price
    */

    if(orderType == orderTypeEnum.LIMIT && (quantity == undefined || price == undefined )){
        return {
            error:true,
            main:"Limit order must have quantity and price both."
        }
    }
    if(orderType == orderTypeEnum.MARKET && (quantity == undefined 
        && price == undefined)){
        return {
            error:true,
            main:"Market order must have eith quanityt "
        }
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

    let resolveG!:() => void;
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
        // Update the function level stockBalance to remove lock later
        stockBalance = stockBalance;

        // Lock and process
        stockBalance.isLocked = new Promise((resolve) => {
            resolveG = resolve;
        })

        /*
         *  BID LIMIT
        */
        if(orderType == orderTypeEnum.LIMIT){
            // Check balance
            quantity = quantity as number;
            price = price as number;
            if(stockBalance.balance < quantity*price){
                resolveG();
                return {
                    error:true,
                    main:"Not enough balance"
                }
            }

            const potentialSpent = quantity*price;
            stockBalance.balance -= potentialSpent;
            stockBalance.lockedBalance += potentialSpent;

            // Remove lock at the end
            resolveG();
            stockBalance.isLocked = null;
        }
        // Lock for the whole transaction if Market Order
        /*
         *  BID MARKET
        */
        else{
            // If Price is givein subtract it now and release lock
            if(price != undefined){

                // Check balance
                price = price as number;
                if(stockBalance.balance < price){
                    return {
                        error:true,
                        main:"Not enough balance"
                    }
                }

                stockBalance.balance -= price;
                stockBalance.lockedBalance += price;
                // Remove lock at the end
                resolveG();
                stockBalance.isLocked = null;
            }
            // If quantity is given then don't release the lock
            else{
                // Send to order book now then release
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
            resolveG = resolve;
        })

        /*
         *  ASK LIMIT
        */
        if(orderType == orderTypeEnum.LIMIT){

            // Check balance
            quantity = quantity as number;
            price = price as number;
            if(stockBalance.balance < quantity){
                resolveG();
                return{
                    error:true,
                    main:"Not enough stocks"
                }
            }

            stockBalance.balance -= quantity;
            stockBalance.lockedBalance += quantity;

            // Remove lock at the end
            resolveG();
            stockBalance.isLocked = null;
        }
        // Lock for the whole transaction if Market Order
        /*
        *  ASK MARKET
        */
        else{
            // If Quantity is givein subtract it now and release lock
            if(quantity != undefined){

                // Check balance
                quantity = quantity as number;
                if(stockBalance.balance < quantity){
                    resolveG();
                    return{
                        error:true,
                        main:"Not enough balance"
                    }
                }

                stockBalance.balance -= quantity;
                stockBalance.lockedBalance += quantity;
                // Remove lock at the end
                resolveG();
                stockBalance.isLocked = null;
            }
            // If price is given then don't release the lock
            else{
                // Send to order book now then release
            }
        }
    }
    
    return {
        error:false,
        main:resolveG
    }
}
