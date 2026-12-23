import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ImagePlus, Link2, Loader2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";

import { fetchImageAsDataUrl, normalizeImage } from "@/lib/image-fetch";
import { loadImageSize, parseUrls, type PhotoItem } from "@/lib/sheet";

type Candidate = PhotoItem & { selected: boolean };

const uid = () => Math.random().toString(36).slice(2, 10);

type Props = {
  open: boolean;
  onClose: () => void;
  onAdd: (items: PhotoItem[]) => void;
};

export function Picker({ open, onClose, onAdd }: Props) {
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const addCandidates = useCallback((items: PhotoItem[]) => {
    setCandidates((prev) => [...prev, ...items.map((item) => ({ ...item, selected: true }))]);
  }, []);

  const importUrls = useCallback(async () => {
    const urls = parseUrls(raw);
    if (urls.length === 0) {
      toast.error("No encontré enlaces válidos", { description: "Pegá una URL por línea." });
      return;
    }
    setBusy(true);
    const results = await Promise.allSettled(
      urls.map(async (url) => {
        const raw64 = await fetchImageAsDataUrl(url);
        const dataUrl = await normalizeImage(raw64);
        const size = await loadImageSize(dataUrl);
        return {
          id: uid(),
          dataUrl,
          name: decodeURIComponent(url.split("/").pop()?.slice(0, 40) || "imagen"),
          ...size,
        } satisfies PhotoItem;
      }),
    );
    setBusy(false);
    const ok = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
    const bad = results.length - ok.length;
    if (ok.length) {
      addCandidates(ok);
      setRaw("");
    }
    if (bad) {
      toast.error(`${bad} ${bad === 1 ? "enlace falló" : "enlaces fallaron"}`, {
        description: "Algunos sitios no dejan bajar la imagen. Probá subir el archivo.",
      });
    }
  }, [raw, addCandidates]);

  const importFiles = useCallback(
    async (files: FileList | null) => {
      if (!files?.length) return;
      setBusy(true);
      const valid = Array.from(files).filter((f) => f.type.startsWith("image/"));
      const items = await Promise.all(
        valid.map(
          (file) =>
            new Promise<PhotoItem | null>((resolve) => {
              const reader = new FileReader();
              reader.onload = async () => {
                try {
                  const dataUrl = await normalizeImage(String(reader.result));
                  const size = await loadImageSize(dataUrl);
                  resolve({ id: uid(), dataUrl, name: file.name, ...size });
                } catch {
                  resolve(null);
                }
              };
              reader.onerror = () => resolve(null);
              reader.readAsDataURL(file);
            }),
        ),
      );
      setBusy(false);
      const ok = items.filter(Boolean) as PhotoItem[];
      if (ok.length) addCandidates(ok);
      else toast.error("No pude leer esos archivos");
    },
    [addCandidates],
  );

  const selected = candidates.filter((c) => c.selected);

  const confirm = () => {
    if (selected.length === 0) return;
    onAdd(
      selected.map((c) => ({ id: c.id, dataUrl: c.dataUrl, name: c.name, width: c.width, height: c.height })),
    );
    setCandidates([]);
    onClose();
    toast.success(`${selected.length} ${selected.length === 1 ? "foto sumada" : "fotos sumadas"}`);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 p-0 backdrop-blur-sm sm:items-center sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 40, opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] border border-border bg-background shadow-[var(--shadow-paper)] sm:h-[86vh] sm:rounded-[28px]"
          >
            <div className="flex items-center gap-3 border-b border-border/70 px-5 py-4">
              <div className="min-w-0">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Sumar fotos</h3>
                <p className="text-[11px] text-muted-foreground">
                  Pegá enlaces o subí archivos. Tocá una foto para elegirla.
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Cerrar"
                className="ml-auto grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-3 border-b border-border/70 px-5 py-4">
              <div className="flex items-start gap-2">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
                  <textarea
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    rows={2}
                    placeholder={"https://i.pinimg.com/foto-1.jpg\nhttps://ejemplo.com/foto-2.png"}
                    className="w-full resize-none rounded-2xl border border-input bg-card py-2.5 pl-9 pr-3 font-mono text-[11px] leading-relaxed outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>
                <button
                  onClick={() => void importUrls()}
                  disabled={busy}
                  className="mt-0.5 rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground disabled:opacity-60"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" /> : "Buscar"}
                </button>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-[12px] font-medium hover:bg-muted"
                >
                  <UploadCloud className="size-3.5" />
                  Subir archivos
                </button>
                <p className="text-[11px] text-muted-foreground">
                  {parseUrls(raw).length} enlace(s) detectado(s)
                </p>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  void importFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {candidates.length === 0 ? (
                <div className="grid h-full place-items-center text-center">
                  <div className="space-y-2">
                    <ImagePlus className="mx-auto size-6 text-muted-foreground" />
                    <p className="text-[13px] font-medium">Todavía no hay fotos</p>
                    <p className="text-[11px] text-muted-foreground">
                      Pegá enlaces arriba o subí imágenes de tu equipo.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="masonry">
                  {candidates.map((c) => (
                    <div key={c.id} className="relative overflow-hidden rounded-2xl">
                      <button
                        onClick={() =>
                          setCandidates((prev) =>
                            prev.map((x) => (x.id === c.id ? { ...x, selected: !x.selected } : x)),
                          )
                        }
                        className="block w-full"
                        aria-pressed={c.selected}
                      >
                        <img
                          src={c.dataUrl}
                          alt={c.name}
                          className="w-full object-cover"
                          style={{ aspectRatio: `${c.width} / ${c.height}` }}
                        />
                        <span
                          className={`absolute inset-0 ring-2 transition-colors ${
                            c.selected ? "ring-primary ring-inset" : "ring-transparent"
                          }`}
                        />
                        {c.selected && (
                          <span className="absolute left-2 top-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-3.5" />
                          </span>
                        )}
                      </button>
                      <button
                        onClick={() => setCandidates((prev) => prev.filter((x) => x.id !== c.id))}
                        aria-label="Quitar"
                        className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-black/50 text-white"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border/70 px-5 py-3">
              <p className="text-[12px] text-muted-foreground">
                {selected.length} de {candidates.length} elegidas
              </p>
              <div className="flex items-center gap-2">
                {candidates.length > 0 && (
                  <button
                    onClick={() => setCandidates([])}
                    className="rounded-full px-3 py-2 text-[12px] text-muted-foreground hover:bg-muted"
                  >
                    Limpiar
                  </button>
                )}
                <button
                  onClick={confirm}
                  disabled={selected.length === 0}
                  className="rounded-full bg-primary px-4 py-2.5 text-[12px] font-medium text-primary-foreground disabled:opacity-50"
                >
                  Sumar {selected.length > 0 ? selected.length : ""}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
