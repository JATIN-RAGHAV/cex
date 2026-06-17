import { type perpEngineRequest } from "@cex/common/perpSchemas";
import { MARKETS } from "../database/memory";
import { getLeverage, getUserINRBalance } from "./utils";
import { getPriceLimitOrMarketPerp } from "@cex/common/utils";
import type { functionResponse } from "@cex/common/commonSchemas";

export const validatePerpOrder = async (request:perpEngineRequest):Promise<
functionResponse> => {
    /* 
        * Validate the request here 
    * 1. Order can't be null
    * 2. Market must already exit
    * 3. The user should exist
    * 4. The user should have enough balance with the margin and leverage
    * 5. Since the margin is a more solid thing, so leverage will be 
    *    calculated here
    * 6. Leverage can't exceed the MAX Leverage.
        * 7. Reduce the margin from the balance.
        */

    if(request.order == null){
        return{
            error:true,
            response:"Order not sent."
        }
    }
    const {userId,marketId,margin,quantity} = request.order;

    /* The Market must already exist */
        const market = MARKETS.get(marketId);
    if(market == null){
        return {
            error:true,
            response:"Market doesn't exist."
        }
    }

    /* The Balance must be greater then the given Margin */
        const INRBalance = await getUserINRBalance(userId);
    if(INRBalance == null){
        return {
            error:true,
            response:"User balance not found."
        }
    }

    /* Await in case of a lock and then lock */
        if(INRBalance.isLocked != null){
        await INRBalance.isLocked;
    }

    let  resolve!:() => void;
    INRBalance.isLocked = new Promise<void>(res => {
        resolve = res;
    })

    /* If not enough balance then resolve and return */
            if(INRBalance.balance < margin){
        resolve();
    return{
        error:true,
        response:"Not enough balance to match the given Margin."
    }
    }else{
        /* Leverage can't exceede the given Limit. */
        const maxLeverage = market.maxLeverage;
        const marketPrice = market.marketPrice;
        /*
        * Price is needed to calculate leverage.
        * Incase of Limit Order, Price is given already.
        * But in case of Market Order we have we find price using
        * MarketPrice for that market and slippage.
        */
        let price = getPriceLimitOrMarketPerp(request.order,marketPrice);
    const leverage = getLeverage(margin,quantity,price);

    if(leverage > maxLeverage){
        return {
            error:true,
            response:"Max leverage exceeded"
        }
    }

    INRBalance.balance -= margin;
    INRBalance.lockedBalance += margin;
    resolve();
    }

    return{
        error:false,
        response:undefined
    }
}
