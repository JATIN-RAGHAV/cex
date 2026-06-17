import { engineRequestType } from "@cex/common/commonSchemas";
import type { spotEngineCall } from "@cex/common/spotSchemas";
import redisClient, { putOnFillsQueue } from "./data/redis";
import { spot_order_queue } from "@cex/common/variables";
import { validateCexOrder } from "./utils/cex";
import type { spotFills } from "@cex/common/spotSchemas";
import { matchOrder } from "./utils/engine";
import { initSpotEngine } from "./utils/init";
import { updateUserBalanceAfterFill } from "@cex/common/utils";
import { getPriceLimitOrMarketSpot } from "@cex/common/utils";
import { BALANCES, marketPrices } from "./data/data";
import { printOrderBook } from "./utils/utils";

initSpotEngine();
while (true) {
    const orderItem = await redisClient.brPop(spot_order_queue, 10000);

    if (orderItem == null) {
        continue;
    }

    const request = (JSON.parse(orderItem.element)) as spotEngineCall;

    switch (request.requestType) {
        case engineRequestType.ORDER: {

            const { order } = request;

            /* Get data and verify order type and and user balance */
            if (order == null) {
                continue;
            }
            const { error, message } = await validateCexOrder(order);

            if (error) {
                let fill: spotFills = {
                    orderId: order.orderId,
                    totalQuantityFilled: 0,
                    averagePrice: 0,
                    cancelledQuantity: order.quantity,
                    fills: [],
                    marketId: order.marketId,

                    error: true,
                    message,
                }
            redisClient.lPush(request.filledQueueName, JSON.stringify(fill));
                continue;
            }

            /* Run the matching engine */
            const match = await matchOrder(request.order);

            /* Return immediately in case of error. */
            if (match.error == true) {
                let fill: spotFills = {
                    orderId: order.orderId,
                    totalQuantityFilled: 0,
                    averagePrice: 0,
                    cancelledQuantity: 0,
                    fills: [],
                    marketId: order.marketId,

                    error: true,
                    message: "Couln't make a match",
                }
                redisClient.lPush(request.filledQueueName, JSON.stringify(fill));
                continue;
            }

            /*
            * Update the Taker's Balance
            */
            let price = getPriceLimitOrMarketSpot(order,
            marketPrices.get(order.marketId) || 0);
            updateUserBalanceAfterFill(
                request.userId,
                order.marketId,
                match.message.averagePrice,
                price,
                match.message.totalQuantityFilled,
                order.spotSide,
                BALANCES);


            /* Send back the fills */
            putOnFillsQueue(request.filledQueueName,match.message);
            printOrderBook(match.message.marketId);

            /* TODO: put balances to DB and Orderbook to redis publish */
            break;
        }

        /* Complete these conditions too */
        case engineRequestType.ONRAMP: {
            break;
        }
        /* Doesn't send response back to the Backend. */
        case engineRequestType.CREATEUSER: {
            break;
        }
        /* Does send response back to the user. */
        case engineRequestType.CANCELORDER: {
            break;
        }
        /* Doesn't send response back to the backend. */
        case engineRequestType.CREATEMARKET: {
            if (request.createMarket == null) {
                continue;
            }

            break;
        }
    }
}
