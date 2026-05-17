import express from "express";
import type { NextFunction,  Response, Request } from "express";
import { BALANCES } from "../data";
import {userCreateZod} from "@cex/common/zod";
import { hashPassword,verifyPassword } from "../utils/hash";
import { getToken, verifyToken } from "../utils/token";
import { stocksAvailable } from "@cex/common/schemas";
import { prisma } from "../data/prisma";

const authRoutes = express();
authRoutes.use(express.json());

// --- Auth ---
authRoutes.post("/signup", async (req, res) => {
    const result = userCreateZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    const {username,password} = result.data;

    const dbUser = await prisma.user.findFirst({
        where:{
            username
        }
    })

    if(dbUser){
        res.status(400).json({
            error:"Username taken"
        })
        return;
    }

    // Save user on the DB
    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
        data:{
            username,
            hashedPassword,
        }
    })

    for(const stock in stocksAvailable){
        await prisma.user.update({
            where:{
                id:user.id
            },
            data:{
                stockBalances:{
                    create:{
                        stockName:stock,
                        balance:0
                    }
                }
            }
        })
    }

    const stockBalances = await prisma.stockBalance.findFirst({
        where:{
            userId:user.id,
            stockName:stocksAvailable.INR
        }
    })
    if(stockBalances == null){
        res.status(500).json({
            error:"Stock not found"
        })
        return;
    }
    
    await prisma.stockBalance.update({
        where:{
            id: stockBalances.id,
        },
        data:{
            balance:20
        }
    })

    // Then create stock prices and add them to the user

    BALANCES.set(user.id,new Map([
        [stocksAvailable.BTC,{balance:0,lockedBalance:0,isLocked:null}],
        [stocksAvailable.ETH,{balance:0,lockedBalance:0,isLocked:null}],
        [stocksAvailable.SOL,{balance:0,lockedBalance:0,isLocked:null}],
        [stocksAvailable.INR,{balance:20,lockedBalance:0,isLocked:null}],
    ]));
    // Give 20 INR at start for free
    // BALANCES.set(userId,new Map());
    // BALANCES.get(userId)?.set(stocksAvailable.INR,{
    //     balance:20,
    //     lockedBalance:0,
    //     isLocked:null
    // })

    console.log(`User ${username} create with id ${user.id} balance ${BALANCES.get(user.id)}`)

    const token = getToken({
        username,
        userId:user.id
    })

    res.send({
        token
    })
    return;
});

authRoutes.post("/login", async (req, res) => {
    
    const result = userCreateZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    const {username,password} = result.data;

    // Verify user
    const user = await  prisma.user.findFirst({
        where: {
            username:username
        }
    })

    if(user == null){
        res.status(500).json({
            error:"User not found"
        })
        return;
    }

    const isPasswordOk = verifyPassword(password, user.hashedPassword);
    if(!isPasswordOk){
        res.status(400).json({
            error:"Wrong password"
        })
    }

    console.log(`User ${username} logged in with id ${user.id} balance ${BALANCES.get(user.id)}`)

    const token = getToken({
        username,
        userId:user.id
    })

    res.send({
        token
    })

});

export const authMiddleware = (req:Request,res:Response,next:NextFunction) => {
    // Get userId and name from token
    console.log("here now")
    const token = req.headers.authorization?.split(" ")[1];
    if(!token){
        res.status(401).json({
            error:"Unauthorized"
        })
        return;
    }

    const isTokenOk = verifyToken(token as string);
    if(!isTokenOk){
        res.status(401).json({
            error:"Unauthorized"
        })
        return;
    }

    const {username,userId} = isTokenOk;
    req.user = {
        username,
        userId
    }
    next();
}

export default authRoutes;
