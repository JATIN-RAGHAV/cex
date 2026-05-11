import app from ".";
import type { NextFunction,  Response, Request } from "express";
import { BALANCES, USERS } from "../data";
import {userCreateZod} from "@cex/common/zod";
import { hashPassword,verifyPassword } from "../utils/hash";
import { getToken, verifyToken } from "../utils/token";
import { stocksAvailable } from "@cex/common/schemas";

// --- Auth ---
app.post("/signup", async (req, res) => {
    const result = userCreateZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    const {username,password} = result.data;

    if(USERS.has(username)){
        res.status(400).json({
            error:"Username taken"
        })
        return;
    }

    const hashedPassword = await hashPassword(password);
    const userId = crypto.randomUUID();

    USERS.set(username,{
        username,
        hashedPassword,
        userId
    })

    // TODO: add to DB

    // Give 20 INR at start for free
    BALANCES.set(userId,new Map());
    BALANCES.get(userId)?.set(stocksAvailable.INR,{
        balance:20,
        lockedBalance:0,
        isLocked:null
    })

    console.log(`User ${username} create with id ${userId} balance ${BALANCES.get(userId)}`)

    const token = getToken({
        username,
        userId
    })

    res.send({
        token
    })
    return;
});

app.post("/login", (req, res) => {
    
    const result = userCreateZod.safeParse(req.body);
    if(!result.success){
        res.status(400).json({
            error:result.error.message
        })
        return;
    }

    const {username,password} = result.data;

    // Verify user

    if(!USERS.has(username)){
        res.status(404).json({
            error:"User not found"
        })
        return;
    }

    const isPasswordOk = verifyPassword(password, USERS.get(username)?.hashedPassword);
    if(!isPasswordOk){
        res.status(400).json({
            error:"Wrong password"
        })
    }

    const userId = USERS.get(username)?.userId as string;

    console.log(`User ${username} logged in with id ${userId} balance ${BALANCES.get(userId)}`)

    const token = getToken({
        username,
        userId
    })

    res.send({
        token
    })

});

export const authMiddleware = (req:Request,res:Response,next:NextFunction) => {
    // Get userId and name from token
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
    req.user.username = username;
    req.user.userId = userId;

    next();
}
