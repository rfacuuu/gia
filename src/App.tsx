import { useCallback, useEffect, useRef, useState } from "react";
import { FileDown, FileUp, Moon, Sun } from "lucide-react";
import { toast } from "sonner";

import { Editor } from "@/components/Editor";
import { Library } from "@/components/Library";
import { Picker } from "@/components/Picker";
import { Toaster } from "@/components/ui/sonner";
import type { PhotoItem, SheetSettings } from "@/lib/sheet";
import { listSheets, newSheet, removeSheetRecord, saveSheetRecord, type Sheet } from "@/lib/sheets";

type View = { kind: "library" } | { kind: "editor"; id: string };

export function App() {
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>({ kind: "library" });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    void listSheets().then((list) => {
      if (cancelled) return;
      setSheets(list);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const current = view.kind === "editor" ? sheets.find((s) => s.id === view.id) ?? null : null;

  // Autosave this sheet on the device, a beat after the last change.
  useEffect(() => {
    if (!ready || !current) return;
    const timer = setTimeout(() => {
      void saveSheetRecord(current).catch(() =>
        toast.error("No pude guardar en este dispositivo"),
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [ready, current]);

  const update = useCallback((id: string, patch: Partial<Sheet>) => {
    setSheets((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s)),
    );
  }, []);

  const create = useCallback(() => {
    const sheet = newSheet(`Lámina ${sheets.length + 1}`);
    setSheets((prev) => [sheet, ...prev]);
    void saveSheetRecord(sheet);
    setView({ kind: "editor", id: sheet.id });
  }, [sheets.length]);

  const remove = useCallback(
    (id: string) => {
      setSheets((prev) => prev.filter((s) => s.id !== id));
      void removeSheetRecord(id);
      if (view.kind === "editor" && view.id === id) setView({ kind: "library" });
      toast.success("Lámina borrada");
    },
    [view],
  );

  const back = useCallback(() => {
    setView({ kind: "library" });
    void listSheets().then(setSheets);
  }, []);

  const exportAll = useCallback(() => {
    const payload = { app: "gia", v: 1, exportedAt: new Date().toISOString(), sheets };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Copia guardada", {
      description: `${sheets.length} ${sheets.length === 1 ? "lámina" : "láminas"} en un archivo.`,
    });
  }, [sheets]);

  const importAll = useCallback(async (file: File | undefined) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { sheets?: Sheet[] };
      const incoming = Array.isArray(parsed.sheets) ? parsed.sheets : [];
      if (incoming.length === 0) throw new Error("vacío");
      for (const sheet of incoming) await saveSheetRecord(sheet);
      setSheets(await listSheets());
      toast.success("Abrí tu copia", {
        description: `${incoming.length} ${incoming.length === 1 ? "lámina" : "láminas"} restauradas.`,
      });
    } catch {
      toast.error("Ese archivo no es una copia de Gia");
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      return next;
    });
  }, []);

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-5 sm:px-6">
        <button
          onClick={() => setView({ kind: "library" })}
          className="text-[17px] font-semibold tracking-[-0.03em]"
        >
          Gia
        </button>
        <span className="hidden text-[11px] text-muted-foreground sm:inline">
          láminas para recortar
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={exportAll}
            aria-label="Guardar una copia en un archivo"
            title="Guardar una copia en un archivo"
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FileDown className="size-4" />
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            aria-label="Abrir una copia guardada"
            title="Abrir una copia guardada"
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FileUp className="size-4" />
          </button>
          <button
            onClick={toggleTheme}
            aria-label="Cambiar tema"
            className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          void importAll(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {view.kind === "library" ? (
        <Library sheets={sheets} onOpen={(id) => setView({ kind: "editor", id })} onCreate={create} onDelete={remove} />
      ) : current ? (
        <Editor
          sheet={current}
          onBack={back}
          onRename={(name) => update(current.id, { name })}
          onSettings={(patch: Partial<SheetSettings>) =>
            update(current.id, { settings: { ...current.settings, ...patch } })
          }
          onItems={(items: PhotoItem[]) => update(current.id, { items })}
          onOpenPicker={() => setPickerOpen(true)}
        />
      ) : (
        <div className="mx-auto max-w-6xl px-4 py-24 text-center text-[13px] text-muted-foreground">
          Esa lámina ya no está.
        </div>
      )}

      <Picker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onAdd={(items) => {
          if (!current) return;
          update(current.id, { items: [...current.items, ...items] });
        }}
      />

      <Toaster position="top-center" />
    </div>
  );
}
