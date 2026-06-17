import { type balances } from "@cex/common/commonSchemas";
import type { orderbook } from "../utils/schema";
import type { Market } from "../../database/generated/prisma/client";

interface market extends Market {
    marketPrice:number,
    maxLeverage:number
}

export const BALANCES:balances = new Map();

/* Key is the marketId */
export const ORDERBOOK:Map<number,orderbook> = new Map();

export const MARKETS:Map<number,market> = new Map();
