import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const schema = z.object({ url: z.string().url() });

/**
 * Fetches a remote image server-side and returns it as a base64 data URL.
 * This sidesteps browser CORS restrictions so external images can be
 * rendered onto a canvas and embedded into the exported PDF.
 */
export const fetchRemoteImage = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => schema.parse(data))
  .handler(async ({ data }) => {
    const res = await fetch(data.url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
        Accept: "image/avif,image/webp,image/png,image/jpeg,image/*,*/*;q=0.8",
      },
    });

    if (!res.ok) {
      throw new Error(`No se pudo descargar la imagen (${res.status})`);
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.startsWith("image/")) {
      throw new Error("El enlace no apunta a una imagen");
    }

    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > 12 * 1024 * 1024) {
      throw new Error("La imagen pesa demasiado (máx. 12 MB)");
    }

    let binary = "";
    const bytes = new Uint8Array(buffer);
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }

    return {
      dataUrl: `data:${contentType};base64,${btoa(binary)}`,
      source: data.url,
    };
  });
