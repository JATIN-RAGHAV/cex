import * as z from "zod";
import { orderType, perpSide, spotSide } from "./schemas";

export const userCreateZod = z.object({
    username: z.string().min(3, "has to min 3 characters").regex(/^[a-zA-Z0-9]+$/),
    password: z.string().min(8, "has to min 8 characters").regex(/^[a-zA-Z0-9]+$/),
});

/* 
 *
 * Define Zod object for making Limit order and one for Market order
 * then create Zod Descriminated Union which does the validation for me
 *
*/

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

export const createMarketZod = z.object({
    symbol: z.string().length(3),
    title: z.string(),
    imageUrl: z.string()
})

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

export type createSpotOrder = z.infer<typeof createSpotOrderZod>;

export type createMarket = z.infer<typeof createMarketZod>;

export const createPositionZod = z.object({
    quantity: z.number(),
    price: z.number(),
    market: z.string(),
    orderSide: z.enum(perpSide),
    ordertype: z.enum(orderType)
})

export type createPosition = z.infer<typeof createPositionZod>;
