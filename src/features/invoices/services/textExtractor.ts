import "server-only";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
// En el servidor (Node) no hay URL pública para el worker: se importa directo.
// Esto define globalThis.pdfjsWorker y pdf.js lo usa sin cargar ningún archivo.
import "pdfjs-dist/legacy/build/pdf.worker.mjs";

async function textExtractor(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await getDocument({
    data: arrayBuffer,
  }).promise;
  const pages: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();

    const text = content.items
      .filter((item) => "str" in item)
      .map((item) => item.str)
      .join(" ");

    pages.push(`PAGE ${pageNumber}\n${text}`);
  }

  return pages.join("\n\n");
}

export default textExtractor;
