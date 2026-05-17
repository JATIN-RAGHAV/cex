import { stocksAvailable, type fill } from "@cex/common/schemas";
import { orderCompleteQueueReader } from "../data/redis";
import { filledQueueName } from "./variables";
import { prisma } from "../data/prisma";
import { BALANCES } from "../data";

let ordersResolve = new Map<string,(value:fill) => void>();

export const waitForOrderCompletition = (orderId: string):Promise<fill> => {
    const promise = new Promise<fill>(res => {
        ordersResolve.set(orderId, res);
    })
    return promise;
}

const queueReader = async () => {
    const result = await orderCompleteQueueReader.rPop(filledQueueName);
    if(result != null){
        // If result not null then we assume it has the type of fill
        const parsedResult = JSON.parse(result) as fill;
        const resolve = ordersResolve.get(parsedResult.orderId);
        if(resolve != null){
            resolve(parsedResult);
        }
    }
    queueReader();
}

queueReader();

export const updateInMemoryBalanceOnStartup = async () => {
    const stockBalances = await prisma.stockBalance.findMany();
    for(const stock of stockBalances){
        if(BALANCES.has(stock.userId)){
            BALANCES.get(stock.userId)?.set(stock.stockName as stocksAvailable,{
                balance:stock.balance,
                lockedBalance:0,
                isLocked: null
            });
        }else{
            BALANCES.set(stock.userId, new Map([
                [stock.stockName as stocksAvailable,
                    {
                        balance:stock.balance,
                        lockedBalance:0,
                        isLocked: null
                    }]
            ]));
        }
    }
}
