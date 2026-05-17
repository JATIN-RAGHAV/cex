import type { fill, orderQueueItem } from "@cex/common/schemas";
import { initOrderBook, ORDERBOOK } from "./data/data";
import redisClient from "./data/redis";
import { orderQueueName } from "@cex/common/variables";

initOrderBook();

// Get the orde
while(true){
    const orderItem = await redisClient.brPop(orderQueueName, 10000);

    if(orderItem == null){
        continue;
    }

    const order = (JSON.parse(orderItem.element)) as orderQueueItem;

    const fill: fill={
        orderId:order.orderId,
        totalFilledQuantity:2,
        prices:[]
    }

    redisClient.lPush(order.filledQueueName,JSON.stringify(fill));
    console.log(ORDERBOOK)
}
