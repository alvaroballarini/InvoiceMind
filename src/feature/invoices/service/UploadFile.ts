"use server";

import IAFormatter from "../../IA/service/IAFormatter";
import textExtractor from "./textExtractor";
import type { InvoiceResult } from "../types/result";

async function processFile(file: File) {
  const inicio1 = performance.now();
  const text = await textExtractor(file);
  console.log(
    `[${file.name}] extracción: ${(performance.now() - inicio1).toFixed(2)} ms`,
  );

  if (!text.replace(/PAGE \d+/g, "").trim()) {
    throw new Error(
      "El PDF no tiene texto seleccionable (puede ser un escaneo o una imagen).",
    );
  }

  const inicio2 = performance.now();
  const data = await IAFormatter({ text });
  console.log(
    `[${file.name}] IA: ${(performance.now() - inicio2).toFixed(2)} ms`,
  );

  if (!data) throw new Error("La IA no devolvió datos para este archivo.");
  return data;
}

/**
 * Procesa todos los PDFs en paralelo. Si uno falla, los demás igual se
 * devuelven: cada resultado indica si salió bien o el motivo del error.
 */
async function UploadFile(files: File[]): Promise<InvoiceResult[]> {
  const settled = await Promise.allSettled(files.map(processFile));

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

export default UploadFile;
