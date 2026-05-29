import { prisma } from "@cex/database";
import { orderType, perpSide, spotSide, type balances } from "./schemas";
import type { spotLimitOrder, spotMarketOrder } from "./zod";
import { getINR_ID } from "./variables";

export const mapToString = (map: Map<any, any>): string => {
    return JSON.stringify(mapToObject(map));
}

export const mapToObject = (val: any): any => {
    let returnObj: any = {};
    if (val instanceof Map) {
        for (const [key, value] of val) {
            if (typeof value != 'object') {
                returnObj[key] = value;
            }
            else {
                returnObj[key] = mapToObject(value);
            }
        }
    }
    else {
        for (const key in val) {
            if (typeof val[key] != 'object') {
                returnObj[key] = val[key];
            }
            else {
                returnObj[key] = mapToObject(val[key]);
            }
        }
    }
    return returnObj;
}

export const objectToMap = (json: any): Map<any, any> => {
    let map = new Map();
    for (const key in json) {
        if (typeof json[key] == 'object') {
            map.set(key, objectToMap(json[key]));
        } else {
            map.set(key, json[key]);
        }
    }
    return map;
}

export const stringToMap = (str: string): Map<any, any> => {
    return objectToMap(JSON.parse(str));
}

export const worstAcceptableSpotPrice = (slippage: number, marketPrice: number, orderType: spotSide | perpSide) => {
    /* For ASK the price is MarketPrice - 1% */
    console.log(slippage,marketPrice,orderType);
    if ([perpSide.LONG, spotSide.ASK].includes(orderType)) {
        return marketPrice * (100 + slippage) / 100;
    }
    /* For BID the price is MarketPrice + 1% */
    else {
        console.log(marketPrice * ((100-slippage)/100));
        return marketPrice * ((100 - slippage) / 100);
    }
}

/* This simply updates a user's balance after a fill is made.
 * We need to change their balance of the market and thier INR balance
 * ASK -> INR ↑ and Market balance ↓
 * BID -> INR ↓ and Market balacne ↑
*/

/* This variables needed to know to do this are:
 * 1. User Id
 * 2. Market name
 * 3. OrderSide
 * 4. Quantity
 * 5. Deal Price
 * 6. Entry Price
*/

/* 
 * For Taker we call this same function but the average price is the deal Price.
 * This could go a few ways.
 * 1. Either write this so that we have to call this after each fill made in the
 * orderbook.
 * 2. Or we keep some sort of average price or total price and after all 
 * the fills have been made we call this only once.
 *
 * Having average price for the fills is fine, since we can get the total
 * Amount spent or made by multiplying it by the quantity.
*/
export const updateUserBalanceAfterFill = async (userId: number,
    marketId: number,
    dealPrice: number,
    entryPrice: number,
    quantity: number,
    orderSide: spotSide | perpSide,
    BALANCES: balances) => {
    let balance = BALANCES.get(userId);
    if (balance == undefined) {
        return false;
    }

    const INR_ID = await getINR_ID();

    let stockBalance = balance.get(marketId);
    if (stockBalance == undefined) {
        return false;
    }
    let INRBalance = balance.get(INR_ID);
    if (INRBalance == undefined) {
        return false;
    }

    /* Update the stock balance and the INR balance */
    if (orderSide == spotSide.ASK) {
        INRBalance.balance += quantity * dealPrice;
        stockBalance.lockedBalance -= quantity;
    } else {
        INRBalance.lockedBalance -= quantity * entryPrice;
        INRBalance.balance += quantity * (entryPrice - dealPrice);
        stockBalance.balance += quantity;
    }

    return true;
}

export const getPriceLimitOrMarket = (order:spotMarketOrder | spotLimitOrder,marketPrice:number) => {
    if(order.orderType == orderType.MARKET){
        const {slippage} = order;
        console.log("slippage",slippage);
        return worstAcceptableSpotPrice(slippage,marketPrice,order.spotSide);
    }else{
        return order.price;
    }
}

export const createMarket = async(title:string,symbol:string,imageUrl:string)=>{
    const market = await prisma.market.create({
        data:{
            title,
            imageUrl,
            symbol
        }
    })
    return market.id;
}
