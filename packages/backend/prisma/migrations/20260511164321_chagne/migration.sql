/*
  Warnings:

  - Added the required column `balance` to the `StockBalance` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "StockBalance_stockName_key";

-- AlterTable
ALTER TABLE "StockBalance" ADD COLUMN     "balance" DOUBLE PRECISION NOT NULL;
