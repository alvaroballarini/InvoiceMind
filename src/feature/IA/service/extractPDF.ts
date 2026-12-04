function extractPDF(file: File) {
  console.log(`Extracting text from PDF: ${file.name}`);
  return "Extracted text from PDF: " + file.name;
}

export default extractPDF;