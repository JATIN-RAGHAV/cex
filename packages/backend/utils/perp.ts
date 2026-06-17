import { getRandomId } from "./utils";
import { waitForPerpOrderCompletion } from "./asyncAwait";
import type { createPerpOrder } from "@cex/common/zod";
import { redisClient } from "../data/redis";
import { perp_order_queue } from "@cex/common/variables";
import { perpFilledQueueName } from "./variables";
import {engineRequestType, type functionResponse} from "@cex/common/commonSchemas";
import type {perpEngineCall, positionResponse} from "@cex/common/perpSchemas";

export const perpLoopback = async (userId:number,order:createPerpOrder):Promise<functionResponse<positionResponse>> => {
    /* Get orderId and set it in the map */
    const orderId = getRandomId(10);

    let orderQueueItem: perpEngineCall = {
        userId,
        requestType: engineRequestType.ORDER,

        order: {
            ...order,
            userId,
            orderId,
            createdAt: Date.now().toString()
        },

        filledQueueName: perpFilledQueueName,
        onRamp: null,
        addUser: null,
        cancelOrderId: null,
        createMarket: null
    };
    const positionPromise = waitForPerpOrderCompletion(orderId);

    /* Push to redis Queue */
    redisClient.lPush(perp_order_queue,JSON.stringify(orderQueueItem));

    return await positionPromise;
}
