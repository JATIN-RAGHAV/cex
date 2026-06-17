import { orderCompleteQueueReader } from "../data/redis";
import { perpFilledQueueName, spotFilledQueueName } from "./variables";
import type { spotFills } from "@cex/common/spotSchemas";
import type { positionResponse } from "@cex/common/perpSchemas";
import type { functionResponse } from "@cex/common/commonSchemas";

let spotResolve = new Map<number,(value:functionResponse<spotFills>) => void>();
let positionsResolve = new Map<number,(value:functionResponse<positionResponse>) => void>();

/*
 * We need two seperate queue readers since the response for
 * Spot and Perp is gonna be different.
 *
*/

const spotQueueReader = async () => {
    const result = await orderCompleteQueueReader.rPop(spotFilledQueueName);
    if(result != null){
        /* If result not null then we assume it has the type of spotFills */
        const parsedResult = JSON.parse(result) as functionResponse<spotFills>;

        if(parsedResult.error == false){
            const resolve = spotResolve.get(parsedResult.response.orderId);
            if(resolve != null){
                resolve(parsedResult);
            }
        }
    }
    spotQueueReader();
}

const perpQueueReader = async () => {
    const result = await orderCompleteQueueReader.rPop(perpFilledQueueName);
    if(result != null){
        /* 
         * If result not null then we assume it has the type of fill
         * td: make an interface for the response by Liquidation Engine
         * td: parse this with positions and fills for perps and return 
        */

        const parsedResult = JSON.parse(result) as functionResponse<positionResponse>;
        if(parsedResult.error == false){
            const resolve = positionsResolve.get(parsedResult.response.orderId);
            if(resolve != null){
                resolve(parsedResult);
            }
        }
    }
    perpQueueReader();
}

/* 
 * One queue runs for listening for spot fills
 * and another for perp Positions 
*/
spotQueueReader();
perpQueueReader();

export const waitForPerpOrderCompletion = (orderId:number):Promise<functionResponse<positionResponse>> => {
    return new Promise<functionResponse<positionResponse>>(res => {
        positionsResolve.set(orderId,res);
    });
}

export const waitForCexOrderCompletition = (orderId: number):Promise<functionResponse<spotFills>>=>{
    return new Promise<functionResponse<spotFills>>(res => {
        spotResolve.set(orderId, res);
    })
}
