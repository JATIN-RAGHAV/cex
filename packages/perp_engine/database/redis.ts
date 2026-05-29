import redis from "redis";
import {REDIS_PERP_URL} from "@cex/common/config";

export const redisClient = redis.createClient({
    url: REDIS_PERP_URL
});
