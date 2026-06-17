import { prisma } from "@cex/database"
import type { marketBalance } from "@cex/database/generated/prisma/client"
import { BALANCES, MARKETS } from "../database/memory"
import { redisClient } from "../database/redis"

export const loadUser = async(userId:number) => {
    const user = await prisma.user.findFirst({
        where:{
            id:userId
        },
        include:{
            marketBalances:true
        }
    })

    if(user != undefined){
        loadUserBalances(userId,user.marketBalances);
    }
}

/* 
 * This over writes whatever the current balances are
 * with the balances now given. 
*/
export const loadUserBalances = (userId:number, marketBalances:marketBalance[]) => {
    let user = BALANCES.get(userId);
    if(user == undefined){
        user = new Map();
    }

    for(const balance of marketBalances){
        user.set(balance.marketId,{
            balance:balance.perpBalance,
            lockedBalance:0,
            isLocked:null
        });
    }
    MARKETS.forEach(market => {
        if(!user.has(market.id)){
            user.set(market.id,{
                balance:0,
                lockedBalance:0,
                isLocked:null
            })
        }
    })

    BALANCES.set(userId,user);
}

export const getLeverage = (margin:number,quantity:number,price:number) => {
    return (price * quantity) / margin;
}

export const responseError = (queue:string,message:string) => {
    redisClient.lPush(queue,JSON.stringify({
        error:true,
        message
    }))
}
