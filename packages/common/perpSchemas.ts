import type { perpSide } from "@cex/database/generated/prisma/enums"
import type { addUserOnEngine, engineRequestType, onRamp } from "./commonSchemas"
import type { perpLimitOrder, perpMarketOrder } from "./zod"

/* Interfaces for Backend to Perp Engine. */
export interface perpLoopbackRequest {
    requestType: engineRequestType,
    userId: number,

    order: perpMarketOrder | perpLimitOrder | null,

    onRamp: onRamp | null,

    addUser: addUserOnEngine | null,

    cancelOrderId: number | null

    createMarket:{
        id:number,
        title:string,
        symbol:string,
    } | null
}
export interface perpEngineRequest extends perpLoopbackRequest{
    filledQueueName:string,
}


/* Interfaces for Perp Engine to Liquidation Engine */
export interface perpFill {
    makerId:number,
    takerId:number,
    makerOrderId:number,
    takerOrderId:number,
    quantity:number,
    price:number
    takerSide:perpSide,
}
export interface liquidationEngineRequest {
    fills:perpFill[],
    /* Should the position for some user be added to position Queue */
    pushPositions:boolean,
    /* Whose position should be added to Queue */
    userId:number
}

/* Interfaces for Liquidation Engine to Backend */
export interface position {
    quantity:number,
    side:perpSide,
    price:number,
    stock:number,
    margin:number,
}
export interface positionToBackend extends position{
    orderId:number
}
