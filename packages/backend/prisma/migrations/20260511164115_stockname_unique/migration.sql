/*
  Warnings:

  - A unique constraint covering the columns `[stockName]` on the table `StockBalance` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "StockBalance_stockName_key" ON "StockBalance"("stockName");
