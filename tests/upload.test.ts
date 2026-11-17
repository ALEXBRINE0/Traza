import { describe, expect, it } from "vitest";
import { MAX_FILES_PER_UPLOAD, prepareUpload } from "../src/upload";

describe("lotes de archivos para matrícula", () => {
  it("admite los 64 horarios descargados y mantiene su orden", () => {
    const files = Array.from({ length: 64 }, (_, index) => ({
      name: `grupo-${index + 1}.pdf`,
    }));
    expect(prepareUpload(files)).toEqual(files);
  });

  it("acepta exactamente 70 archivos sin omitir ninguno", () => {
    const files = Array.from({ length: 70 }, (_, index) => ({
      name: `grupo-${index + 1}.pdf`,
    }));
    expect(MAX_FILES_PER_UPLOAD).toBe(70);
    const batch = prepareUpload(files);
    expect(batch).toHaveLength(70);
    expect(batch[0]).toBe(files[0]);
    expect(batch[69]).toBe(files[69]);
    expect(batch).toEqual(files);
  });

  it("rechaza 71 archivos antes de leerlos, sin recortar el lote", () => {
    const selection = {
      length: 71,
      get 0(): never {
        throw new Error("No debe leer archivos de un lote rechazado");
      },
    };
    expect(() => prepareUpload(selection)).toThrow(
      "Carga hasta 70 archivos por operación.",
    );
  });
});
