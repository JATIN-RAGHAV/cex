const jwt_secret_env = process.env.JWT_SECRET;
if(jwt_secret_env  === undefined){
    throw new Error('JWT_SECRET is not defined');
}
const jwt_secret = jwt_secret_env as string;

const DATABASE_URL_ENV = process.env.DATABASE_URL;
if(DATABASE_URL_ENV === undefined){
    throw new Error('DATABASE_URL_ENV is not defined');
}
const DATABASE_URL = DATABASE_URL_ENV as string;

const PORT_ENV = process.env.PORT;
if(PORT_ENV == undefined){
    throw new Error('PORT now found');
}
const PORT = PORT_ENV as string;

export {
    DATABASE_URL,
    PORT,
    jwt_secret,
}
