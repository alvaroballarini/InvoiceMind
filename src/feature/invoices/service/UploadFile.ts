import extractPDF from "../../IA/service/extractPDF";

async function UploadFile(files: File[]) {
  const info = await Promise.all(
    files.map(
      (file) =>
        new Promise((resolve, reject) => {
          try {
            const inicio = performance.now();
            const res = extractPDF(file);
            const fin = performance.now();
            resolve(res);
            console.log(`Tardó ${(fin - inicio).toFixed(2)} ms`);
          } catch (error) {
            reject(error);
          }
        }),
    ),
  );

  console.log(info);
}
export default UploadFile;
