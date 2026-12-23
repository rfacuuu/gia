import { useState } from "react";
import { motion } from "motion/react";

import { computeMetrics, paginate, type PhotoItem, type SheetSettings } from "@/lib/sheet";
import { cn } from "@/lib/utils";

type Props = {
  items: PhotoItem[];
  settings: SheetSettings;
  onReorder: (from: number, to: number) => void;
};

function CornerMarks() {
  const base = "pointer-events-none absolute h-px w-[9%] bg-foreground/35";
  const vert = "pointer-events-none absolute w-px h-[7%] bg-foreground/35";
  return (
    <>
      <span className={cn(base, "left-0 top-0")} />
      <span className={cn(vert, "left-0 top-0")} />
      <span className={cn(base, "right-0 top-0")} />
      <span className={cn(vert, "right-0 top-0")} />
      <span className={cn(base, "bottom-0 left-0")} />
      <span className={cn(vert, "bottom-0 left-0")} />
      <span className={cn(base, "bottom-0 right-0")} />
      <span className={cn(vert, "bottom-0 right-0")} />
    </>
  );
}

export function SheetPreview({ items, settings, onReorder }: Props) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const m = computeMetrics(settings);
  const pages = paginate(items, m.perPage);
  const pct = (v: number, total: number) => `${(v / total) * 100}%`;
  const framePct = (m.frame / m.cellW) * 100;

  return (
    <div className="flex flex-col items-center gap-10">
      {pages.map((page, pageIndex) => (
        <div key={pageIndex} className="w-full max-w-[760px]">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              Página {pageIndex + 1} de {pages.length}
            </span>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {m.pageW.toFixed(0)} × {m.pageH.toFixed(0)} mm
            </span>
          </div>

          <motion.div
            layout
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 200, damping: 26 }}
            className="paper-sheet relative w-full overflow-hidden rounded-xl"
            style={{ aspectRatio: `${m.pageW} / ${m.pageH}` }}
          >
            {page.map((item, i) => {
              const globalIndex = pageIndex * m.perPage + i;
              const col = i % settings.columns;
              const row = Math.floor(i / settings.columns);
              const x = m.margin + col * (m.cellW + m.gap);
              const y = m.margin + row * (m.cellH + m.gap);
              const isOver = overIndex === globalIndex && dragIndex !== globalIndex;

              return (
                <motion.div
                  key={item.id}
                  layout
                  layoutId={item.id}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  draggable
                  onDragStart={() => setDragIndex(globalIndex)}
                  onDragEnter={() => setOverIndex(globalIndex)}
                  onDragOver={(e) => e.preventDefault()}
                  onDragEnd={() => {
                    if (dragIndex !== null && overIndex !== null && dragIndex !== overIndex) {
                      onReorder(dragIndex, overIndex);
                    }
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  animate={{
                    scale: dragIndex === globalIndex ? 0.94 : isOver ? 1.04 : 1,
                    opacity: dragIndex === globalIndex ? 0.55 : 1,
                  }}
                  className="absolute cursor-grab active:cursor-grabbing"
                  style={{
                    left: pct(x, m.pageW),
                    top: pct(y, m.pageH),
                    width: pct(m.cellW, m.pageW),
                    height: pct(m.cellH, m.pageH),
                  }}
                >
                  {settings.shape === "polaroid" ? (
                    <div
                      className="size-full"
                      style={{
                        background: "var(--paper)",
                        padding: `${framePct}% ${framePct}% ${framePct * 3.2}%`,
                      }}
                    >
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        className="size-full object-cover"
                        draggable={false}
                      />
                    </div>
                  ) : (
                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      draggable={false}
                      className={cn(
                        "size-full",
                        settings.shape === "original" ? "object-contain" : "object-cover",
                        settings.shape === "rounded" && "rounded-[7%]",
                      )}
                    />
                  )}

                  {settings.cutLines && (
                    <>
                      <span className="pointer-events-none absolute inset-0 border border-dashed border-foreground/25" />
                      <CornerMarks />
                    </>
                  )}
                </motion.div>
              );
            })}

            {items.length === 0 && (
              <div className="absolute inset-0 grid place-items-center px-10 text-center">
                <div className="max-w-sm space-y-2">
                  <p className="text-balance-tight text-lg font-medium text-[var(--paper-foreground)]">
                    Pegá las fotos de tu tablero y armá tu lámina para recortar
                  </p>
                  <p className="text-sm text-[var(--paper-muted)]">
                    Todo se acomoda solo en la hoja, listo para imprimir y tijeretear.
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      ))}
    </div>
  );
}

