import redis from "redis";
import {REDIS_PERP_URL} from "@cex/common/config";

const redisClient = redis.createClient({
    url: REDIS_PERP_URL
});

redisClient.connect();

export {
    redisClient
}
