import { z } from "zod";
import { InvoiceSchema } from "./schema";

export type Invoice = z.infer<typeof InvoiceSchema>;

/** Resultado de procesar un PDF: los datos extraídos o el motivo del error. */
export type InvoiceResult =
  | { id: string; fileName: string; ok: true; data: Invoice }
  | { id: string; fileName: string; ok: false; error: string };
