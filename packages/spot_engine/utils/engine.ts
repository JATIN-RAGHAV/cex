import type { spotFills } from "@cex/common/spotSchemas";
import { orderType as orderTypeEnum } from "@cex/common/commonSchemas";
import { spotSide as spotSideEnum} from "@cex/common/spotSchemas";
import { BALANCES, marketPrices, ORDERBOOK } from "../data/data";
import { updateUserBalanceAfterFill, worstAcceptableSlippagePrice } from "@cex/common/utils";
import type { spotLimitOrder, spotMarketOrder } from "@cex/common/zod";

/* 
 * Matches the order with the orderbook.
 * And update the orderbook and the maker's balances
 * and also taker's balances.
*/
export const matchOrder = async (order: spotMarketOrder | spotLimitOrder | null): Promise<{
    error: false,
    message: spotFills
} | {
    error: true,
    message: string
}> => {

    if (order == null) {
        return {
            error: true,
            message: "Order not sent"
        }
    }

    /* Gather data required */
    let { marketId, spotSide, quantity, userId, orderId, orderType } = order;
    /* In case of market price we get the price with slippage */
    let price = marketPrices.get(marketId) || 0;
    if (order.orderType == orderTypeEnum.MARKET) {
        const { slippage } = order;
        price = worstAcceptableSlippagePrice(slippage, price, order.spotSide);
    } else {
        price = order.price;
    }

    const balances = BALANCES.get(order.userId);
    if (balances == undefined) {
        return {
            error: true,
            message: "User Balances not found"
        }
    }

    /*
     * Fills which will be returned
    */
    let fills: spotFills = {
        orderId,
        totalQuantityFilled: 0,
        averagePrice: price,
        cancelledQuantity: 0,
        fills: [],
        marketId:marketId,

        error: false,
        message: "Noe error yet, Pheww!!!",
    }
    /* To canculate average price at the end */
    let totalAmountSpent_Received = 0;

    const marketOrderbook = ORDERBOOK.get(marketId);
    if (marketOrderbook == undefined) {
        return {
            error: true,
            message: "market not found on the orderbook."
        }
    }
    const orderBookSide = marketOrderbook[spotSide == spotSideEnum.ASK ? spotSideEnum.BID : spotSideEnum.ASK];

    /* Get Prices in a sorted way */
    let sortedPrices!: number[];
    if (spotSide == spotSideEnum.ASK) {
        /* For Ask sort the prices in Descending order */
        sortedPrices = [...orderBookSide.keys()].sort((a, b) => b - a);
    }
    else {
        /* For BID sort the prices in Ascending order */
        sortedPrices = [...orderBookSide.keys()].sort((a, b) => a - b);
    }
    let currentKeyIndex = 0;

    let remQuantity = quantity;
    /*
     * Variables to update after every fill
     * remQuantity
     * fills
     * currentKeyIndex
    */
    while (remQuantity > 0 && currentKeyIndex < sortedPrices.length) {
        const currentBestPrice = sortedPrices[currentKeyIndex++] as number;

        /* When the current best price is not good enough we break out. */
        const currentBestPriceNotOk = spotSide == spotSideEnum.ASK ?
            currentBestPrice < price :
            currentBestPrice > price;
        if (currentBestPriceNotOk) {
            break;
        }

        const currentBestPriceOrders = orderBookSide.get(currentBestPrice)!;

        /* Go through the users sitting on the orderbook at the current best price */
        for (const maker of currentBestPriceOrders.orders) {

            const dealQuantity = Math.min(maker.quantity, remQuantity);

            /* 
             * Make the swap happend between Maker and taker 
             * 1. Update Fills object
             * 2. Update remaing quantity
             * 3. Update Maker balance
            */

            fills.fills.push({
                makerOrderId: maker.orderId,
                takerOrderId: orderId,
                makerId: maker.userId,
                takerId: userId,
                price: currentBestPrice,
                quantity: dealQuantity,
            })
            fills.totalQuantityFilled += dealQuantity;
            totalAmountSpent_Received += dealQuantity * currentBestPrice;

            remQuantity -= dealQuantity;

            /* 
             * After a fill we gotta
             * 1. Update the maker's balance
             * 2. Remove their entry from orderbook
            */

            /* 
             * Function to update maker's Balance for their Market and INR
             * Current best Price is their entry price, since they sit at
             * their entry price.
            */
            updateUserBalanceAfterFill(maker.userId,
                marketId,
                currentBestPrice,
                currentBestPrice,
                dealQuantity,
                spotSide == spotSideEnum.ASK ? spotSideEnum.BID : spotSideEnum.ASK,
                BALANCES);

            /* 
             * Update Orderbook
            */

            currentBestPriceOrders.totalQuantity -= dealQuantity;

            if (dealQuantity == maker.quantity) {
                currentBestPriceOrders.orders.delete(maker);
            }
            else {
                currentBestPriceOrders.orders.delete(maker);
                currentBestPriceOrders.orders.add({
                    userId: maker.userId,
                    quantity: maker.quantity - dealQuantity,
                    orderId: maker.orderId
                })
            }

            if(currentBestPriceOrders.totalQuantity == 0){
                orderBookSide.delete(currentBestPrice);
            }

            /* If done then Get Out */
            if (remQuantity == 0) {
                break;
            }
        }
    }

    /* 
     * If Some Quantity remains then add to the orderbook in case of Limit
     * and add to cancelled quantity in case o fmarket order
    */
    if (remQuantity > 0 && orderType == orderTypeEnum.LIMIT) {

        let orderBookSideObj = marketOrderbook[spotSide];
        if (orderBookSideObj.has(price)) {
            let orderBookUserPrice = orderBookSideObj.get(price)!;
            orderBookUserPrice.totalQuantity += remQuantity;
            /* 
             * Just append the new remaining order here
            */
            orderBookUserPrice.orders.add({
                userId,
                quantity: remQuantity,
                orderId
            });
        }
        else {
            orderBookSideObj.set(price, {
                totalQuantity: remQuantity,
                orders: new Set([
                    {
                        userId,
                        quantity: remQuantity,
                        orderId
                    }
                ])
            })
        }
    } else {
        fills.cancelledQuantity = remQuantity;
    }

    /* Get the average price before returning. */
    fills.averagePrice = totalAmountSpent_Received / fills.totalQuantityFilled;

    return {
        error: false,
        message: fills
    }
}
