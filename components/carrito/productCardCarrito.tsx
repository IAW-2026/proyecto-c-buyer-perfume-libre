import { Button } from "@/components/ui/button";
import { generarUrl, formatearPrecio, cn } from "@/lib/utils";
import { ItemCarrito } from "@/schema/perfume.schema";
import { Trash2, Plus, Minus, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function ProductCardCarrito({
  producto,
  onCambiarCantidad,
  onEliminar,
  estaEliminando = false,
  estaActualizando = false,
}: {
  producto: ItemCarrito;
  onCambiarCantidad: (id: string, cant: number) => void;
  onEliminar: (id: string) => void;
  estaEliminando?: boolean;
  estaActualizando?: boolean;
}) {
  const estaProcesando = estaEliminando || estaActualizando;

  return (
    <div
      aria-busy={estaProcesando}
      className={cn(
        "overflow-hidden rounded-sm border border-border/60 bg-card transition-all duration-300 hover:shadow-[0_12px_40px_rgba(28,21,16,0.06)]",
        estaEliminando && "opacity-50",
      )}
    >
      <div className="p-0 flex flex-row items-stretch">
        <ProductImagen
          imagenUrl={producto.imagenUrl}
          nombre={producto.nombre}
        />

        <div className="flex flex-col flex-1 justify-between p-3.5 sm:p-6 w-full min-w-0">
          <ProductoDetalles
            idProducto={producto.id}
            nombreProducto={producto.nombre}
            vendedor={producto.vendedor}
            handleEliminar={onEliminar}
            estaEliminando={estaEliminando}
            estaProcesando={estaProcesando}
          />

          <div className="flex justify-between items-end mt-4 sm:mt-6 gap-2">
            <SelectorDeCantidad
              idProducto={producto.id}
              cantidad={producto.cantidad}
              handleCambiarCantidad={onCambiarCantidad}
              deshabilitado={estaProcesando}
            />
            <ProductPrecio
              precio={producto.precio}
              cantidad={producto.cantidad}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductImagen({
  imagenUrl,
  nombre,
}: {
  imagenUrl: string;
  nombre: string;
}) {
  return (
    <div className="relative w-24 sm:w-32 shrink-0 min-h-30 sm:min-h-40 overflow-hidden bg-secondary border-r border-border/40">
      <Image
        src={imagenUrl}
        alt={nombre}
        fill
        sizes="(max-width: 640px) 96px, 128px"
        className="object-cover mix-blend-multiply"
      />
    </div>
  );
}

function ProductoDetalles({
  idProducto,
  nombreProducto,
  vendedor,
  handleEliminar,
  estaEliminando,
  estaProcesando,
}: {
  idProducto: string;
  nombreProducto: string;
  vendedor: string;
  handleEliminar: (id: string) => void;
  estaEliminando: boolean;
  estaProcesando: boolean;
}) {
  const url = generarUrl(nombreProducto, idProducto);

  return (
    <div className="flex justify-between items-start gap-2 sm:gap-4">
      <div className="text-left min-w-0">
        <Link
          href={`/producto/${url}`}
          aria-disabled={estaProcesando || undefined}
          tabIndex={estaProcesando ? -1 : undefined}
          onClick={(e) => {
            if (estaProcesando) e.preventDefault();
          }}
          className={cn(
            "group",
            estaProcesando && "pointer-events-none",
          )}
        >
          <h3 className="font-serif text-[16px] sm:text-[20px] font-normal text-foreground hover:text-accent transition-colors leading-tight line-clamp-2">
            {nombreProducto}
          </h3>
        </Link>
        <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-muted-foreground mt-1 sm:mt-1.5 truncate">
          Vendido por:{" "}
          <span className="font-semibold text-foreground/80 underline underline-offset-4 cursor-pointer hover:text-accent transition-colors">
            {vendedor}
          </span>
        </p>
      </div>

      <Button
        variant="ghost"
        size="icon"
        disabled={estaProcesando}
        className="text-muted-foreground/60 hover:text-destructive hover:bg-transparent shrink-0 h-8 w-8 -mr-2 -mt-1 sm:-mt-2"
        onClick={() => handleEliminar(idProducto)}
        aria-label="Eliminar producto del carrito"
      >
        {estaEliminando ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}

function SelectorDeCantidad({
  idProducto,
  cantidad,
  handleCambiarCantidad,
  deshabilitado,
}: {
  idProducto: string;
  cantidad: number;
  handleCambiarCantidad: (id: string, cant: number) => void;
  deshabilitado: boolean;
}) {
  return (
    <div className="flex items-center border border-border/60 bg-secondary/10 rounded-sm h-8 sm:h-9 overflow-hidden shrink-0">
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 sm:h-9 sm:w-9 rounded-none border-r border-border/40 text-foreground/70 hover:bg-secondary/40"
        onClick={() => handleCambiarCantidad(idProducto, cantidad - 1)}
        disabled={deshabilitado || cantidad <= 1}
        aria-label="Disminuir cantidad"
      >
        <Minus className="h-3 w-3" />
      </Button>
      <span className="w-7 sm:w-9 text-center text-xs font-semibold text-foreground tabular-nums">
        {cantidad}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 sm:h-9 sm:w-9 rounded-none border-l border-border/40 text-foreground/70 hover:bg-secondary/40"
        onClick={() => handleCambiarCantidad(idProducto, cantidad + 1)}
        disabled={deshabilitado}
        aria-label="Aumentar cantidad"
      >
        <Plus className="h-3 w-3" />
      </Button>
    </div>
  );
}

function ProductPrecio({
  precio,
  cantidad,
}: {
  precio: number;
  cantidad: number;
}) {
  return (
    <div className="text-right shrink-0">
      <span className="text-[16px] sm:text-[18px] font-semibold tracking-[-0.02em] text-foreground tabular-nums">
        {formatearPrecio(precio * cantidad)}
      </span>
    </div>
  );
}
