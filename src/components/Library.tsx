import { motion } from "motion/react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";

import { PAGE_SIZES } from "@/lib/sheet";
import type { Sheet } from "@/lib/sheets";

type Props = {
  sheets: Sheet[];
  onOpen: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
};

function ratio(sheet: Sheet): string {
  const first = sheet.items[0];
  if (!first) return "4 / 5";
  const r = first.width / first.height;
  const clamped = Math.min(1.6, Math.max(0.62, r));
  return `1 / ${(1 / clamped).toFixed(3)}`;
}

function when(ts: number): string {
  const diff = Date.now() - ts;
  const day = 86_400_000;
  if (diff < 60_000) return "recién";
  if (diff < 3_600_000) return `hace ${Math.round(diff / 60_000)} min`;
  if (diff < day) return `hace ${Math.round(diff / 3_600_000)} h`;
  if (diff < day * 7) return `hace ${Math.round(diff / day)} d`;
  return new Date(ts).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export function Library({ sheets, onOpen, onCreate, onDelete }: Props) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6">
      <div className="flex items-end justify-between gap-4 pb-6 pt-8">
        <div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Tus láminas</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {sheets.length === 0
              ? "Todavía no hay ninguna. Armá la primera."
              : `${sheets.length} ${sheets.length === 1 ? "lámina guardada" : "láminas guardadas"} en este dispositivo.`}
          </p>
        </div>
        <button
          onClick={onCreate}
          className="hidden items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[13px] font-medium text-primary-foreground shadow-[var(--shadow-float)] transition-transform hover:scale-[1.02] sm:inline-flex"
        >
          <Plus className="size-4" />
          Nueva lámina
        </button>
      </div>

      <div className="masonry">
        <motion.button
          layout
          onClick={onCreate}
          whileHover={{ y: -2 }}
          className="group flex w-full flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-border bg-card/50 px-5 py-12 text-center transition-colors hover:border-foreground/25 hover:bg-card"
        >
          <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
            <ImagePlus className="size-5" />
          </span>
          <span className="text-[13px] font-medium">Nueva lámina</span>
          <span className="text-[11px] text-muted-foreground">Pegá fotos y armá la hoja</span>
        </motion.button>

        {sheets.map((sheet) => {
          const cover = sheet.items[0];
          return (
            <motion.div
              layout
              key={sheet.id}
              className="group relative overflow-hidden rounded-3xl border border-border/70 bg-card shadow-[var(--shadow-card)]"
            >
              <button onClick={() => onOpen(sheet.id)} className="block w-full text-left">
                <div
                  className="relative w-full overflow-hidden bg-muted"
                  style={{ aspectRatio: ratio(sheet) }}
                >
                  {cover ? (
                    <img
                      src={cover.dataUrl}
                      alt=""
                      className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="grid size-full place-items-center">
                      <span className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                        {PAGE_SIZES[sheet.settings.format].label} vacía
                      </span>
                    </div>
                  )}
                  {sheet.items.length > 1 && (
                    <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                      {sheet.items.length}
                    </span>
                  )}
                </div>
                <div className="px-3.5 py-3">
                  <p className="truncate text-[13px] font-medium">{sheet.name}</p>
                  <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                    {sheet.items.length} {sheet.items.length === 1 ? "foto" : "fotos"} ·{" "}
                    {PAGE_SIZES[sheet.settings.format].label} · {when(sheet.updatedAt)}
                  </p>
                </div>
              </button>
              <button
                onClick={() => onDelete(sheet.id)}
                aria-label="Borrar lámina"
                className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur transition-opacity hover:bg-black/65 focus:opacity-100 group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </motion.div>
          );
        })}
      </div>

      <button
        onClick={onCreate}
        className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 rounded-full bg-primary px-5 py-3 text-[13px] font-medium text-primary-foreground shadow-[var(--shadow-float)] sm:hidden"
      >
        Nueva lámina
      </button>
    </div>
  );
}
