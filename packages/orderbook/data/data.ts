import { stocksAvailable, type Order } from "@cex/common/schemas";
import { orderSide } from "@cex/common/schemas";

export type orderBooks = Map<
stocksAvailable,{
    [orderSide.ASK]:Map<number,number>,
    [orderSide.BID]:Map<number,number>
}>;

export let marketPrice = 0;

export const ORDERBOOK:orderBooks = new Map()

export const initOrderBook = () => {
    for(const stock of Object.values(stocksAvailable)){
        ORDERBOOK.set(stock, {
            [orderSide.ASK]:new Map(),
            [orderSide.BID]:new Map(),
        });
    }
}

export const ORDERS:Map<Number,Order>= new Map(); // key is the price
