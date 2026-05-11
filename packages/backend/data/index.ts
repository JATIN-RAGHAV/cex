import { type User,type Order,stocksAvailable } from "@cex/common/schemas";


// balance for an individual stock
export interface stockBalance{
    balance: number;
    lockedBalance: number;
    isLocked: Promise<boolean> | null;
}

// Key is the name of the stock
export type stocksBalance = Map<stocksAvailable,stockBalance>;

export let USERS:Map<string,User> = new Map();

export const STOCKS = new Map([
    [stocksAvailable.BTC,{
        id: 1,
        title: "Bitcoin",
    }],

    [stocksAvailable.ETH,{
        id: 2,
        title: "Etherium",
    }],

    [stocksAvailable.SOL,{
        id: 3,
        title: "Solana",
    }],

    [stocksAvailable.INR,{
        id: 4,
        title: "Indian Ruppia",
    }]
]);

export const ORDERS:Map<Number,Order>= new Map(); // key is the price
// 

export const FILLS = [];
// Key is userId
export const BALANCES:Map<string,stocksBalance> = new Map(); // { userId: { INR: {available, locked}, AXIS: {available, locked}, ... } }
export const ORDERBOOK = {
  AXIS: { bids: {}, asks: {} },
  HDFC: { bids: {}, asks: {} },
  TATA: { bids: {}, asks: {} },
};
