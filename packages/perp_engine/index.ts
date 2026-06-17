import { perp_order_queue } from "@cex/common/variables";
import { redisClient } from "./database/redis";
import { engineRequestType } from "@cex/common/commonSchemas";
import type { perpEngineRequest } from "@cex/common/perpSchemas";
import { init } from "./utils/init";
import { validatePerpOrder } from "./utils/validation";
import { responseError } from "./utils/utils";
import { perpEngine } from "./utils/engine";

/* Initialising the Engine */
init();

while(true){

    const message = await redisClient.brPop(perp_order_queue,1000);

    if(message == undefined){
        continue;
    }

    const parsedMessage = JSON.parse(message.element) as perpEngineRequest;

    switch (parsedMessage.requestType){
        /* 
         * In case of error send response back to the backend Queue 
         * In case of fills send response to the liquidation Engine
        */
        case engineRequestType.ORDER:{

            /* Validate Order */
            const validation_result = await validatePerpOrder(parsedMessage);
            if(validation_result.error){
                responseError(parsedMessage.filledQueueName,
                    validation_result.response);
                break;
            }

            /* Match the Order */
            const fills = perpEngine(parsedMessage.order!);
            console.log(fills);
            /* Update Taker's Balances */
            /* Return Perp Fills */
            console.log("Response sent from Engine.")
        }
    }

    /* Check for the type of message */
    /* For order go against the orderbook and make the fills */
    /* Then put the fills on the liquidation engine queue */

}
