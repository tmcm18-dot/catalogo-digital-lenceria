# Catálogo digital Besol

Web app Next.js del catálogo INV 2026 + lista comercial Besol 29/06/2026.

## Scripts

- `npm run dev` — desarrollo
- `npm run build` — build producción
- `npm test` — pruebas
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript
- `npm run extract:batch` — pipeline de lotes (pausado antes del lote 3)

## Precios

Fórmula configurada en `data/pricing-config.json`:

`precioVenta = costoSinIVA × 1,21 × 1,70`

- Se conserva `costWithoutTax` original.
- El redondeo aplica solo al mostrar / WhatsApp.
- Sin promociones automáticas.
- Casos sin match de precio: **Consultar precio**.

## Fuentes

- `sources/raw/INV-2026-catalog.pdf`
- `sources/raw/Lista-Besol-29062026.pdf`

## Despliegue

Ver [docs/DEPLOY-GITHUB-VERCEL.md](docs/DEPLOY-GITHUB-VERCEL.md).

**Bloqueo actual:** Git no está instalado en el equipo. Instalar antes de commits/remoto.
