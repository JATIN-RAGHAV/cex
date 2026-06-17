import {prisma} from "@cex/database";
import { createMarket } from "./utils";

export const spot_order_queue = "OrderQueue";
export const perp_order_queue = "PerpQueue";
export const liquidation_engine_queue = "LiquidationEngineQueue";

let INR_ID:number=-1;

export async function getINR_ID() {
    if(INR_ID == -1){
        const stock = await prisma.market.findFirst({
            where:{
                symbol:"INR"
            }
        })
        if(stock == undefined){
            INR_ID = await createMarket("Indian Ruppia","INR","https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQkVtLXIqwcCETN09qcyKA3ca90fTYVxQzc4BztXT0uMRPG6WElccAu1p8uN1TXb7yvCuEsTZSteQRbaYpdBAsp6UD7T-xHugfjG0scrfV4Ow&s=10");
        }else{
            INR_ID = stock.id;
        }
    }

    return INR_ID;
}
