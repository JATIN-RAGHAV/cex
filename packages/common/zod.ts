import * as z from "zod";
import { orderType,orderSide, stocksAvailable } from "./schemas";

export const userCreateZod = z.object({
    username: z.string().min(3,"has to min 3 characters").regex(/^[a-zA-Z0-9]+$/),
    password: z.string().min(8,"has to min 8 characters").regex(/^[a-zA-Z0-9]+$/),
}); 


export const makeOrderZod = z.object({
    quantity: z.number().optional(),
    price: z.number().optional(),
    stock: z.enum(stocksAvailable),
    orderSide: z.enum(orderSide),
    orderType: z.enum(orderType)
}).refine((data) => {
    return data.quantity != undefined || data.price != undefined;
},"Must either give price or quantity");

export type makeOrder = z.infer<typeof makeOrderZod>;
