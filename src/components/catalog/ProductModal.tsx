"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { formatPublicPrice, formatStock } from "@/lib/pricing";
import { useCart } from "@/components/cart/CartProvider";

type Props = {
  product: Product;
  onClose: () => void;
};

export function ProductModal({ product, onClose }: Props) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const { addItem } = useCart();
  const components = useMemo(
    () => product.sizeComponents ?? [],
    [product.sizeComponents]
  );
  const usesComponents = components.length > 0;
  const [size, setSize] = useState<string>("");
  const [componentSizes, setComponentSizes] = useState<Record<string, string>>(
    {}
  );
  const [color, setColor] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState(1);

  const needsSize = usesComponents || product.sizes.length > 0;
  const needsColor = product.colors.length > 0;

  const componentsReady = useMemo(() => {
    if (!usesComponents) return true;
    return components.every((c) => Boolean(componentSizes[c.component]));
  }, [usesComponents, components, componentSizes]);

  const canAdd =
    (!needsSize || (usesComponents ? componentsReady : Boolean(size))) &&
    (!needsColor || Boolean(color)) &&
    qty > 0;

  useEffect(() => {
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden border border-[var(--line)] bg-[var(--bg-elevated)] sm:rounded-sm"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--accent-soft)]">
              {product.brandOriginal}
            </p>
            <h2 id={titleId} className="truncate text-lg font-semibold">
              {product.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center border border-[var(--line)] text-lg"
            aria-label="Cerrar"
          >
            ×
          </button>
        </div>

        <div className="grid overflow-y-auto md:grid-cols-2">
          <div className="relative bg-black">
            <div className="overflow-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.images[0]?.path}
                alt={`Imagen oficial catálogo página ${product.catalogPage}`}
                className="mx-auto origin-top transition-transform duration-200"
                style={{ transform: `scale(${zoom})` }}
              />
            </div>
            <div className="absolute bottom-3 left-3 flex gap-2">
              <button
                type="button"
                className="min-h-10 min-w-10 bg-black/60 px-3 text-sm"
                onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
              >
                +
              </button>
              <button
                type="button"
                className="min-h-10 min-w-10 bg-black/60 px-3 text-sm"
                onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
              >
                −
              </button>
            </div>
          </div>

          <div className="space-y-4 p-4">
            <p className="text-sm leading-relaxed text-[var(--ink-muted)]">
              {product.description || "Sin descripción adicional en catálogo."}
            </p>
            {product.packPresentation && (
              <p className="text-sm font-medium text-[var(--accent-soft)]">
                {product.packPresentation}
              </p>
            )}
            <p className="text-sm">
              Código <strong>{product.codeOriginal}</strong> · Página{" "}
              {product.catalogPage}
            </p>
            <p className="text-base font-medium">{formatPublicPrice(product)}</p>
            <p className="text-sm text-[var(--ink-muted)]">
              {formatStock(product.stockStatus)}
            </p>

            {usesComponents
              ? components.map((comp) => (
                  <label key={comp.component} className="block text-sm">
                    Talle {comp.label}
                    <select
                      className="mt-1 min-h-12 w-full border border-[var(--line)] bg-[var(--bg-soft)] px-3"
                      value={componentSizes[comp.component] || ""}
                      onChange={(e) =>
                        setComponentSizes((prev) => ({
                          ...prev,
                          [comp.component]: e.target.value,
                        }))
                      }
                    >
                      <option value="">Elegí talle de {comp.label}</option>
                      {comp.sizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                ))
              : needsSize && (
                  <label className="block text-sm">
                    Talle
                    <select
                      className="mt-1 min-h-12 w-full border border-[var(--line)] bg-[var(--bg-soft)] px-3"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                    >
                      <option value="">Elegí un talle</option>
                      {product.sizes.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

            {needsColor && (
              <label className="block text-sm">
                Color
                <select
                  className="mt-1 min-h-12 w-full border border-[var(--line)] bg-[var(--bg-soft)] px-3"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                >
                  <option value="">Elegí un color</option>
                  {product.colors.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="block text-sm">
              Cantidad
              <input
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 min-h-12 w-full border border-[var(--line)] bg-[var(--bg-soft)] px-3"
              />
            </label>

            <button
              type="button"
              disabled={!canAdd}
              onClick={() => {
                const sizeLabel = usesComponents
                  ? components
                      .map(
                        (c) =>
                          `${c.label} ${componentSizes[c.component]}`
                      )
                      .join(" / ")
                  : size || null;
                addItem({
                  productId: product.id,
                  size: sizeLabel,
                  componentSizes: usesComponents ? componentSizes : null,
                  color: color || null,
                  quantity: qty,
                });
                onClose();
              }}
              className="min-h-12 w-full bg-[var(--accent)] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Agregar al pedido
            </button>
            {product.images[0]?.verified ? (
              <p className="text-xs text-[var(--ok)]">
                Imagen de página verificada para este producto.
              </p>
            ) : (
              <p className="text-xs text-[var(--ink-muted)]">
                Imagen de página oficial; recorte individual pendiente de
                verificación.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
