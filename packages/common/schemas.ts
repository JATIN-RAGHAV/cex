import type { spotLimitOrder, spotMarketOrder } from "./zod";

export interface User{
    username: string;
    hashedPassword: string;
    userId: string;
}

export enum spotSide{
    ASK = "ASK",
    BID = "BID"
}

export enum perpSide{
    LONG = "LONG",
    SHORT = "SHORT"
}

export enum orderType{
    MARKET = "MARKET",
    LIMIT = "LIMIT"
}

export enum engineRequestType{
    CREATEUSER="CREATEUSER",
    CREATEMARKET="CREATEMARKET",
    ONRAMP="ONRAMP",
    ORDER="ORDER",
    CANCELORDER="CANCELORDER",
}

export enum walletType{
    MAIN="MAIN",
    SPOT="SPOT",
    PERP="PERP"
}

export interface Order{
    userId: string;
    orderId: string;
    quantity: Number;
    price: Number;
    stock: string;
    orderSide: spotSide;
    orderType: orderType;
}

export interface spotFills{
    orderId:number

    fills:spotFill[],
    totalQuantityFilled:number
    averagePrice:number
    cancelledQuantity:number
    marketId:number

    error:boolean; // For indicating problems in balance checking
    message:string;// Msg for problems
}

export interface spotFill{
    makerOrderId: number;
    takerOrderId: number;
    makerId: number;
    takerId: number;

    price:number;
    quantity: number;
}

export interface onRamp{
    stock:string,
    wallet:walletType,
    change:number,
}

export interface addUserOnEngine{
    userId:string,
    stocksBalance: stocksBalance
}

/*
 * 
 * 4 types of request could be sent to the engine
 * 1-> Make Order
 * 2-> Add new User
 * 3-> update userBalance
 * 4-> cancel Order
 * 
*/

export interface spotLoopbackCall{
    userId: number
    requestType:engineRequestType 

    order: spotMarketOrder | spotLimitOrder | null,

    onRamp: onRamp | null,

    addUser: addUserOnEngine| null,

    cancelOrderId: string | null

    createMarket: {
        id:number,
        title:string,
        symbol:string,
    } | null
}   

export interface spotEngineCall extends spotLoopbackCall{
    filledQueueName:string,
}

export interface perpLoopbackCall {
    requestType: engineRequestType,
    userId: number,
}

/* Balances for an Individual stock */
export interface stockBalance{
    balance: number;
    lockedBalance: number;
    isLocked: Promise<void> | null;
}

/* key is the name of the stock */
export type stocksBalance = Map<number,stockBalance>;

/* Key is userId */
export type balances=Map<number,stocksBalance>;

/*
 * This is needed incase of ADL, when we gotta find
*/
export interface position{
    quantity:number,
    side:perpSide,
    price:number,
    stock:string
}

export interface positions {
    [perpSide.LONG]:position[],
    [perpSide.SHORT]:position[]
}

export interface createSpotOrderResponse{
    error:boolean,
    fills:spotFills,
}

export interface redisQueueItem {
    error:boolean,
    message:{}
}
