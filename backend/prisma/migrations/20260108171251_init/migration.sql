-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "playerName" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Item" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "isMembers" BOOLEAN NOT NULL,
    "tradeable" BOOLEAN NOT NULL,
    "icon" TEXT,
    "price" INTEGER,
    "priceUpdatedAt" TIMESTAMP(3),
    "stats" JSONB NOT NULL,
    "requirements" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Monster" (
    "id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "combatLvl" INTEGER NOT NULL,
    "stats" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Monster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBankItem" (
    "id" SERIAL NOT NULL,
    "quantity" INTEGER NOT NULL,
    "userId" TEXT NOT NULL,
    "itemId" INTEGER NOT NULL,

    CONSTRAINT "UserBankItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "Item_slot_idx" ON "Item"("slot");

-- CreateIndex
CREATE INDEX "UserBankItem_userId_idx" ON "UserBankItem"("userId");

-- CreateIndex
CREATE INDEX "UserBankItem_itemId_idx" ON "UserBankItem"("itemId");

-- CreateIndex
CREATE UNIQUE INDEX "UserBankItem_userId_itemId_key" ON "UserBankItem"("userId", "itemId");

-- AddForeignKey
ALTER TABLE "UserBankItem" ADD CONSTRAINT "UserBankItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBankItem" ADD CONSTRAINT "UserBankItem_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
