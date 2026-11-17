import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { parseDocument } from "./document-parser";
import { type TextPage } from "./portal-parser";
GlobalWorkerOptions.workerSrc = workerUrl;
export async function readPdf(file: File, progress: (s: string) => void) {
  if (file.size > 30 * 1024 * 1024)
    throw Error(`${file.name}: supera 30 MB por archivo`);
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
  });
  const pages: TextPage[] = [];
  try {
    const doc = await task.promise;
    if (doc.numPages > 100)
      throw Error("Máximo 100 páginas por archivo en esta versión");
    for (let n = 1; n <= doc.numPages; n++) {
      progress(`${file.name} · página ${n}/${doc.numPages}`);
      const p = await doc.getPage(n),
        text = await p.getTextContent();
      pages.push({
        page: n,
        tokens: text.items
          .filter((i) => "str" in i)
          .map((i) => ({
            str: i.str,
            x: i.transform[4],
            y: i.transform[5],
            width: i.width,
            height: i.height,
          })),
      });
      p.cleanup();
    }
    return parseDocument(pages, file.name);
  } finally {
    await task.destroy();
  }
}
