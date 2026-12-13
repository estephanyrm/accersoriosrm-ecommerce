-- CreateTable
CREATE TABLE "ShopLook" (
    "id" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopLook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopLookProduct" (
    "lookId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ShopLookProduct_pkey" PRIMARY KEY ("lookId","productId")
);

-- CreateTable
CREATE TABLE "_ProductComplements" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ProductComplements_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "ShopLookProduct_productId_idx" ON "ShopLookProduct"("productId");

-- CreateIndex
CREATE INDEX "_ProductComplements_B_index" ON "_ProductComplements"("B");

-- AddForeignKey
ALTER TABLE "ShopLookProduct" ADD CONSTRAINT "ShopLookProduct_lookId_fkey" FOREIGN KEY ("lookId") REFERENCES "ShopLook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopLookProduct" ADD CONSTRAINT "ShopLookProduct_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductComplements" ADD CONSTRAINT "_ProductComplements_A_fkey" FOREIGN KEY ("A") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProductComplements" ADD CONSTRAINT "_ProductComplements_B_fkey" FOREIGN KEY ("B") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
