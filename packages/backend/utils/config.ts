export const jwt_secret = process.env.JWT_SECRET;
if(jwt_secret === undefined){
    throw new Error('JWT_SECRET is not defined');
}

export const REDIS_URL = process.env.REDIS_URL;
if(REDIS_URL === undefined){
    throw new Error('REDIS_URL is not defined');
}
