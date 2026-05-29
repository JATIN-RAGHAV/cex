import { PrismaClient, type Market } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { DATABASE_URL } from "./config";

const adapter = new PrismaPg({ connectionString:DATABASE_URL });
export const prisma = new PrismaClient({ adapter });

let markets:Market[] = [];

export const getMarkets = async ():Promise<Market[]> => {
    if(markets.length == 0){
        markets = await prisma.market.findMany();
    }
    return markets;
}
