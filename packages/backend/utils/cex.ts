import { engineRequestType, type spotEngineCall, type spotFills } from "@cex/common/schemas";
import { spotFilledQueueName } from "./variables";
import { waitForCexOrderCompletition } from "./asyncAwait";
import { redisClient } from "../data/redis";
import { spot_order_queue } from "@cex/common/variables";
import type { createSpotOrder } from "@cex/common/zod";
import { getRandomId } from "../utils/utils";

export const cexOrderLoopback = async (userId: number, order: createSpotOrder): Promise<spotFills> => {

    const orderId = getRandomId(10);
    console.log("orderId", orderId)

    let orderQueueItem: spotEngineCall = {
        userId,
        requestType: engineRequestType.ORDER,

        order: {
            ...order,
            userId,
            orderId,
            createdAt: Date.now().toString()
        },

        filledQueueName: spotFilledQueueName,
        onRamp: null,
        addUser: null,
        cancelOrderId: null,
        createMarket: null
    };

    const fillPromise = waitForCexOrderCompletition(orderId);
    console.log("Id Added to in memory map")

    /* Put on Queue */
    redisClient.lPush(spot_order_queue, JSON.stringify(orderQueueItem));
    console.log("Request sent to the queue and awaiting response")

    /* Wait for the resposne to come back */
    const fill = await fillPromise;
    console.log("Response received");
    return fill;
}
