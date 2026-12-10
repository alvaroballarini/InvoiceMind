import { useCallback, useId, useRef, useState } from "react";
import processFile from "../features/invoices/services/processFile";
import type { InvoiceResult } from "../features/invoices/types/result";

interface UploadedFile {
  id: string;
  name: string;
  size: number;
  uploadedAt: Date;
  file: File;
}

const BYTES = 1024;
const MAX_MB = 10;

type Options = {
  /** cantidad máxima de archivos en la lista */
  maxFiles?: number;
};

const isSameFile = (a: File, b: File) =>
  a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;

function useUploadForm({ maxFiles = 20 }: Options = {}) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<InvoiceResult[]>([]);
  const [resultsBatch, setResultsBatch] = useState(0);
  const [resultsOpen, setResultsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dropId = useId();

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const units = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(BYTES));
    return `${Math.round((bytes / Math.pow(BYTES, i)) * 100) / 100} ${
      units[i]
    }`;
  };

  // valida cada archivo y devuelve solo los válidos
  const validate = useCallback(
    (files: File[]) => {
      const errors: string[] = [];
      const valids: File[] = [];
      let slots = maxFiles - uploadedFiles.length;

      for (const file of files) {
        const isPdf =
          file.type === "application/pdf" ||
          file.name.toLowerCase().endsWith(".pdf");
        const isOkSize = file.size <= MAX_MB * 1024 * 1024;
        const isDuplicate =
          uploadedFiles.some((u) => isSameFile(u.file, file)) ||
          valids.some((v) => isSameFile(v, file));

        if (!isPdf) {
          errors.push(`"${file.name}" no es PDF`);
        } else if (!isOkSize) {
          errors.push(`"${file.name}" supera ${MAX_MB}MB`);
        } else if (isDuplicate) {
          errors.push(`"${file.name}" ya está en la lista`);
        } else if (slots <= 0) {
          errors.push(`Máximo ${maxFiles} archivos`);
          break;
        } else {
          valids.push(file);
          slots--;
        }
      }

      setError(errors.length ? errors.join(" • ") : null);
      return valids;
    },
    [uploadedFiles, maxFiles]
  );

  const handleFiles = useCallback(
    async (files: File[]) => {
      const valids = validate(files);
      if (!valids.length) return;

      setIsUploading(true);
      await new Promise((r) => setTimeout(r, 1200));

      const newEntries: UploadedFile[] = valids.map((file) => ({
        id: Math.random().toString(36).slice(2, 11),
        name: file.name,
        size: file.size,
        uploadedAt: new Date(),
        file,
      }));

      setUploadedFiles((prev) => [...prev, ...newEntries]);
      setIsUploading(false);
    },
    [validate]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length) handleFiles(files);
    },
    [handleFiles]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files && files.length > 0) handleFiles(Array.from(files));
      // limpia el input para poder volver a elegir los mismos archivos
      e.target.value = "";
    },
    [handleFiles]
  );

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const files = Array.from(e.clipboardData.files);
      if (files.length) handleFiles(files);
    },
    [handleFiles]
  );

  const removeFile = (id: string) => {
    setUploadedFiles((prev) => prev.filter((file) => file.id !== id));
  };

  const saveFile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isProcessing) return;
    const files = uploadedFiles.map((u) => u.file);
    if (!files.length) {
      setError("No hay archivos para enviar.");
      return;
    }
    setError(null);
    setIsProcessing(true);
    try {
      const res = await processFile(files);
      setResults(res);
      setResultsBatch((n) => n + 1);
      setResultsOpen(true);
    } catch (error) {
      console.error(error);
      setError(
        "No se pudieron procesar las facturas. Revisá tu conexión e intentá de nuevo."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    uploadedFiles,
    isUploading,
    isDragging,
    inputRef,
    dropId,
    error,
    handleFileInput,
    handleDragLeave,
    formatFileSize,
    handleDragOver,
    removeFile,
    handleDrop,
    handlePaste,
    saveFile,
    isProcessing,
    results,
    resultsBatch,
    resultsOpen,
    setResultsOpen,
  };
}

export default useUploadForm;
