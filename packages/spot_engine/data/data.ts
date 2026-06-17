import { type balances, type orderbookOrder } from "@cex/common/commonSchemas";
import { spotSide } from "@cex/common/spotSchemas";
import type { Market } from "@cex/database/generated/prisma/client";


/* Top level key is the Market ID */
export type orderBook = Map<
    number, {
        [spotSide.ASK]: Map<number, { /* Key is the Price */
            totalQuantity: number,
            orders: Set<orderbookOrder>
        }>,
        [spotSide.BID]: Map<number, { /* Key is the Price */
            totalQuantity: number,
            orders: Set<orderbookOrder>
        }>,
    }>;

/* Market prices for markets */
export const marketPrices = new Map<number,number>();

/* 
 * Initially when the engine starts we always have INR since they are the only
 * Market/Stock which are gonna be directly referenced.
 * All the rest of the keys are MarketIds
*/
/* Key is the Market ID */
export let MARKETS: Map<number, Market> = new Map();

export const ORDERBOOK: orderBook = new Map()

export const initOrderBook = () => {
    for (const [market, _] of MARKETS) {
        ORDERBOOK.set(market, {
            [spotSide.ASK]: new Map(),
            [spotSide.BID]: new Map(),
        });
    }
}

// /* Key is the marketId */
// export const ORDERS: Map<Number, Order> = new Map();

export const BALANCES: balances = new Map();
