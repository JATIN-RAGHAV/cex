import express from "express";
import type { NextFunction, Response, Request } from "express";
import { userCreateZod } from "@cex/common/zod";
import { hashPassword, verifyPassword } from "../utils/hash";
import { getToken, verifyToken } from "../utils/token";
import { getMarkets, prisma } from "@cex/database";
import { getINR_ID } from "@cex/common/variables";

const authRoutes = express();
authRoutes.use(express.json());

authRoutes.post("/signup", async (req, res) => {
    const result = userCreateZod.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({
            error: JSON.parse(result.error.message)
        })
        return;
    }

    const { username, password } = result.data;

    /* Check whether the username is taken or not. */
    const dbUser = await prisma.user.findFirst({
        where: {
            username
        }
    })

    if (dbUser) {
        res.status(400).json({
            error: "Username taken"
        })
        return;
    }

    /* Save User on DB */
    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
        data: {
            username,
            hashedPassword,
        }
    })

    const markets = await getMarkets();

    /* Add the balances for all the present markets */
    for (const market of markets) {
        await prisma.user.update({
            where: {
                id: user.id
            },
            data: {
                marketBalances: {
                    create: {
                        market: {
                            connect: {
                                id: market.id
                            }
                        },
                        mainBalance: 0,
                        spotBalance: 0,
                        perpBalance: 0
                    }
                }
            }
        })
    }

    const INR_ID = await getINR_ID();

    /* Add INR Balance 100 for each kinda price at signup */
    await prisma.user.update({
        where: {
            id: user.id
        },
        data: {
            marketBalances: {
                create: {
                    marketId: INR_ID,
                    mainBalance: 100,
                    perpBalance: 100,
                    spotBalance: 100,
                }
            }
        }
    })

    /* 
     * Give 100 BTC at startup
     * To do this we first gotta find ID for Bitcoin 
    */
    const bitcoin = await prisma.market.findFirst({
        where: {
            symbol: "BTC"
        }
    })
    if (bitcoin == undefined) {
        throw new Error("Bitcoin not found when creating a new user.")
    }
    const stockBalances = await prisma.marketBalance.findFirst({
        where: {
            userId: user.id,
            marketId: bitcoin.id
        }
    })

    if (stockBalances == null) {
        res.status(500).send({
            error: true,
            message: "INR not found"
        })
        return;
    }

    await prisma.marketBalance.update({
        where: {
            id: stockBalances.id,
        },
        data: {
            mainBalance: 100,
            spotBalance: 100,
            perpBalance: 100
        }
    })

    console.log(`User ${username} create with id ${user.id}`)

    const token = getToken({
        username,
        userId: user.id
    })

    res.send({
        token
    })
    return;
});

authRoutes.post("/login", async (req, res) => {

    const result = userCreateZod.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({
            error: result.error.message
        })
        return;
    }

    const { username, password } = result.data;

    /* Verify User */
    const user = await prisma.user.findFirst({
        where: {
            username: username
        }
    })

    if (user == null) {
        res.status(500).json({
            error: "User not found"
        })
        return;
    }

    const isPasswordOk = verifyPassword(password, user.hashedPassword);
    if (!isPasswordOk) {
        res.status(400).json({
            error: "Wrong password"
        })
    }

    console.log(`User ${username} logged in with id ${user.id}`)

    const token = getToken({
        username,
        userId: user.id
    })

    res.send({
        token
    })

});

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    /* Get UserId and name from Token */
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        res.status(401).json({
            error: "Unauthorized"
        })
        return;
    }

    const isTokenOk = verifyToken(token as string);
    if (!isTokenOk) {
        res.status(401).json({
            error: "Unauthorized"
        })
        return;
    }

    const { username, userId } = isTokenOk;
    req.user = {
        username,
        userId
    }

    console.log("authorized",userId);

    next();
}

export default authRoutes;
