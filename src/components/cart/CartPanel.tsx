"use client";

import type { Product } from "@/lib/types";
import { useCart } from "@/components/cart/CartProvider";
import { formatPublicPrice } from "@/lib/pricing";

export function CartPanel({ products }: { products: Product[] }) {
  const { items, updateItem, removeItem, clear, buildWhatsAppUrl } = useCart();
  const byId = new Map(products.map((p) => [p.id, p]));

  if (items.length === 0) {
    return (
      <p className="mt-4 border border-[var(--line)] bg-[var(--bg-elevated)] p-5 text-sm text-[var(--ink-muted)]">
        Tu pedido está vacío. Elegí productos y agregalos con talle y color.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <ul className="divide-y divide-[var(--line)] border border-[var(--line)] bg-[var(--bg-elevated)]">
        {items.map((item, index) => {
          const product = byId.get(item.productId);
          if (!product) return null;
          return (
            <li key={`${item.productId}-${index}`} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{product.name}</p>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    {product.brandOriginal} · {product.codeOriginal}
                    {product.packPresentation
                      ? ` · ${product.packPresentation}`
                      : ""}
                  </p>
                  <p className="mt-1 text-sm">
                    {item.size ? `Talle ${item.size}` : "Sin talle"} ·{" "}
                    {item.color ? item.color : "Sin color"} ·{" "}
                    {formatPublicPrice(product)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-sm">
                    <span className="sr-only">Cantidad</span>
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, {
                          quantity: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="min-h-11 w-20 border border-[var(--line)] bg-[var(--bg-soft)] px-2"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="min-h-11 border border-[var(--line)] px-3 text-sm"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-3">
        <a
          href={buildWhatsAppUrl(products)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center bg-[#1fa855] px-5 text-sm font-semibold text-white"
        >
          Enviar pedido por WhatsApp
        </a>
        <button
          type="button"
          onClick={clear}
          className="min-h-12 border border-[var(--line)] px-5 text-sm"
        >
          Vaciar pedido
        </button>
      </div>
    </div>
  );
}
