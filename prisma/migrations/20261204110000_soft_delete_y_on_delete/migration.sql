-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Direccion" ADD COLUMN "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Direccion_usuarioId_deletedAt_idx" ON "Direccion"("usuarioId", "deletedAt");

-- DropForeignKey
ALTER TABLE "Favorito" DROP CONSTRAINT "Favorito_usuarioId_fkey";

-- DropForeignKey
ALTER TABLE "Carrito" DROP CONSTRAINT "Carrito_usuarioId_fkey";

-- DropForeignKey
ALTER TABLE "Direccion" DROP CONSTRAINT "Direccion_usuarioId_fkey";

-- DropForeignKey
ALTER TABLE "ItemOrdenCompra" DROP CONSTRAINT "ItemOrdenCompra_ordenCompraId_fkey";

-- DropForeignKey
ALTER TABLE "ResenaProducto" DROP CONSTRAINT "ResenaProducto_usuarioId_fkey";

-- DropForeignKey
ALTER TABLE "ResenaProducto" DROP CONSTRAINT "ResenaProducto_ordenCompraId_fkey";

-- DropForeignKey
ALTER TABLE "ResenaVendedor" DROP CONSTRAINT "ResenaVendedor_usuarioId_fkey";

-- DropForeignKey
ALTER TABLE "ResenaVendedor" DROP CONSTRAINT "ResenaVendedor_ordenCompraId_fkey";

-- AddForeignKey
ALTER TABLE "Favorito" ADD CONSTRAINT "Favorito_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Carrito" ADD CONSTRAINT "Carrito_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Direccion" ADD CONSTRAINT "Direccion_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemOrdenCompra" ADD CONSTRAINT "ItemOrdenCompra_ordenCompraId_fkey" FOREIGN KEY ("ordenCompraId") REFERENCES "OrdenCompra"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResenaProducto" ADD CONSTRAINT "ResenaProducto_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResenaProducto" ADD CONSTRAINT "ResenaProducto_ordenCompraId_fkey" FOREIGN KEY ("ordenCompraId") REFERENCES "OrdenCompra"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResenaVendedor" ADD CONSTRAINT "ResenaVendedor_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResenaVendedor" ADD CONSTRAINT "ResenaVendedor_ordenCompraId_fkey" FOREIGN KEY ("ordenCompraId") REFERENCES "OrdenCompra"("id") ON DELETE CASCADE ON UPDATE CASCADE;
