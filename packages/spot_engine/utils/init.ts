import { spotSide, type stocksBalance } from "@cex/common/schemas";
import { BALANCES, marketPrices, MARKETS, ORDERBOOK } from "../data/data"
import { getMarkets, prisma } from "@cex/database";
import { config } from "dotenv";

export const initSpotEngine = async() => {
    /* Get Markets */
    const initMarkets = await getMarkets();
    for(const market of initMarkets){
        MARKETS.set(market.id,market);
    /* Make some initial Market Prices */
        marketPrices.set(market.id,3);
    }
    console.log("Loaded Markets");


    /* User Spot Balances */
    const users = await prisma.user.findMany({
        include:{
            marketBalances:true
        }
    });
    for(const user of users){
        let mp:stocksBalance = new Map();
        for(const stock of user.marketBalances){
            mp.set(stock.marketId,{
                balance:stock.spotBalance,
                lockedBalance:0,
                isLocked:null
            })
        }
        BALANCES.set(user.id,mp);
    }
    console.log("Loaded Balances.");

    /* Setup Orderbook */
    for(const [market,_] of MARKETS){
        ORDERBOOK.set(market,{
            [spotSide.ASK]:new Map(),
            [spotSide.BID]:new Map()
        });
    }
    console.log("Initialised Orderbook.")

    /* Load env variables from global level */
    if(process.env.NODE_ENV == "development"){
        config({
            path:"../../../.env.development"
        });
    }else{
        config({
            path:"../../../.env.production"
        })
    }
    console.log("Loaded Env Variables.")
}
