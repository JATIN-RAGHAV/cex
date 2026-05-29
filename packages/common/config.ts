export const REDIS_SPOT_URL = process.env.REDIS_SPOT_URL;
if(REDIS_SPOT_URL === undefined){
    throw new Error('REDIS_URL is not defined');
}

export const REDIS_PERP_URL = process.env.REDIS_PERP_URL;
if(REDIS_PERP_URL === undefined){
    throw new Error('REDIS_URL is not defined');
}
