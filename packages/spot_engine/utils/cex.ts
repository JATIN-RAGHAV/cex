import { BALANCES, marketPrices, MARKETS } from "../data/data";
import { getINR_ID } from "@cex/common/variables";
import { spotSide as spotSideEnum } from "@cex/common/schemas";
import { getPriceLimitOrMarket } from "@cex/common/utils";
import type { spotLimitOrder, spotMarketOrder } from "@cex/common/zod";
import { fillUserBalance } from "./memory";

const INR_ID = await getINR_ID();
export const validateCexOrder = async (order: spotMarketOrder | spotLimitOrder | null):
    Promise<
{
    error: boolean,
    message: string
}> => {

    /* Check if the order even exists or not */
    if(order == null){
        return {
            error:true,
            message:"Order not sent"
        }
    }

    /* Then if it is a market order then find the price with slippage. */
    let { quantity, marketId , userId, spotSide } = order;

    /*
     * The cool thing is that we can even treat the Market order as a Limit
     * Order since there is slippage we can find the worst acceptable price
    */

    let price = getPriceLimitOrMarket(order,
    marketPrices.get(order.marketId) || 0);

    /* Does the Stock Exit? */
    if (!MARKETS.has(marketId)) {
        return {
            error: true,
            message: "Stock doesn't exist"
        };
    }

    /* User can't be buying or selling INR */
    if (marketId == INR_ID) {
        return {
            error: true,
            message: "Can't trade INR itself,too Meta"
        }
    }

    /*
    * Quantity and Price should both be here
    */
    if (quantity == undefined || price == undefined) {
        return {
            error: true,
            message: "Order must have both Price and Quantity."
        }
    }

    let stocksBalance = BALANCES.get(userId);
    /* Maybe the user was created later so get thier balances from DB. */
    if (stocksBalance == undefined) {
        await fillUserBalance(userId);
    }
    stocksBalance = BALANCES.get(userId);
    /* If still balances are not found then error. */
    if (stocksBalance == undefined) {
        return {
            error: true,
            message: "Balances not found"
        }
    }

    /*
     *  Check for locks
     *
     * Then put locks
     *  In case of Limit order remove max spend from balance and add to log
     *  In case of Market order -> 
     *  -> if quantity is given -> sieze the whole price, since we don't know
     *  the money what is going to be spent
     *  -> if price is given -> just remove from balance and add to log
     *  and we can't know in advance the max spend
     *
    */

    /* This just stays there while we deduct the balance from the account
     * and resolve later. 
    */
    let resolveBalance!: () => void;
    /*
     *
     *  BID
     *
    */
    // In case of Bid lock the INR, since that is being spent
    if (spotSide == spotSideEnum.BID) {

        // Lock and release now if Limit
        let stockBalance = stocksBalance.get(INR_ID);
        if (stockBalance == undefined) {
            return {
                error:true,
                message:"Stock doens't exist"
            }
        }

        // Await in case of a lock
        if (stockBalance.isLocked != null) {
            await stockBalance.isLocked;
        }

        // Lock and process
        stockBalance.isLocked = new Promise<void>((resolve) => {
            resolveBalance = resolve;
        })

        // Check balance
        if (stockBalance.balance < quantity * price) {
            resolveBalance();
            stockBalance.isLocked = null;
            return {
                error: true,
                message: "Not enough balance"
            }
        }

        const potentialSpent = quantity * price;
        stockBalance.balance -= potentialSpent;
        stockBalance.lockedBalance += potentialSpent;

        // Remove lock at the end
        resolveBalance();
        stockBalance.isLocked = null;

        /*
     *
     *  ASK
     *
    */
        // In case of Ask lock the stock since that is being spent
    } else {
        let stockBalance = stocksBalance.get(marketId);
        if (stockBalance == undefined) {
            return {
                error:true,
                message:"Stock doens't exist"
            }
        }

        // Await the lock
        if (stockBalance.isLocked != null) {
            await stockBalance.isLocked;
        }

        // Put the lock
        stockBalance.isLocked = new Promise((resolve) => {
            resolveBalance = resolve;
        })

        // Check balance of the stock
        if (stockBalance.balance < quantity) {
            resolveBalance();
            stockBalance.isLocked = null;
            return {
                error: true,
                message: "Not enough stocks"
            }
        }

        stockBalance.balance -= quantity;
        stockBalance.lockedBalance += quantity;
        // Remove lock at the end
        resolveBalance();
        stockBalance.isLocked = null;
    }

    return {
        error: false,
        message: "Order Fine"
    }
}
