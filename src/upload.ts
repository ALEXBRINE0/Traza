export const MAX_FILES_PER_UPLOAD = 70;

// Validate the whole selection before processing; never truncate a batch silently.
export function prepareUpload<T>(files: ArrayLike<T>): T[] {
  if (files.length > MAX_FILES_PER_UPLOAD) {
    throw new Error(
      `Carga hasta ${MAX_FILES_PER_UPLOAD} archivos por operación.`,
    );
  }
  return Array.from(files);
}
