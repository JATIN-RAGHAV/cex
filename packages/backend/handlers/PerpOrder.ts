import { createPerpOrderZod } from "@cex/common/zod"
import type { Response, Request } from "express";
import { perpLoopback } from "../utils/perp";

export const perpOrderHandler = async (req:Request, res:Response) => {

    const {userId} = req.user;

    /* Validate order format and then move forward */
    const result = createPerpOrderZod.safeParse(req.body);
    if(result.error){
        res.send({
            error:true,
            message:result.error.message
        })
        return;
    }

    console.log("Input type validated")
    const positionReponse = await perpLoopback(userId,result.data);
    console.log("Request sent tot he engine");

    if(positionReponse.error){
        res.status(400).send({
            message:positionReponse.message
        })
        return;
    }

    /* Check for errors */
    /* 
     * Send to loopback queue.
     * Get back Positions.
     * Send response back to user. 
    */

    res.send({
        positionReponse
    })
}
