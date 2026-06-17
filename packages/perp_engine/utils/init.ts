import type { stocksBalance } from "@cex/common/schemas";
import { prisma } from "../../database";
import { BALANCES, marketPrices, MARKETS, ORDERBOOK } from "../database/memory";
import { perpSide } from "../../database/generated/prisma/enums";
import { config } from "dotenv";
import { loadUserBalances } from "./utils";

export const init = async() => {
    /* 
     * Load setup from database and construct stuff. 
     *
     * 1. User data
     * 2. Market Data
     * 3. Construct Orderbook
     * 4. Update Balances
     * 5. Load env variables
    */

    const markets = await prisma.market.findMany();

    /* Get the markets and load them */
    for(const market of markets){
        MARKETS.set(market.id,market);
        /* Initial random prices for markets */
        marketPrices.set(market.id,3);
    }

    /* Get the users and load their prices for the avaliable markets. */
    const users = await prisma.user.findMany({
        include:{
            marketBalances:true
        }
    });
    for(const user of users){

        loadUserBalances(user.id,user.marketBalances);
    }

    /* Construct orderbook */
    for(const market of markets){
        ORDERBOOK.set(market.id,{
            [perpSide.SHORT]:new Map(),
            [perpSide.LONG]:new Map()
        })
    }

    /* Load env variables */
    if(process.env.NODE_ENV == "development"){
        config({path:"../../../.env.development"});
    }else if(process.env.NODE_ENV == "production"){
        config({path:"../../../.env.production"});
    }

    console.log("Perp Engine running")
}
