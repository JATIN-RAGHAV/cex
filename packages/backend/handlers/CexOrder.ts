import type {Request, Response}from "express";
import { createSpotOrderZod } from "@cex/common/zod";
import type { createSpotOrderResponse } from "@cex/common/schemas";
import { cexOrderLoopback } from "../utils/cex";

export const spotOrderHandler = async (req:Request, res:Response) => {

    /* Validate order schema */
    const result = createSpotOrderZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:JSON.parse(result.error.message)
        })
        return;
    }
    
    /*
    * We wait here, since we need the filled
    * quantity to send back to the user in this same request.
    */
    const fills = await cexOrderLoopback(
        req.user.userId,
        result.data
    );

    if(fills.error){
        res.status(500).send({
            error:true,
            message:'this is the errro',
            fill: fills
        })
        return
    }

    const orderResponse:createSpotOrderResponse= {
        error: false,
        fills:fills,
    };

    res.send(orderResponse);

    /* TODO: save orders and fills on the DB */
}
