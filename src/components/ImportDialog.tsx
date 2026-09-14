import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ImagePlus, Link2, UploadCloud, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { fetchRemoteImage } from "@/lib/images.functions";
import { loadImageSize, parseUrls, type PhotoItem } from "@/lib/sheet";
import { cn } from "@/lib/utils";

const uid = () => Math.random().toString(36).slice(2, 10);

export function ImportDialog({ onAdd }: { onAdd: (items: PhotoItem[]) => void }) {
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const importUrls = useCallback(async () => {
    const urls = parseUrls(raw);
    if (urls.length === 0) {
      toast.error("No encontré enlaces válidos", {
        description: "Pegá una URL de imagen por línea.",
      });
      return;
    }
    setBusy(true);
    const results = await Promise.allSettled(
      urls.map(async (url) => {
        const { dataUrl } = await fetchRemoteImage({ data: { url } });
        const size = await loadImageSize(dataUrl);
        return {
          id: uid(),
          dataUrl,
          name: url.split("/").pop()?.slice(0, 40) || "imagen",
          ...size,
        } satisfies PhotoItem;
      }),
    );
    setBusy(false);

    const ok = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
    const bad = results.length - ok.length;
    if (ok.length) {
      onAdd(ok);
      setRaw("");
      setOpen(false);
      toast.success(`${ok.length} ${ok.length === 1 ? "foto agregada" : "fotos agregadas"}`);
    }
    if (bad) toast.error(`${bad} ${bad === 1 ? "enlace falló" : "enlaces fallaron"}`);
  }, [raw, onAdd]);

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
                  const dataUrl = String(reader.result);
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
      if (ok.length) {
        onAdd(ok);
        setOpen(false);
        toast.success(`${ok.length} ${ok.length === 1 ? "foto agregada" : "fotos agregadas"}`);
      } else {
        toast.error("No pude leer esos archivos");
      }
    },
    [onAdd],
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="h-11 rounded-full px-5 text-sm font-medium shadow-[var(--shadow-float)]">
          <ImagePlus className="size-4" />
          Importar fotos
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg rounded-3xl border-border bg-popover p-7">
        <DialogHeader className="text-left">
          <DialogTitle className="text-2xl text-balance-tight">Importar fotos</DialogTitle>
          <DialogDescription>
            Pegá enlaces de tu tablero o subí imágenes desde tu equipo.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="links" className="mt-2">
          <TabsList className="grid w-full grid-cols-2 rounded-full bg-muted p-1">
            <TabsTrigger value="links" className="rounded-full text-xs sm:text-sm">
              <Link2 className="size-3.5" /> Pegar enlaces
            </TabsTrigger>
            <TabsTrigger value="files" className="rounded-full text-xs sm:text-sm">
              <UploadCloud className="size-3.5" /> Subir archivos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="links" className="mt-5 space-y-4">
            <Textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={"https://i.pinimg.com/foto-1.jpg\nhttps://ejemplo.com/foto-2.png"}
              className="min-h-40 resize-none rounded-2xl border-border bg-card font-mono text-xs leading-relaxed"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                {parseUrls(raw).length} enlace(s) detectado(s)
              </p>
              <Button onClick={importUrls} disabled={busy} className="rounded-full px-5">
                {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                Importar
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="files" className="mt-5">
            <motion.div
              whileHover={{ scale: 1.008 }}
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void importFiles(e.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
              className={cn(
                "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border bg-card/60 px-6 text-center transition-colors",
                dragging && "border-accent bg-accent/8",
              )}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={busy ? "busy" : "idle"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex flex-col items-center gap-2"
                >
                  {busy ? (
                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  ) : (
                    <UploadCloud className="size-6 text-muted-foreground" />
                  )}
                  <p className="text-sm font-medium">Arrastrá tus imágenes acá</p>
                  <p className="text-xs text-muted-foreground">JPG · PNG · WebP · varias a la vez</p>
                </motion.div>
              </AnimatePresence>
            </motion.div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/*"
              multiple
              hidden
              onChange={(e) => void importFiles(e.target.files)}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
