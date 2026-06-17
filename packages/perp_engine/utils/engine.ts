import type { perpLimitOrder, perpMarketOrder } from "@cex/common/zod";
import { MARKETS, ORDERBOOK } from "../database/memory";
import type { functionResponse } from "@cex/common/commonSchemas";
import type { perpEngineReponse } from "./schema";
import { getPriceLimitOrMarketPerp } from "@cex/common/utils";
import { perpSide as perpSideEnum } from "@cex/database/generated/prisma/enums";

export const perpEngine = (order:perpMarketOrder | perpLimitOrder):functionResponse<perpEngineReponse> => {
    /* 
     * 1. Get orderbook for the given market.
     * 2. Get and sort the prices in the orderbook in the right side.
     * 3. Go throught the orderbook till the current best price is acceptable.
    */

    const {marketId,perpSide} = order;

    const orderbook = ORDERBOOK.get(marketId);
    if(orderbook == undefined){
        return {
            error:true,
            response:"Orderbook for the market not found"
        }
    }

    const market = MARKETS.get(marketId);
    let marketPrice = 0;
    if(market == undefined){
        return {
            error:true,
            response:"market Not found"
        }
    }
    marketPrice = market.marketPrice;
    const price = getPriceLimitOrMarketPerp(order,marketPrice);
    const orderbookSide = perpSide == perpSideEnum.LONG ? 
        orderbook.LONG : orderbook.SHORT;
    let prices = orderbookSide.keys();

    return {
        error:false,
        response:{
            fills:[]
        }
    }
}
