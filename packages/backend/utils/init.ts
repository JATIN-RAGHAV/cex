import type { Market } from "@cex/database/generated/prisma/client";
import type { Express } from "express";
import { PORT } from "./config";
import { config } from "dotenv";
import { defaultMarkets } from "../data";
import { prisma } from "@cex/database";

export let markets: Market[];

export const initServer = async (app: Express) => {

    /* Load ENV variables from the root and also from the package */
    if (process.env.NODE_ENV == "development") {
        config({
            path: "../.env.development"
        });
        config({
            path: "../../../.env.development"
        });
    } else {
        config({
            path: "../.env.production"
        });
        config({
            path: "../../../.env.production"
        });
    }
    console.log("Loaded Env Variables.")

    /* Create Default markets which should exist already. */
    const dbMarkets = await prisma.market.findMany();
    Object.entries(defaultMarkets).forEach(async ([key, value]) => {
        if (dbMarkets.findIndex(M => M.symbol == key) == -1) {
            console.log("new adding")
            console.log(key);
            console.log(value);
            await prisma.market.create({
                data: {
                    symbol: key,
                    title: value.title,
                    imageUrl: value.imageUrl,
                }
            })
        }
    })
    console.log("Created default Markets.")

    /* Then simply startup the backend */
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}
