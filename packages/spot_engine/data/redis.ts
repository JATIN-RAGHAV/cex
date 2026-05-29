import redis from "redis";
import { REDIS_SPOT_URL} from "@cex/common/config";
import type { spotFills } from "@cex/common/schemas";

const redisClient = redis.createClient({
   url: REDIS_SPOT_URL
});
redisClient.connect();

/* This is needed to fix the payload type */
export const putOnFillsQueue = (queueName:string,payload:spotFills) => {
    redisClient.lPush(queueName,JSON.stringify(payload));
}

export default redisClient;
