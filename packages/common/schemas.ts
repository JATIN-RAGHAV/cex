import type { makeOrder } from "./zod";

export interface User{
    username: string;
    hashedPassword: string;
    userId: string;
}

export enum orderSide{
    ASK = "ASK",
    BID = "BID"
}

export enum orderType{
    MARKET = "MARKET",
    LIMIT = "LIMIT"
}

export enum stocksAvailable{
    BTC = "BTC",
    ETH = "ETH",
    SOL = "SOL",
    INR = "INR"
}

export interface Order{
    userId: string;
    orderId: string;
    quantity: Number;
    price: Number;
    stock: string;
    orderSide: orderSide;
    orderType: orderType;
}

export interface fill{
    orderId: string;
    totalFilledQuantity: number;
    prices: {
        price:number,
        quantity:number
    }[]
}

export interface orderResponse{
    error:boolean,
    fill:fill,
    cancelled:number
}

export interface orderQueueItem extends makeOrder{
    orderId:string,
    filledQueueName:string
}
