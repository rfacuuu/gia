import { useCallback, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Download, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ControlBar } from "@/components/ControlBar";
import { SheetPreview } from "@/components/SheetPreview";
import { exportSheetPdf } from "@/lib/export-pdf";
import { computeMetrics, PAGE_SIZES, type PhotoItem, type SheetSettings } from "@/lib/sheet";
import type { Sheet } from "@/lib/sheets";

type Props = {
  sheet: Sheet;
  onBack: () => void;
  onRename: (name: string) => void;
  onSettings: (patch: Partial<SheetSettings>) => void;
  onItems: (items: PhotoItem[]) => void;
  onOpenPicker: () => void;
};

export function Editor({ sheet, onBack, onRename, onSettings, onItems, onOpenPicker }: Props) {
  const [exporting, setExporting] = useState(false);

  const metrics = computeMetrics(sheet.settings);
  const pageCount = Math.max(1, Math.ceil(sheet.items.length / metrics.perPage));

  const reorder = useCallback(
    (from: number, to: number) => {
      const next = [...sheet.items];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      onItems(next);
    },
    [sheet.items, onItems],
  );

  const download = useCallback(async () => {
    if (sheet.items.length === 0) {
      toast.error("Todavía no hay fotos", { description: "Sumá algunas imágenes primero." });
      return;
    }
    setExporting(true);
    try {
      const res = await exportSheetPdf(sheet.items, sheet.settings);
      toast.success(`PDF listo · ${res.pages} ${res.pages === 1 ? "página" : "páginas"}`, {
        description: res.failed.length
          ? `${res.failed.length} imagen(es) no se pudieron incluir.`
          : "Imprimí al 100% de escala para respetar las medidas.",
      });
    } catch {
      toast.error("No pude generar el PDF", { description: "Probá de nuevo en unos segundos." });
    } finally {
      setExporting(false);
    }
  }, [sheet.items, sheet.settings]);

  return (
    <div className="min-h-screen pb-40">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[12px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Tus láminas</span>
          </button>
          <input
            value={sheet.name}
            onChange={(e) => onRename(e.target.value)}
            aria-label="Nombre de la lámina"
            className="min-w-0 flex-1 truncate rounded-lg bg-transparent px-1 py-1 text-[14px] font-semibold tracking-[-0.02em] outline-none focus-visible:bg-muted/60"
          />
          <button
            onClick={download}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground shadow-[var(--shadow-float)] disabled:opacity-60"
          >
            {exporting ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
            <span className="hidden sm:inline">Descargar PDF</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-5 sm:px-6">
        <div className="sticky top-[64px] z-20 flex justify-center pb-1">
          <ControlBar settings={sheet.settings} onChange={onSettings} />
        </div>

        <section className="mt-8">
          <SheetPreview items={sheet.items} settings={sheet.settings} onReorder={reorder} />
        </section>

        <p className="mt-6 text-center text-[11px] tabular-nums text-muted-foreground">
          {PAGE_SIZES[sheet.settings.format].label} • 300 DPI • {pageCount}{" "}
          {pageCount === 1 ? "página" : "páginas"} • {sheet.items.length} fotos
        </p>
      </div>

      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-4"
      >
        <div className="glass-pill flex items-center gap-2 rounded-full p-2">
          {sheet.items.length > 0 && (
            <div className="flex max-w-[46vw] items-center gap-1.5 overflow-x-auto sm:max-w-[420px]">
              {sheet.items.slice(0, 12).map((item) => (
                <div
                  key={item.id}
                  className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-border bg-muted"
                >
                  <img src={item.dataUrl} alt="" className="size-full object-cover" />
                </div>
              ))}
              {sheet.items.length > 12 && (
                <span className="px-1 text-[11px] tabular-nums text-muted-foreground">
                  +{sheet.items.length - 12}
                </span>
              )}
            </div>
          )}
          <button
            onClick={onOpenPicker}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground"
          >
            <Plus className="size-4" />
            Fotos
          </button>
          {sheet.items.length > 0 && (
            <button
              onClick={() => {
                onItems([]);
                toast.success("Lámina vacía", { description: "La podés volver a armar cuando quieras." });
              }}
              aria-label="Vaciar lámina"
              className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
