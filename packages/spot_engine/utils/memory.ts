import { spotSide } from "@cex/common/schemas";
import { BALANCES, ORDERBOOK } from "../data/data";
import { prisma } from "@cex/database"

export const fillUserBalance = async (userId: number) => {
    const balances = await prisma.marketBalance.findMany({
        where: {
            userId
        }
    })

    if (balances.length != 0) {
        BALANCES.set(userId, new Map());

        for (const balance of balances) {
            BALANCES.get(userId)?.set(balance.marketId, {
                balance: balance.spotBalance,
                lockedBalance: 0,
                isLocked: null
            });
        }
    }
}

export const putMarketOnOrderbook = (marketId: number) => {
    ORDERBOOK.set(marketId, {
        [spotSide.ASK]: new Map(),
        [spotSide.BID]: new Map(),
    })
}
