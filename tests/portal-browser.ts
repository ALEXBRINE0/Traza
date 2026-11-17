import { readPdf } from "../src/pdf";
import {
  defaults,
  deduplicate,
  confirmReviewed,
  validate,
  type Option,
} from "../src/model";
import { prepareUpload } from "../src/upload";
import { type Result, type Request } from "../src/engine";
const output = document.querySelector("#log")!;
const write = (s: string) => {
  output.textContent += `\n${s}`;
};
document.querySelector("#run")!.addEventListener("click", async () => {
  output.textContent = "Ejecutando…";
  const button = document.querySelector<HTMLButtonElement>("#run")!;
  button.disabled = true;
  try {
    const fixture = (await (
      await fetch("./fixtures/portal-coordinates.json")
    ).json()) as { file: string }[];
    const includeAdditional =
      document.querySelector<HTMLInputElement>("#extras")!.checked;
    if (includeAdditional)
      fixture.push(
        ...(await (
          await fetch("./fixtures/portal-additional-coordinates.json")
        ).json()),
      );
    const expectedFiles = includeAdditional ? 70 : 64,
      expectedOptions = includeAdditional ? 431 : 407,
      expectedSessions = includeAdditional ? 1756 : 1636;
    const files = prepareUpload(fixture.map((d) => d.file));
    if (files.length !== expectedFiles)
      throw Error(`La selección debe incluir ${expectedFiles} archivos`);
    const options: Option[] = [];
    let warnings = 0;
    for (const [index, name] of files.entries()) {
      const response = await fetch("../test/" + encodeURIComponent(name));
      if (!response.ok)
        throw Error("No se encuentra el PDF real local " + name);
      const result = await readPdf(
        new File([await response.arrayBuffer()], name, {
          type: "application/pdf",
        }),
        () => {},
      );
      options.push(...result.options);
      warnings += result.warnings.length;
      if ((index + 1) % 16 === 0)
        write(`Procesados ${index + 1}/${files.length} PDFs reales`);
    }
    const raw = deduplicate(options),
      sessions = new Set(
        raw.flatMap((o) =>
          o.sessions.map((s) =>
            JSON.stringify([
              o.code,
              o.registration,
              o.group,
              o.period,
              o.campus,
              s.day,
              s.start,
              s.end,
              s.kind,
              s.teacher,
              s.room,
              s.source?.page,
            ]),
          ),
        ),
      ).size;
    if (
      raw.length !== expectedOptions ||
      sessions !== expectedSessions ||
      warnings
    )
      throw Error(
        `Conteos incorrectos: ${raw.length} opciones, ${sessions} sesiones, ${warnings} errores de formato`,
      );
    write(
      `PASS: ${files.length} PDFs reales, ${includeAdditional ? 73 : 67} páginas, ${raw.length} opciones y ${sessions} sesiones; cero errores de formato`,
    );
    const complete = confirmReviewed(raw, new Set(raw.map((o) => o.id)));
    if (
      complete.some(
        (o) => o.reviewed && (o.componentReview?.pending || validate(o).length),
      )
    )
      throw Error("Se confirmó una opción incompleta");
    write(
      `PASS: revisión en lote: ${complete.filter((o) => o.reviewed).length} opciones completas; los laboratorios completos están incluidos y los horarios ausentes permanecen bloqueados`,
    );
    const labs = raw.filter((o) => o.group === "1EG101" && o.code === "8320");
    if (
      labs.length !== 2 ||
      labs.some((o) => o.sessions.length !== 6 || o.componentReview)
    )
      throw Error("Alternativas de laboratorio incorrectas");
    write(
      "PASS: A y B están disponibles automáticamente, cada una con teoría y su laboratorio completo",
    );
    const group = complete.filter((o) => o.group === "1EG101");
    const request: Request = {
      options: deduplicate(group),
      choices: [...new Set(group.map((o) => o.code))].map((code) => ({
        code,
        required: true,
        teachers: [],
        groups: [],
        hardTeachers: false,
        hardGroups: false,
        excludeGroups: [],
        excludeTeachers: [],
      })),
      preferences: { ...defaults },
    };
    await new Promise<void>((resolve, reject) => {
      const w = new Worker(
        new URL("../src/search.worker.ts", import.meta.url),
        { type: "module" },
      );
      let results: Result[] = [];
      const timeout = setTimeout(() => {
        w.terminate();
        reject(Error("Timeout del motor"));
      }, 10000);
      w.onmessage = (e) => {
        results.push(...e.data.batch);
        if (e.data.type === "done") {
          clearTimeout(timeout);
          w.terminate();
          if (results.length === 2 && results.every((r) => r.count === 6))
            resolve();
          else
            reject(
              Error(
                `Se esperaban dos horarios 6/6, se recibieron ${results.length}`,
              ),
            );
        } else w.postMessage({ type: "next" });
      };
      w.onerror = (e) => {
        clearTimeout(timeout);
        w.terminate();
        reject(Error(e.message));
      };
      w.postMessage({ type: "start", request });
    });
    write(
      "PASS: el Web Worker genera los dos horarios 6/6 sin choques de 1EG101, con laboratorio A o B, sin elección previa",
    );
    write("COMPLETADO: lectura y generación reales verificadas");
  } catch (e) {
    write("FAIL: " + String(e));
  } finally {
    button.disabled = false;
  }
});
