# Despliegue GitHub → Vercel

## Estado actual

- Build de producción: verificado con `npm run build`.
- Git: **no instalado** en esta máquina al momento de la preparación.
- No hay commits ni publicación en Production todavía.

## 1. Instalar Git (Windows)

1. Descargar: https://git-scm.com/download/win  
2. Instalar con opciones por defecto (incluir Git en PATH).  
3. Cerrar y reabrir la terminal.  
4. Verificar:

```bash
git --version
```

## 2. Inicializar repositorio local (después de instalar Git)

Desde la carpeta del proyecto:

```bash
git init
git add .
git status
```

Revisar que **no** entren: `.next/`, `node_modules/`, `.env`, `.vercel/`.  
Sí deben entrar: `data/`, `src/`, `public/catalog/`, `sources/` (incluye PDFs fuente).

**No crear el commit** hasta confirmar el remoto correcto (owner/repo).

## 3. Crear repo en GitHub y conectar

1. En GitHub: New repository (vacío, sin README si ya hay uno local).  
2. Confirmar la URL remota (ejemplo): `https://github.com/USUARIO/catalogo-lenceria.git`  
3. Luego:

```bash
git remote add origin https://github.com/USUARIO/catalogo-lenceria.git
git branch -M main
git commit -m "Initial catalog app with batches 1-2"
git push -u origin main
```

Solo ejecutar commit/push cuando el remoto esté confirmado.

## 4. Conectar Vercel (Preview primero)

1. Entrar a https://vercel.com → Add New Project.  
2. Importar el repositorio de GitHub.  
3. Framework preset: **Next.js**.  
4. Build command: `npm run build`  
5. Output: default (Next.js).  
6. Root directory: `.`  
7. Variables de entorno (Preview): copiar desde `.env.example` si hace falta.  
   - Hoy el teléfono WhatsApp está en código (`CartProvider`); migrar a `NEXT_PUBLIC_WHATSAPP_PHONE` es opcional antes de Production.  
8. Deploy → obtener URL de **Preview**.  
9. Probar: catálogo, modal, carrito, WhatsApp, responsive.

## 5. Production

- No promover a Production hasta:  
  - Preview OK  
  - casos de `data/review/` revisados o aceptados  
  - corrección del desfase de imágenes Kaury temprano  
  - confirmación explícita tuya  

## Secretos

- No commitear `.env` ni tokens.  
- Usar `.env.example` como plantilla.  
- En Vercel, cargar env solo en el dashboard del proyecto.
