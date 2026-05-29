import { config } from "dotenv";

if(process.env.NODE_ENV == "development"){
    config({
        path:"../../.env.development"
    })
}else{
    config({
        path:"../../.env.production"
    })
}

const DATABASE_URL_ENV = process.env.DATABASE_URL
if (!DATABASE_URL_ENV) {
    throw new Error('DATABASE_URL is not defined')
}

const DATABASE_URL = DATABASE_URL_ENV as string;

export {
    DATABASE_URL
};
