import * as z from "zod";
import { orderType,orderSide } from "./schemas";

export const userCreateZod = z.object({
    username: z.string().min(3,"has to min 3 characters").regex(/^[a-zA-Z0-9]+$/),
    password: z.string().min(8,"has to min 8 characters").regex(/^[a-zA-Z0-9]+$/),
}); 


export const makeOrderZod = z.object({
    quantity: z.number(),
    price: z.number().optional(),
    stock: z.string(),
    orderSide: z.enum(orderSide),
    orderType: z.enum(orderType)
})

export type makeOrder = z.infer<typeof makeOrderZod>;
