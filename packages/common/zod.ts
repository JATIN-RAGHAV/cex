import * as z from "zod";
import { orderType } from "./commonSchemas";
import { spotSide } from "./spotSchemas";
import { perpSide } from "@cex/database/generated/prisma/enums";

export const userCreateZod = z.object({
    username: z.string().min(3, "has to min 3 characters").regex(/^[a-zA-Z0-9]+$/),
    password: z.string().min(8, "has to min 8 characters").regex(/^[a-zA-Z0-9]+$/),
});

/* 
 * Define Zod object for making Limit order and one for Market order
 * then create Zod Descriminated Union which does the validation for me
*/

/* 
 * Two kinds of orderTypes exist here, one is the types that comes from the 
 * Frontend which has to be validated by zod.
 * Then there is the final Order type which is created after adding extra stuff
 * in it. Like the orderId or created at time.
*/

/* Spot Order making types */

const createSpotMarketOrder = z.object({
    orderType: z.literal(orderType.MARKET),
    quantity: z.number(),
    slippage: z.number().min(0).max(100),
    marketId: z.number(),
    spotSide: z.enum(spotSide),
})

const createSpotLimitOrder = z.object({
    orderType: z.literal(orderType.LIMIT),
    quantity: z.number(),
    marketId: z.number(),
    spotSide: z.enum(spotSide),
    price: z.number(),
})

export const createSpotOrderZod = z.discriminatedUnion("orderType",[
    createSpotMarketOrder,
    createSpotLimitOrder
])

/* Spot Final order types. */

export interface spotMarketOrder extends z.infer<typeof createSpotMarketOrder>{
    orderId: number;
    userId: number;
    createdAt: string;
}

export interface spotLimitOrder extends z.infer<typeof createSpotLimitOrder>{
    orderId: number;
    userId: number;
    createdAt: string;
}

/* Perp Order making types */
export const createPerpLimitOrder = z.object({
    orderType: z.literal(orderType.LIMIT),
    quantity: z.number(),
    price: z.number(),
    margin: z.number(),
    marketId: z.number(),
    perpSide: z.enum(perpSide)
})

export const createPerpMarketOrder = z.object({
    orderType: z.literal(orderType.MARKET),
    slippage: z.number(),
    quantity: z.number(),
    margin: z.number(),
    marketId: z.number(),
    perpSide: z.enum(perpSide),
})

export const createPerpOrderZod = z.discriminatedUnion("orderType",[
    createPerpLimitOrder,
    createPerpMarketOrder
])

export interface perpLimitOrder extends z.infer<typeof createPerpLimitOrder>{
    createdAt:string,
    orderId:number,
    userId:number,
}

export interface perpMarketOrder extends z.infer<typeof createPerpMarketOrder>{
    createdAt:string,
    orderId:number,
    userId:number,
}

/* Perp Final order types. */
export const createMarketZod = z.object({
    symbol: z.string().length(3),
    title: z.string(),
    imageUrl: z.string()
})


export type createSpotOrder = z.infer<typeof createSpotOrderZod>;
export type createPerpOrder = z.infer<typeof createPerpOrderZod>;

export type createMarket = z.infer<typeof createMarketZod>;
