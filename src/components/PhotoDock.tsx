import { AnimatePresence, motion } from "motion/react";
import { X, Trash2 } from "lucide-react";

import type { PhotoItem } from "@/lib/sheet";
import { Button } from "@/components/ui/button";

type Props = {
  items: PhotoItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
};

export function PhotoDock({ items, onRemove, onClear }: Props) {
  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 30 }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-4"
        >
          <div className="glass-pill pointer-events-auto flex max-w-[min(96vw,860px)] items-center gap-3 rounded-3xl p-3">
            <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    whileHover={{ y: -3 }}
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="group relative size-14 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted"
                  >
                    <img
                      src={item.dataUrl}
                      alt={item.name}
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-110"
                    />
                    <button
                      onClick={() => onRemove(item.id)}
                      aria-label={`Quitar ${item.name}`}
                      className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-foreground/75 text-background opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
                    >
                      <X className="size-3" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <div className="flex shrink-0 items-center gap-2 border-l border-border pl-3">
              <span className="text-xs font-medium tabular-nums text-muted-foreground">
                {items.length}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClear}
                aria-label="Vaciar selección"
                className="size-8 rounded-full text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
