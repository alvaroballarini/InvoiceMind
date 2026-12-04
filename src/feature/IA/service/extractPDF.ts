// getDocument y GlobalWorkerOptions tienen que venir de la MISMA build de pdfjs:
// cada build tiene su propio GlobalWorkerOptions.
import {
  getDocument,
  GlobalWorkerOptions,
} from "pdfjs-dist/legacy/build/pdf.mjs";

// Worker local (copiado a /public por el script postinstall), misma versión que el paquete.
GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

async function extractPDF(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await getDocument({
    data: arrayBuffer,
  }).promise;
  console.log(pdf);
  console.log(`Extracting text from PDF: ${file.name}`);
  return "Extracted text from PDF: " + file.name;
}

export default extractPDF;
