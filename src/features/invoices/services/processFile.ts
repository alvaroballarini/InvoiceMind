"use server";

import IAFormatter from "../../ai/services/IAFormatter";
import { InvoiceResult } from "../types/result";
import textExtractor from "./textExtractor";

async function processFile(files: File[]): Promise<InvoiceResult[]> {
  const settled = await Promise.allSettled(
    files.map(async (file) => {
      const text = await textExtractor(file);
      if (!text.replace(/PAGE \d+/g, "").trim()) {
        throw new Error(
          "El PDF no tiene texto seleccionable (puede ser un escaneo o una imagen).",
        );
      }
      const data = await IAFormatter({ text });
      if (!data) throw new Error("La IA no devolvió datos para este archivo.");
      return data;
    }),
  );
  return settled.map((r, i) => {
    const base = { id: `${i}-${files[i].name}`, fileName: files[i].name };
    if (r.status === "fulfilled") return { ...base, ok: true, data: r.value };
    console.error(`[${files[i].name}]`, r.reason);
    return {
      ...base,
      ok: false,
      error:
        r.reason instanceof Error
          ? r.reason.message
          : "Error desconocido al procesar el archivo.",
    };
  });
}

export default processFile;
