"use server";

import IAFormatter from "../../IA/service/IAFormatter";
import textExtractor from "./textExtractor";
import { InvoiceSchema } from "../../invoices/types/schema";
import { z } from "zod";

async function UploadFile(files: File[]) {
  const info: z.infer<typeof InvoiceSchema>[] = await Promise.all(
    files.map(
      (file) =>
        new Promise<z.infer<typeof InvoiceSchema>>(async (resolve, reject) => {
          try {
            const inicio1 = performance.now();
            const res = await textExtractor(file);
            const fin1 = performance.now();
            console.log(`Tardó ${(fin1 - inicio1).toFixed(2)} ms`);

            const inicio2 = performance.now();
            const data = await IAFormatter({ text: res });
            const fin2 = performance.now();
            console.log(`Tardó ${(fin2 - inicio2).toFixed(2)} ms`);

            resolve(data);
          } catch (error) {
            reject(error);
          }
        }),
    ),
  );
  console.log(info)
  return info;
}
export default UploadFile;
