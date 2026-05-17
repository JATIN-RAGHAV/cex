import redis from "redis";
import { REDIS_URL } from "@cex/common/config";


const redisClient = redis.createClient({
   url: REDIS_URL
});
redisClient.connect();

const orderCompleteQueueReader = redis.createClient({
    url: REDIS_URL
})
orderCompleteQueueReader.connect();

export {
    redisClient,
    orderCompleteQueueReader
}
