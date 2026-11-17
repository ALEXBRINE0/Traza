import { defaults, deduplicate, type Option } from "../src/model";
import { type Request, type Result } from "../src/engine";
import { clearResults, putResults, resultPage } from "../src/store";
const output = document.querySelector("#log")!;
const write = (s: string) => {
  output.textContent += `\n${s}`;
};
function data(n: number): Request {
  return {
    options: deduplicate(
      Array.from({ length: n }, (_, i): Option => ({
        id: "",
        code: `TEST-${i}`,
        name: "DATOS DE PRUEBA",
        registration: `TEST-${i}`,
        group: `TEST-${i}`,
        period: "TEST",
        campus: "TEST",
        teacher: "TEST",
        faculty: "",
        career: "",
        reviewed: true,
        warnings: [],
        sources: [{ document: "DATOS SINTÉTICOS", page: 1 }],
        sessions: [
          {
            day: 0,
            start: 420 + i * 5,
            end: 425 + i * 5,
            teacher: "TEST",
            room: "TEST",
            kind: "T",
          },
        ],
      })),
    ),
    choices: Array.from({ length: n }, (_, i) => ({
      code: `TEST-${i}`,
      required: false,
      teachers: [],
      groups: [],
      excludeGroups: [],
      excludeTeachers: [],
      hardTeachers: false,
      hardGroups: false,
    })),
    preferences: { ...defaults },
  };
}
document.querySelector("#run")!.addEventListener("click", async () => {
  output.textContent = "Ejecutando…";
  try {
    const { readPdf } = await import("../src/pdf");
    const pdf = await fetch("./fixtures/utp-veraguas-2026.pdf");
    if (!pdf.ok) throw Error("No se pudo cargar la muestra oficial");
    const parsed = await readPdf(
      new File([await pdf.arrayBuffer()], "MUESTRA-OFICIAL.pdf", {
        type: "application/pdf",
      }),
      () => {},
    );
    if (
      parsed.options.length < 80 ||
      parsed.options.find((o) => o.code === "8321")?.registration !== "3682"
    )
      throw Error("Lectura real de PDF en navegador incorrecta");
    write(
      `PASS: PDF.js y su Worker leen las 16 páginas oficiales; ${parsed.options.length} opciones pendientes de revisión`,
    );
    const r = data(3);
    await clearResults();
    const rows: Result[] = [];
    await new Promise<void>((resolve, reject) => {
      const w = new Worker(
        new URL("../src/search.worker.ts", import.meta.url),
        { type: "module" },
      );
      const timeout = setTimeout(() => {
        w.terminate();
        reject(Error("Timeout Web Worker"));
      }, 15000);
      w.onerror = (e) => {
        clearTimeout(timeout);
        w.terminate();
        reject(Error(e.message));
      };
      w.onmessage = async (e) => {
        try {
          rows.push(...e.data.batch);
          await putResults(e.data.batch, r.preferences);
          if (e.data.type === "done") {
            clearTimeout(timeout);
            w.terminate();
            resolve();
          } else w.postMessage({ type: "next" });
        } catch (err) {
          clearTimeout(timeout);
          w.terminate();
          reject(err);
        }
      };
      w.postMessage({ type: "start", request: r });
    });
    if (rows.length !== 7)
      throw Error(`Se esperaban 7 combinaciones, recibidas ${rows.length}`);
    write("PASS: Web Worker real enumera 7 subconjuntos de 3 materias");
    const page = await resultPage(0, null, "", new Map());
    if (page.length !== 7 || page[0].count !== 3)
      throw Error("Orden/persistencia incorrectos");
    write("PASS: IndexedDB real conserva y ordena los siete resultados");
    await new Promise<void>((resolve, reject) => {
      const w = new Worker(
        new URL("../src/search.worker.ts", import.meta.url),
        { type: "module" },
      );
      const timeout = setTimeout(() => {
        w.terminate();
        reject(Error("Timeout cancelación"));
      }, 15000);
      w.onerror = (e) => {
        clearTimeout(timeout);
        w.terminate();
        reject(Error(e.message));
      };
      w.onmessage = (e) => {
        clearTimeout(timeout);
        w.terminate();
        if (e.data.type === "done" || !e.data.batch.length)
          reject(Error("Caso largo no produjo un bloque parcial"));
        else resolve();
      };
      w.postMessage({ type: "start", request: data(30) });
    });
    write(
      "PASS: búsqueda de 30 materias produce un bloque parcial y se cancela por terminate",
    );
    const diagnostic = {
      ...data(2),
      options: deduplicate(
        data(2).options.map((o, i) => ({
          ...o,
          teacher: i ? "B" : "Favorito",
          sessions: o.sessions.map((s) => ({
            ...s,
            start: i ? 500 : 480,
            end: i ? 560 : 540,
            teacher: i ? "B" : "Favorito",
          })),
        })),
      ),
      choices: data(2).choices.map((c, i) => ({
        ...c,
        required: true,
        hardTeachers: !i,
        teachers: i ? [] : ["Favorito"],
      })),
    };
    const alternative = {
      ...diagnostic.options[0],
      registration: "TEST-OTRO",
      group: "TEST-OTRO",
      teacher: "Otro",
      sessions: [
        {
          ...diagnostic.options[0].sessions[0],
          start: 600,
          end: 660,
          teacher: "Otro",
        },
      ],
    };
    diagnostic.options = deduplicate([...diagnostic.options, alternative]);
    await new Promise<void>((resolve, reject) => {
      const w = new Worker(
        new URL("../src/alternatives.worker.ts", import.meta.url),
        { type: "module" },
      );
      let witness = false;
      const timeout = setTimeout(() => {
        w.terminate();
        reject(Error("Timeout diagnóstico"));
      }, 15000);
      w.onerror = (e) => {
        clearTimeout(timeout);
        w.terminate();
        reject(Error(e.message));
      };
      w.onmessage = (e) => {
        if (e.data.type === "scenario" && e.data.best?.count === 2)
          witness = true;
        if (e.data.type === "done") {
          clearTimeout(timeout);
          w.terminate();
          if (witness) resolve();
          else reject(Error("Diagnóstico sin testigo completo"));
        }
      };
      w.postMessage({
        request: diagnostic,
        allowed: { teachers: true, groups: false, time: false, days: false },
      });
    });
    write(
      "PASS: Worker de diagnóstico comprueba otro profesor para 2/2 materias indispensables",
    );
    await clearResults();
    write("COMPLETADO: cinco verificaciones de navegador superadas");
  } catch (e) {
    write(`FAIL: ${String(e)}`);
  }
});
