export const REDIS_URL = process.env.REDIS_URL;
if(REDIS_URL === undefined){
    throw new Error('REDIS_URL is not defined');
}
