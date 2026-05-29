import { type balances, type Order, spotSide } from "@cex/common/schemas";
import type { Market } from "@cex/database/generated/prisma/client";

/* This is what someone sitting on the orderbook looks like. */
export type orderbookOrder = Set<{
    userId: number,
    quantity: number,
    orderId: number
}>;

/* Top level key is the Market ID */
export type orderBooks = Map<
    number, {
        [spotSide.ASK]: Map<number, { /* Key is the Price */
            totalQuantity: number,
            orders: orderbookOrder
        }>,
        [spotSide.BID]: Map<number, { /* Key is the Price */
            totalQuantity: number,
            orders: orderbookOrder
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

export const ORDERBOOK: orderBooks = new Map()

export const initOrderBook = () => {
    for (const [market, _] of MARKETS) {
        ORDERBOOK.set(market, {
            [spotSide.ASK]: new Map(),
            [spotSide.BID]: new Map(),
        });
    }
}

/* Key is the marketId */
export const ORDERS: Map<Number, Order> = new Map();

export const BALANCES: balances = new Map();
