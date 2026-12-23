# Photo Collage Maker

Build a minimal, aesthetic, boutique-grade web app for creating printable photo/collage sheets ready to cut out (A4 / Letter format). The UI should feel like a premium Apple-meets-Framer utility: soft neutral background (#FAF9F6 or dark obsidian toggle, default to warm editorial light), elegant typography (Inter / Geist), smooth spring animations via Framer Motion, and zero visual clutter

INPUT & IMPORT (Modal / Drawer):

Clean trigger button: "Importar fotos" with an image/link icon

Drawer or elegant dialog with two tabs:

"Pegar enlaces": A clean textarea where the user pastes multiple image URLs (one per line, e.g. from Pinterest or web). An "Importar" button that parses valid URLs into items with a quick pulse animation

"Subir archivos": Minimal drag-and-drop zone supporting multiple images (JPG, PNG, WebP)

Every imported item appears in a sleek bottom or floating side dock as a thumbnail with a subtle hover zoom and remove button

CANVAS / PRINT SHEET VIEWPORT:

The main stage is a realistic, elevated sheet preview with subtle shadow and rounded paper edges (aspect ratio corresponding to A4 / Letter, switchable)

Auto-layout grid system:

Sliders/toggles in a floating pill bar at the top:

Page format: A4 vs Letter

Grid columns: 2, 3, 4, or 6 items per row

Image shape: original aspect ratio, polaroid style (white border + bottom gap), square, or rounded-rect

Cut lines toggle: dotted hairline guides around each card with subtle scissors icon or crop marks at corners

Spacing / Margins: tight, comfortable, spacious

Interactive layout: drag-and-drop reordering of pictures on the sheet using Framer Motion layout animations

Pagination: if images exceed one page, seamlessly render Page 1, Page 2, etc., in a clean vertical scroll stack

PDF EXPORT (CORS-Safe Architecture):

Big aesthetic pill button: "Descargar PDF para imprimir" (with download icon and print specs like "A4 • 300 DPI")

Critical requirement for external URLs: Fetch images as blobs / convert to base64 before passing to jsPDF / html2canvas, with fallback error handling so no image renders blank

The output PDF must render vector cut lines (dotted lines or corner marks) and high-res image placement matched 1:1 with the sheet preview

POLISH & DELIGHT:

Sound or haptic-like visual micro-interactions on drag and drop

Empty state: playful, warm placeholder text ("Pegá las fotos de tu tablero y armá tu lámina para recortar")

Responsive and buttery smooth 60fps transitions

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://planvy.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ac0603db-f5e2-441c-93fb-ad957e95979b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
