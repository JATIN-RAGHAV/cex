import type { addUserOnEngine, engineRequestType, onRamp, orderType } from "./commonSchemas";
import type { spotLimitOrder, spotMarketOrder } from "./zod";

export enum spotSide{
    ASK = "ASK",
    BID = "BID"
}

export interface spotOrder{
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

    error:boolean; /* For indicating problems in balance checking */
    message:string;/* Msg for problems */
}

export interface spotFill{
    makerOrderId: number;
    takerOrderId: number;
    makerId: number;
    takerId: number;

    price:number;
    quantity: number;
}

/*
 * 4 types of request could be sent to the engine
 * 1-> Make Order
 * 2-> Add new User
 * 3-> update userBalance
 * 4-> cancel Order
*/

export interface spotLoopbackCall{
    userId: number
    requestType:engineRequestType

    order: spotMarketOrder | spotLimitOrder | null,

    onRamp: onRamp | null,

    addUser: addUserOnEngine | null,

    cancelOrderId: number | null

    createMarket: {
        id:number,
        title:string,
        symbol:string,
    } | null
}   

export interface spotEngineCall extends spotLoopbackCall{
    filledQueueName:string,
}




export interface createSpotOrderResponse{
    error:boolean,
    fills:spotFills,
}

