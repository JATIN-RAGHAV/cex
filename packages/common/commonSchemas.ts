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

export interface User{
    username: string;
    hashedPassword: string;
    userId: string;
}

export interface onRamp{
    stock:string,
    wallet:walletType,
    change:number,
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

/* Balances for an Individual stock */
export interface stockBalance{
    balance: number;
    lockedBalance: number;
    isLocked: Promise<void> | null;
}

/* key is the id of the stock */
export type stocksBalance = Map<number,stockBalance>;

/* Key is userId */
export type balances=Map<number,stocksBalance>;

/*
 * This is needed incase of ADL, when we gotta find
*/

export interface redisQueueItem {
    error:boolean,
    message:{}
}

/* This is what someone sitting on the orderbook looks like. */
export type orderbookOrder = Set<{
    userId: number,
    quantity: number,
    orderId: number
}>;

export type functionResponse<T = undefined> = {
    error:true,
    response:string
} | {
    error:false,
    response:T
}
