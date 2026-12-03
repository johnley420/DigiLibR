export const MAX_PDF_SIZE_MB = 100;
export const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_MB * 1024 * 1024;

export function pdfSizeError(file: File): string | null {
  return file.size > MAX_PDF_SIZE_BYTES ? `The PDF must be ${MAX_PDF_SIZE_MB} MB or smaller.` : null;
}
