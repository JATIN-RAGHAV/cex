import type { User,Order } from "@cex/common/schemas";

export interface stockBalance{
    balance: Number;
    locked: Number;
}

export type stockMap = Map<string,stockBalance>;

export let USERS:Map<string,User> = new Map();

export const STOCKS = new Map([
    ["AXIS",{
        id: 1,
        title: "AXIS BANK",
    }],

    ["HDFC",{
        id: 2,
        title: "HDFC BANK",
    }],

    ["TATA",{
        id: 3,
        title: "TATA Steel",
    }]
]);

export const ORDERS:Map<Number,Order>= new Map(); // key is the price
// 

export const FILLS = [];
export const BALANCES:Map<string,stockMap> = new Map(); // { userId: { INR: {available, locked}, AXIS: {available, locked}, ... } }
export const ORDERBOOK = {
  AXIS: { bids: {}, asks: {} },
  HDFC: { bids: {}, asks: {} },
  TATA: { bids: {}, asks: {} },
};
