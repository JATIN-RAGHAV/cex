import { spotSide } from "@cex/common/schemas";
import { ORDERBOOK } from "../data/data"

export const printOrderBook = (marketId: number) => {
    const marketOrderBook = ORDERBOOK.get(marketId);

    if (marketOrderBook == undefined) {
        console.log("Market not found");
        return;
    }

    console.log(spotSide.ASK);
    marketOrderBook.ASK.keys().forEach(price => {
        console.log("Price: ", price, ", totalQuantity: ", marketOrderBook.ASK.get(price)?.totalQuantity);
        marketOrderBook.ASK?.get(price)?.orders.forEach(order => {
            console.log(order);
        })
    })

    console.log(spotSide.BID);
    marketOrderBook.BID.keys().forEach(price => {
        console.log("Price: ", price, ", totalQuantity: ", marketOrderBook.BID.get(price)?.totalQuantity);
        marketOrderBook.BID?.get(price)?.orders.forEach(order => {
            console.log(order);
        })
    })
}
