import { jsPDF } from "jspdf";
import {
  computeMetrics,
  containBox,
  coverCrop,
  paginate,
  PAGE_SIZES,
  type PhotoItem,
  type SheetSettings,
} from "./sheet";

const DPI = 300;
const mmToPx = (mm: number) => Math.max(1, Math.round((mm / 25.4) * DPI));

function roundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("imagen ilegible"));
    img.src = src;
  });
}

/** Renders one cell (frame + photo) to a 300 DPI JPEG data URL. */
async function renderCell(
  item: PhotoItem,
  settings: SheetSettings,
  cellW: number,
  cellH: number,
  frame: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = mmToPx(cellW);
  canvas.height = mmToPx(cellH);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas no disponible");
  const scale = canvas.width / cellW;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const img = await loadImage(item.dataUrl);
  ctx.imageSmoothingQuality = "high";

  if (settings.shape === "original") {
    const box = containBox(item.width, item.height, canvas.width, canvas.height);
    ctx.drawImage(img, box.x, box.y, box.w, box.h);
  } else if (settings.shape === "polaroid") {
    const pad = frame * scale;
    const bottom = pad * 3.2;
    const bw = canvas.width - pad * 2;
    const bh = canvas.height - pad - bottom;
    const crop = coverCrop(item.width, item.height, bw, bh);
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, pad, pad, bw, bh);
  } else {
    const crop = coverCrop(item.width, item.height, canvas.width, canvas.height);
    if (settings.shape === "rounded") {
      ctx.save();
      roundedPath(ctx, 0, 0, canvas.width, canvas.height, canvas.width * 0.07);
      ctx.clip();
      ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    } else {
      ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, canvas.width, canvas.height);
    }
  }

  return canvas.toDataURL("image/jpeg", 0.92);
}

export async function exportSheetPdf(items: PhotoItem[], settings: SheetSettings) {
  const m = computeMetrics(settings);
  const pages = paginate(items, m.perPage);
  const size = PAGE_SIZES[settings.format];

  const doc = new jsPDF({
    unit: "mm",
    format: [size.w, size.h],
    orientation: "portrait",
    compress: true,
  });

  const failed: string[] = [];

  for (let p = 0; p < pages.length; p++) {
    if (p > 0) doc.addPage([size.w, size.h], "portrait");
    const page = pages[p] ?? [];

    for (let i = 0; i < page.length; i++) {
      const item = page[i];
      if (!item) continue;
      const col = i % settings.columns;
      const row = Math.floor(i / settings.columns);
      const x = m.margin + col * (m.cellW + m.gap);
      const y = m.margin + row * (m.cellH + m.gap);

      try {
        const tile = await renderCell(item, settings, m.cellW, m.cellH, m.frame);
        doc.addImage(tile, "JPEG", x, y, m.cellW, m.cellH, undefined, "FAST");
      } catch {
        failed.push(item.name);
      }

      if (settings.cutLines) {
        doc.setDrawColor(150);
        doc.setLineWidth(0.12);
        doc.setLineDashPattern([1, 1], 0);
        doc.rect(x, y, m.cellW, m.cellH, "S");
        doc.setLineDashPattern([], 0);

        // corner crop marks
        const t = Math.min(4, m.cellW * 0.12);
        doc.setDrawColor(90);
        doc.setLineWidth(0.2);
        const corners: [number, number, number, number][] = [
          [x, y, t, 0],
          [x, y, 0, t],
          [x + m.cellW - t, y, t, 0],
          [x + m.cellW, y, 0, t],
          [x, y + m.cellH, t, 0],
          [x, y + m.cellH - t, 0, t],
          [x + m.cellW - t, y + m.cellH, t, 0],
          [x + m.cellW, y + m.cellH - t, 0, t],
        ];
        for (const [cx, cy, dx, dy] of corners) doc.line(cx, cy, cx + dx, cy + dy);
      }
    }
  }

  doc.save(`lamina-${settings.format}-${Date.now()}.pdf`);
  return { pages: pages.length, failed };
}

