import type { perpLimitOrder, perpMarketOrder } from "@cex/common/zod";
import { MARKETS, ORDERBOOK } from "../database/memory";
import {type functionResponse, type orderbookOrder ,orderType as orderTypeEnum} from "@cex/common/commonSchemas";
import type { perpEngineReponse } from "./schema";
import { getPriceLimitOrMarketPerp } from "@cex/common/utils";
import { perpSide as perpSideEnum } from "@cex/database/generated/prisma/enums";
import type { perpFill } from "@cex/common/perpSchemas";
import { getMaxLeveragePrice } from "./utils";

export const perpEngine = (order:perpMarketOrder | perpLimitOrder) :
functionResponse<perpEngineReponse> => {
    /* 
     * 1. Get orderbook for the given market.
     * 2. Get and sort the prices in the orderbook in the right side.
     * 3. Go throught the orderbook till the current best price is acceptable.
    */

    const {marketId,perpSide,userId,orderId,margin,orderType} = order;

    const orderbook = ORDERBOOK.get(marketId);
    if(orderbook == undefined){
        return {
            error:true,
            response:"Orderbook for the market not found"
        }
    }

    const market = MARKETS.get(marketId);
    let marketPrice = 0;
    if(market == undefined){
        return {
            error:true,
            response:"market Not found"
        }
    }

    marketPrice = market.marketPrice;
    const price = getPriceLimitOrMarketPerp(order,marketPrice);
    const orderbookSide = perpSide == perpSideEnum.LONG ? 
        orderbook.LONG : orderbook.SHORT;

    /*  
     * Prices are going to be sorted in ascending order in case of a LONG
     * and in case of SHORT the best prices are the highest ones.
    */
    let sortedPrices = [...orderbookSide.keys()].sort((a,b) => {
        if(perpSide == perpSideEnum.LONG){
            return a-b;
        }else{
            return b-a;
        }
    });

    /* Only variables which change. */
    let remainingQuantity = order.quantity;
    let fills:perpFill[] = [];
    let cancelledQuantity = 0;
    let go = false;

    /*
     * For SHORT the higher the price the better.
     * But higher price increases the leverage.
     * So we gotta start at a price that is greater or equal to give price,
     * but doesn't increase the leverage too much.
     * 
     * While validating the order we already checked the lower price limit
     * which is the price given. But the upper Limit can be gotten by 
     * getMaxLeveragePrice function.
    */
    let currentBestIndex = 0;
    if(perpSide == perpSideEnum.SHORT){
        const maxLeveragePrice = getMaxLeveragePrice(
            marketId,remainingQuantity,margin
        );
        if(maxLeveragePrice != null){
            for(;currentBestIndex<sortedPrices.length;currentBestIndex++){
                const currentBestPrice = sortedPrices[currentBestIndex] as number;
                if(currentBestPrice > maxLeveragePrice){
                    break;
                }
            }
        }
    }


    for(;currentBestIndex < sortedPrices.length && remainingQuantity > 0 && go;
    currentBestIndex++){
        /* 
         * Keep the loop running till there is some quantity remaining to be
         * filled and the best price is acceptable.
        */
        const currentBestPrice = sortedPrices[currentBestIndex] != undefined ? 
            sortedPrices[currentBestIndex]:
            perpSide == perpSideEnum.LONG ? 
                price + 1:
                price - 1;

        const isBestPriceAcceptable = perpSide == perpSideEnum.LONG ? 
            currentBestPrice <= price:
            currentBestPrice >= price;

        if(!isBestPriceAcceptable){
            break;
        }

        /* 
         * If current best price is acceptable then start making fills.
        */
        const currentBestOrders = orderbookSide.get(currentBestPrice);
        if(currentBestOrders == undefined){
            continue;
        }

        /* 
         * Creating fills of users sitting at the best price.
        */
        let ordersToRemove:orderbookOrder[] = [];
        for(const order of currentBestOrders.orders){


            const {orderId:makerOrderId,userId:makerId,quantity:makerQuantity} 
                = order;
            const dealQuantity = Math.min(makerQuantity, remainingQuantity);


            /* Update fills */
            const fill:perpFill= {
                makerId: makerId,
                takerId: userId,

                makerOrderId: makerOrderId,
                takerOrderId: orderId,

                quantity:dealQuantity,
                price:currentBestPrice,

                takerSide:perpSide
            };
            fills.push(fill);

            /* Update Remaining Quantity */
            remainingQuantity -= dealQuantity;

            /* Update OrderBook */
            currentBestOrders.totalQuantity -= dealQuantity;
            if(dealQuantity == makerQuantity){
                ordersToRemove.push(order);
            }else{
                order.quantity -= dealQuantity;
            }
        }

        if(currentBestOrders.totalQuantity == 0){
            orderbookSide.delete(currentBestPrice);
        }else{
            for(const order of ordersToRemove){
                currentBestOrders.orders.delete(order);
            }
        }
        currentBestIndex++;
    }

    /* In case of Limit order add the remaining quantity to the orderbook */
    if(orderType == orderTypeEnum.LIMIT){
        const orderBookSide = orderbook[perpSide];

        const ordersAtGivePrice = orderBookSide.get(price);
        if(ordersAtGivePrice != undefined){
            ordersAtGivePrice.totalQuantity += remainingQuantity;
            ordersAtGivePrice.orders.add({
                userId:userId,
                orderId:orderId,
                quantity:remainingQuantity
            })
        }
    }
    /* In case of Market Order cancel the remaining order. */
    else{
        cancelledQuantity = remainingQuantity;
    }

    return {
        error:false,
        response:{
            fills,
            cancelledQuantity
        }
    }
}
