# Gia

Láminas de fotos para recortar: pegás o subís imágenes, la app las acomoda en una hoja A4 o Letter
con medidas reales, líneas de corte y marcas de esquina, y exportás un PDF a 300 DPI listo para imprimir.

100% cliente: no hay servidor, no hay backend, no hay llamadas a una API propia. Todo corre en el navegador.

## Qué hace

- Láminas guardadas en el dispositivo (IndexedDB), con autoguardado y restauración al abrir.
- Exportar e importar una copia en `.json` con todas tus láminas.
- Importar fotos pegando enlaces o subiendo archivos; se normalizan a un tamaño razonable para guardarlas.
- Hoja A4 o Letter, 2/3/4/6 columnas, formas original / polaroid / cuadrada / redondeada, espaciado y líneas de corte.
- Arrastrar para reordenar las fotos dentro de la hoja.
- PDF a 300 DPI con medidas reales en mm y guías de corte.
- Funciona sin conexión una vez cargada (service worker).

## Stack

Vite + React 19 + TypeScript + Tailwind v4 + jsPDF. Sin SSR y sin server functions.

## Correr en local

```
npm install
npm run dev
npm run build   # genera dist/ estático
```

El `dist/` se puede servir desde cualquier host estático (Cloudflare Pages, Netlify, GitHub Pages).
