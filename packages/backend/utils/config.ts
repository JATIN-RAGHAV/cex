export const jwt_secret = process.env.JWT_SECRET;
if(jwt_secret === undefined){
    throw new Error('JWT_SECRET is not defined');
}
