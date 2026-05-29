import { type spotFills } from "@cex/common/schemas";
import { orderCompleteQueueReader } from "../data/redis";
import { perpFilledQueueName, spotFilledQueueName } from "./variables";

let ordersResolve = new Map<number,(value:spotFills) => void>();
let positionsResolve = new Map<number,(value:boolean) => void>();

/*
 * We need two seperate queue readers since the response for
 * Spot and Perp is gonna be different.
 *
*/

const spotQueueReader = async () => {
    const result = await orderCompleteQueueReader.rPop(spotFilledQueueName);
    if(result != null){
        /* If result not null then we assume it has the type of spotFills */
        const parsedResult = JSON.parse(result) as spotFills;

        const resolve = ordersResolve.get(parsedResult.orderId);
        if(resolve != null){
            resolve(parsedResult);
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

        const parsedResult = JSON.parse(result) as spotFills;
        const resolve = ordersResolve.get(parsedResult.orderId);
        if(resolve != null){
            resolve(parsedResult);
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

export const waitForPerpOrderCompletion = async (orderId:number):Promise<boolean> => {
    const promise = new Promise<boolean>(res => {
        positionsResolve.set(orderId,res);
    });
    return promise;
}

export const waitForCexOrderCompletition=(orderId: number):Promise<spotFills>=>{
    const promise = new Promise<spotFills>(res => {
        ordersResolve.set(orderId, res);
    })
    return promise;
}
