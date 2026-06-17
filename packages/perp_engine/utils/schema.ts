import type { perpFill } from "@cex/common/perpSchemas";
import type { perpSide } from "../../database/generated/prisma/enums"
import type { orderbookOrder } from "@cex/common/commonSchemas";

export type orderbook = {
    /* Key is the price */
    [perpSide.LONG]:Map<number,
    Set<orderbookOrder>>,
    [perpSide.SHORT]:Map<number,
    Set<orderbookOrder>>
}

export interface perpEngineReponse{
    fills:perpFill[],
}
