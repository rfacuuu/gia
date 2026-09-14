import { useCallback, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Download, Loader2, Moon, Sun, Scissors } from "lucide-react";
import { toast } from "sonner";

import { ControlBar } from "@/components/ControlBar";
import { ImportDialog } from "@/components/ImportDialog";
import { PhotoDock } from "@/components/PhotoDock";
import { SheetPreview } from "@/components/SheetPreview";
import { Button } from "@/components/ui/button";
import { exportSheetPdf } from "@/lib/export-pdf";
import { computeMetrics, PAGE_SIZES, type PhotoItem, type SheetSettings } from "@/lib/sheet";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Lámina — Armá tu hoja de fotos para recortar" },
      {
        name: "description",
        content:
          "Pegá enlaces o subí fotos y armá láminas A4 o Letter con líneas de corte, listas para imprimir en PDF a 300 DPI.",
      },
      { property: "og:title", content: "Lámina — Hojas de fotos para recortar" },
      {
        property: "og:description",
        content:
          "Collages imprimibles en A4 o Letter, con marcas de corte y exportación PDF en alta resolución.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const [items, setItems] = useState<PhotoItem[]>([]);
  const [dark, setDark] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [settings, setSettings] = useState<SheetSettings>({
    format: "a4",
    columns: 3,
    shape: "polaroid",
    spacing: "comfortable",
    cutLines: true,
  });

  const metrics = useMemo(() => computeMetrics(settings), [settings]);
  const pageCount = Math.max(1, Math.ceil(items.length / metrics.perPage));

  const patch = useCallback((p: Partial<SheetSettings>) => setSettings((s) => ({ ...s, ...p })), []);

  const reorder = useCallback((from: number, to: number) => {
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      if (moved) next.splice(to, 0, moved);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  const download = useCallback(async () => {
    if (items.length === 0) {
      toast.error("Todavía no hay fotos", { description: "Importá algunas imágenes primero." });
      return;
    }
    setExporting(true);
    try {
      const res = await exportSheetPdf(items, settings);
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
  }, [items, settings]);

  return (
    <main className="min-h-screen pb-32">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Scissors className="size-4" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.02em]">Lámina</h1>
              <p className="truncate text-[11px] text-muted-foreground">
                Hojas de fotos para recortar
              </p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Cambiar tema"
              className="size-9 rounded-full text-muted-foreground"
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
            <ImportDialog onAdd={(added) => setItems((prev) => [...prev, ...added])} />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 26 }}
          className="sticky top-[68px] z-20 flex justify-center"
        >
          <ControlBar settings={settings} onChange={patch} />
        </motion.div>

        <section className="mt-10">
          <SheetPreview items={items} settings={settings} onReorder={reorder} />
        </section>

        <div className="mt-12 flex flex-col items-center gap-3">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}>
            <Button
              size="lg"
              onClick={download}
              disabled={exporting}
              className="h-14 rounded-full px-8 text-base font-medium shadow-[var(--shadow-float)]"
            >
              {exporting ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <Download className="size-5" />
              )}
              Descargar PDF para imprimir
            </Button>
          </motion.div>
          <p className="text-xs tabular-nums text-muted-foreground">
            {PAGE_SIZES[settings.format].label} • 300 DPI • {pageCount}{" "}
            {pageCount === 1 ? "página" : "páginas"} • {items.length} fotos
          </p>
        </div>
      </div>

      <PhotoDock
        items={items}
        onRemove={(id) => setItems((prev) => prev.filter((i) => i.id !== id))}
        onClear={() => setItems([])}
      />
    </main>
  );
}
