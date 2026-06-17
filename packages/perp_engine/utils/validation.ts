import { type perpEngineCall } from "@cex/common/perpSchemas";
import { BALANCES, MARKETS } from "../database/memory";
import { getLeverage, loadUser } from "./utils";
import { getPriceLimitOrMarketPerp } from "@cex/common/utils";
import type { functionResponse } from "@cex/common/commonSchemas";

export const validatePerpOrder = async (request:perpEngineCall):Promise<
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

    //     orderType: z.literal(orderType.LIMIT),
    //     quantity: z.number(),
    //     marketId: z.number(),
    //     perpSide: z.enum(perpSide),
    //     price: z.number()
    // })
    //
    // export const createPerpMarketOrder = z.object({
    //     orderType: z.literal(orderType.MARKET),
    //     slippage: z.number(),
    //     marketId: z.number(),
    //     perpSide: z.enum(perpSide),
    //     quantity: z.number(),


    /* The Balance must be greater then the given Margin */
    let userBalance = BALANCES.get(userId);
    if(userBalance == undefined){
        /* Maybe the user wans't loaded */
        loadUser(request.userId);
    }
    userBalance = BALANCES.get(userId);
    if(userBalance == undefined){
        return{
            error:true,
            response:"User not found on DB."
        }
    }

    /* Match the Margin with avaliable balance */
    const marketBalance = userBalance.get(marketId);
    if(marketBalance == undefined){
        return{
            error:true,
            response:`Market Balance not found for ${marketId}`
        }
    }

    /* Await in case of a lock and then lock */
    if(marketBalance.isLocked != null){
        await marketBalance.isLocked;
    }

    let  resolve!:() => void;
    marketBalance.isLocked = new Promise<void>(res => {
        resolve = res;
    })

    /* If not enough balance then resolve and return */
    if(marketBalance.balance < margin){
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

        marketBalance.balance -= margin;
        marketBalance.lockedBalance += margin;
        resolve();
    }

    return{
        error:false,
        response:undefined
    }
}
