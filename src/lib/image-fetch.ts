/**
 * Client-side image import. No backend: the browser downloads the image itself
 * and turns it into a data URL so it can be drawn on a canvas for the PDF.
 * If the host does not allow CORS, it retries through a public image proxy.
 */

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_SIDE = 3000;

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(blob);
  });
}

/** Downscales very large photos so a sheet fits in device storage. */
export async function normalizeImage(dataUrl: string): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("imagen ilegible"));
      el.src = dataUrl;
    });
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (longest <= MAX_SIDE) return dataUrl;
    const scale = MAX_SIDE / longest;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return dataUrl;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.92);
  } catch {
    return dataUrl;
  }
}

async function fetchBlob(url: string): Promise<Blob> {
  const res = await fetch(url, { mode: "cors", credentials: "omit", cache: "no-store" });
  if (!res.ok) throw new Error(`No se pudo descargar la imagen (${res.status})`);
  const blob = await res.blob();
  if (!blob.type.startsWith("image/")) throw new Error("El enlace no apunta a una imagen");
  if (blob.size > MAX_BYTES) throw new Error("La imagen pesa demasiado (máx. 12 MB)");
  return blob;
}

function proxyUrl(url: string): string {
  const bare = url.replace(/^https?:\/\//i, "");
  return `https://images.weserv.nl/?url=${encodeURIComponent(bare)}&n=-1`;
}

export async function fetchImageAsDataUrl(url: string): Promise<string> {
  try {
    return await readAsDataUrl(await fetchBlob(url));
  } catch (directError) {
    try {
      return await readAsDataUrl(await fetchBlob(proxyUrl(url)));
    } catch {
      throw directError instanceof Error
        ? directError
        : new Error("No se pudo descargar la imagen");
    }
  }
}
