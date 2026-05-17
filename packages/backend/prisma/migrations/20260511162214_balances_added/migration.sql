-- CreateTable
CREATE TABLE "StockBalance" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "stockName" TEXT NOT NULL,

    CONSTRAINT "StockBalance_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "StockBalance" ADD CONSTRAINT "StockBalance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
