export type PageFormat = "a4" | "letter";
export type ShapeMode = "original" | "polaroid" | "square" | "rounded";
export type SpacingMode = "tight" | "comfortable" | "spacious";

export type PhotoItem = {
  id: string;
  dataUrl: string;
  name: string;
  width: number;
  height: number;
};

export type SheetSettings = {
  format: PageFormat;
  columns: number;
  shape: ShapeMode;
  spacing: SpacingMode;
  cutLines: boolean;
};

/** Page dimensions in millimetres. */
export const PAGE_SIZES: Record<PageFormat, { w: number; h: number; label: string }> = {
  a4: { w: 210, h: 297, label: "A4" },
  letter: { w: 215.9, h: 279.4, label: "Letter" },
};

export const SPACING: Record<SpacingMode, { margin: number; gap: number; label: string }> = {
  tight: { margin: 8, gap: 3, label: "Compacto" },
  comfortable: { margin: 14, gap: 6, label: "Cómodo" },
  spacious: { margin: 20, gap: 11, label: "Amplio" },
};

/** Height of a cell relative to its width, per shape. */
const CELL_RATIO: Record<ShapeMode, number> = {
  original: 1.25,
  polaroid: 1.2,
  square: 1,
  rounded: 1.25,
};

export type Metrics = {
  pageW: number;
  pageH: number;
  margin: number;
  gap: number;
  cellW: number;
  cellH: number;
  rows: number;
  perPage: number;
  /** inner padding of the polaroid frame, in mm */
  frame: number;
};

export function computeMetrics(s: SheetSettings): Metrics {
  const page = PAGE_SIZES[s.format];
  const { margin, gap } = SPACING[s.spacing];
  const cellW = (page.w - margin * 2 - gap * (s.columns - 1)) / s.columns;
  const cellH = cellW * CELL_RATIO[s.shape];
  const usableH = page.h - margin * 2;
  const rows = Math.max(1, Math.floor((usableH + gap) / (cellH + gap)));
  return {
    pageW: page.w,
    pageH: page.h,
    margin,
    gap,
    cellW,
    cellH,
    rows,
    perPage: rows * s.columns,
    frame: Math.max(1.6, cellW * 0.045),
  };
}

export function paginate<T>(items: T[], perPage: number): T[][] {
  if (items.length === 0) return [[]];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) pages.push(items.slice(i, i + perPage));
  return pages;
}

/** Object-fit: contain box for an image inside a cell. */
export function containBox(iw: number, ih: number, bw: number, bh: number) {
  const r = Math.min(bw / iw, bh / ih);
  const w = iw * r;
  const h = ih * r;
  return { w, h, x: (bw - w) / 2, y: (bh - h) / 2 };
}

/** Object-fit: cover crop rectangle, in source pixels. */
export function coverCrop(iw: number, ih: number, bw: number, bh: number) {
  const r = Math.max(bw / iw, bh / ih);
  const w = bw / r;
  const h = bh / r;
  return { sx: (iw - w) / 2, sy: (ih - h) / 2, sw: w, sh: h };
}

export function parseUrls(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter((t) => /^https?:\/\/\S+$/i.test(t)),
    ),
  );
}

export function loadImageSize(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("No se pudo leer la imagen"));
    img.src = dataUrl;
  });
}

