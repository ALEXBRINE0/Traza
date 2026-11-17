import { describe, it, expect } from "vitest";
import { SearchController } from "../src/search-controller";
import { snapshotRequest } from "../src/request";
import {
  defaults,
  clock,
  timeValue,
  expandLaboratories,
  type Option,
} from "../src/model";
import { enumerate, type Request, type Result } from "../src/engine";

const session = (day: number, start: number, end: number, kind = "T") => ({
  day,
  start,
  end,
  kind,
  teacher: "Profesor TEST",
  room: "TEST",
});
const option = (code: string, sessions: Option["sessions"]): Option => ({
  id: "",
  code,
  name: code,
  registration: code,
  group: code,
  period: "II 2026",
  campus: "PANAMÁ",
  teacher: "Profesor TEST",
  faculty: "",
  career: "",
  reviewed: true,
  warnings: [],
  sources: [{ document: "DATOS DE PRUEBA", page: 1 }],
  sessions,
});
const request = (
  options: Option[],
  codes = options.map((o) => o.code),
): Request =>
  snapshotRequest(
    options,
    [...new Set(codes)].map((code) => ({
      code,
      required: true,
      teachers: [],
      groups: [],
      excludeTeachers: [],
      excludeGroups: [],
      hardTeachers: false,
      hardGroups: false,
    })),
    { ...defaults },
  );
const solve = (r: Request) => [...enumerate(r)].filter((r): r is Result => !!r);
const result = (count: number): Result => ({
  count,
  ids: ["TEST"],
  teacherScore: 0,
  preferredCount: 0,
  groupScore: 0,
  timePenalty: 0,
  idle: 0,
  consecutivePenalty: 0,
  attendance: 1,
  earliest: 480,
  latest: 540,
});
function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
const flush = async () => {
  for (let i = 0; i < 8; i++) await Promise.resolve();
};
class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  terminated = false;
  sent: unknown[] = [];
  postMessage(data: unknown) {
    this.sent.push(data);
  }
  terminate() {
    this.terminated = true;
  }
  emit(data: unknown) {
    this.onmessage?.({ data } as MessageEvent);
  }
}
function coordinator(write?: (id: string, batch: Result[]) => Promise<void>) {
  const workers: FakeWorker[] = [];
  const cleared: string[] = [];
  let sequence = 0;
  const controller = new SearchController({
    worker: () => {
      const w = new FakeWorker();
      workers.push(w);
      return w as unknown as Worker;
    },
    write: write || (() => Promise.resolve()),
    clear: async (id) => {
      cleared.push(id);
    },
    id: () => `run-${++sequence}`,
  });
  return { controller, workers, cleared };
}

describe("laboratorios automáticos", () => {
  it("conserva las alternativas A/B/C con sus clases comunes y no obliga a elegir antes", () => {
    const raw = option("F", [
      session(0, 540, 600),
      session(1, 480, 540, "A"),
      session(1, 600, 660, "B"),
      session(2, 600, 660, "C"),
    ]);
    const os = expandLaboratories([raw]);
    expect(os.map((o) => o.labVariant)).toEqual(["A", "B", "C"]);
    expect(os.every((o) => o.sessions.length === 2)).toBe(true);
    expect(os.every((o) => o.sessions.some((s) => s.kind === "T"))).toBe(true);
    expect(expandLaboratories(os)).toEqual(os);
    expect(os.every((o) => !o.componentReview)).toBe(true);
    expect(raw.sessions).toHaveLength(4);
  });
  it("encuentra B cuando A choca con otra materia y conserva ambas cuando no choca", () => {
    const raw = option("F", [
      session(0, 540, 600),
      session(1, 480, 540, "A"),
      session(1, 600, 660, "B"),
    ]);
    const other = option("M", [session(1, 480, 540)]);
    const r = request([raw, other]);
    const rs = solve(r);
    expect(rs).toHaveLength(1);
    expect(rs[0].count).toBe(2);
    expect(
      rs[0].ids
        .map((id) => r.options.find((o) => o.id === id)?.labVariant)
        .filter(Boolean),
    ).toEqual(["B"]);
    const unrestricted = request([raw]);
    expect(solve(unrestricted)).toHaveLength(2);
  });
  it("enumera el producto de alternativas de varias materias sin recorte por preferencias", () => {
    const a = option("A", [
      session(0, 480, 540),
      session(1, 480, 540, "A"),
      session(1, 540, 600, "B"),
    ]);
    const b = option("B", [
      session(0, 600, 660),
      session(2, 480, 540, "A"),
      session(2, 540, 600, "B"),
      session(2, 600, 660, "C"),
    ]);
    const r = request([a, b]);
    expect(solve(r)).toHaveLength(6);
    r.preferences.freeDays = [1];
    r.preferences.entry = 660;
    expect(solve(r)).toHaveLength(6);
  });
  it("un laboratorio incompatible internamente no hace perder otro que sí es válido", () => {
    const r = request([
      option("F", [
        session(0, 480, 540),
        session(0, 500, 560, "A"),
        session(1, 480, 540, "B"),
      ]),
    ]);
    const rs = solve(r);
    expect(rs).toHaveLength(1);
    expect(r.options.find((o) => o.id === rs[0].ids[0])?.labVariant).toBe("B");
  });
  it("recupera todas las subdivisiones de configuraciones exportadas por la versión anterior", () => {
    const all = [
      session(0, 480, 540),
      session(1, 480, 540, "A"),
      session(1, 540, 600, "B"),
    ];
    const old = {
      ...option(
        "A",
        all.filter((s) => s.kind !== "B"),
      ),
      componentReview: {
        pending: false,
        variants: ["A", "B"],
        originalSessions: all,
        selected: ["A"],
      },
    };
    expect(expandLaboratories([old]).map((o) => o.labVariant)).toEqual([
      "A",
      "B",
    ]);
  });
});
describe("formato de horas", () => {
  it("borrar las horas preferidas elimina sus límites y penalizaciones", () => {
    const r = request([option("A", [session(0, 780, 840)])]);
    r.preferences.hardTime = true;
    r.preferences.exit = 720;
    expect(solve(r)).toHaveLength(0);
    r.preferences.entry = null;
    r.preferences.exit = null;
    const rs = solve(r);
    expect(rs).toHaveLength(1);
    expect(rs[0].timePenalty).toBe(0);
  });
  it("muestra medianoche, mediodía y tarde con AM/PM", () => {
    expect(clock(0)).toBe("12:00 AM");
    expect(clock(480)).toBe("8:00 AM");
    expect(clock(720)).toBe("12:00 PM");
    expect(clock(785)).toBe("1:05 PM");
    expect(clock(1380)).toBe("11:00 PM");
    expect(clock(1440)).toBe("12:00 AM");
  });
  it("conserva HH:mm para los valores de los controles HTML", () => {
    expect(timeValue(480)).toBe("08:00");
    expect(timeValue(785)).toBe("13:05");
  });
});
describe("regeneración y respuestas atrasadas", () => {
  it("cada ejecución usa una copia de las materias y preferencias vigentes", async () => {
    const { controller, workers } = coordinator();
    const r = request([
      option("A", [session(0, 480, 540)]),
      option("B", [session(1, 480, 540)]),
    ]);
    await controller.start(r);
    r.choices.pop();
    r.preferences.hardTime = true;
    r.preferences.exit = 500;
    expect(controller.getSnapshot().request!.choices).toHaveLength(2);
    expect(controller.getSnapshot().request!.preferences.hardTime).toBe(false);
    await controller.start(r);
    expect(controller.getSnapshot().request!.choices).toHaveLength(1);
    expect(controller.getSnapshot().request!.preferences.exit).toBe(500);
    expect(workers[0].terminated).toBe(true);
    expect(workers[1].sent).toHaveLength(1);
    controller.dispose();
  });
  it("no publica un bloque antiguo aunque su escritura termine después de editar y regenerar", async () => {
    const pending = deferred();
    const writes: { id: string; count: number }[] = [];
    let calls = 0;
    const { controller, workers, cleared } = coordinator(async (id, batch) => {
      if (calls++ === 0) await pending.promise;
      writes.push({ id, count: batch[0].count });
    });
    const r = request([
      option("A", [session(0, 480, 540)]),
      option("B", [session(1, 480, 540)]),
    ]);
    await controller.start(r);
    workers[0].emit({ type: "done", batch: [result(2)], nodes: 4 });
    await flush();
    controller.invalidate();
    r.choices.pop();
    const start = controller.start(r);
    expect(controller.getSnapshot().total).toBe(0);
    expect(controller.getSnapshot().max).toBe(0);
    pending.resolve();
    await start;
    workers[1].emit({ type: "done", batch: [result(1)], nodes: 2 });
    await flush();
    expect(controller.getSnapshot().status).toBe("complete");
    expect(controller.getSnapshot().max).toBe(1);
    expect(controller.getSnapshot().total).toBe(1);
    expect(controller.getSnapshot().request!.choices).toHaveLength(1);
    expect(writes.map((w) => w.id)).toEqual(["run-1", "run-2"]);
    expect(cleared).toContain("run-1");
    controller.dispose();
  });
  it("ignora mensajes y errores que ya estaban encolados al invalidar", async () => {
    const { controller, workers } = coordinator();
    const r = request([option("A", [session(0, 480, 540)])]);
    await controller.start(r);
    const stale = workers[0].onmessage!,
      error = workers[0].onerror!;
    controller.invalidate();
    await controller.start(r);
    stale({
      data: { type: "done", batch: [result(9)], nodes: 100 },
    } as MessageEvent);
    error({ message: "Error antiguo" } as ErrorEvent);
    await flush();
    expect(controller.getSnapshot().status).toBe("running");
    expect(controller.getSnapshot().total).toBe(0);
    expect(controller.getSnapshot().error).toBe("");
    controller.dispose();
  });
  it("cancelar durante una escritura mantiene el estado incompleto", async () => {
    const wait = deferred();
    const { controller, workers } = coordinator(async () => wait.promise);
    await controller.start(request([option("A", [session(0, 480, 540)])]));
    workers[0].emit({ type: "done", batch: [result(1)], nodes: 2 });
    await flush();
    controller.cancel();
    wait.resolve();
    await flush();
    expect(controller.getSnapshot().status).toBe("incomplete");
    expect(controller.getSnapshot().total).toBe(1);
    controller.dispose();
  });
  it("un fallo de almacenamiento no se declara completo y permite una búsqueda posterior", async () => {
    let fail = true;
    const { controller, workers } = coordinator(async () => {
      if (fail) throw Error("QuotaExceededError");
    });
    const r = request([option("A", [session(0, 480, 540)])]);
    await controller.start(r);
    workers[0].emit({ type: "done", batch: [result(1)], nodes: 2 });
    await flush();
    expect(controller.getSnapshot().status).toBe("incomplete");
    expect(controller.getSnapshot().error).toContain("NO está completa");
    fail = false;
    await controller.start(r);
    workers[1].emit({ type: "done", batch: [result(1)], nodes: 2 });
    await flush();
    expect(controller.getSnapshot().status).toBe("complete");
    controller.dispose();
  });
  it("añadir, quitar materias o quitar una restricción cambia el cálculo exacto", () => {
    const os = [
      option("A", [session(0, 480, 540)]),
      option("B", [session(0, 540, 600)]),
    ];
    let r = request(os, ["A"]);
    expect(solve(r)[0].count).toBe(1);
    r = request(os, ["A", "B"]);
    expect(solve(r)[0].count).toBe(2);
    r.preferences.hardTime = true;
    r.preferences.exit = 570;
    expect(solve(r)).toHaveLength(0);
    r.preferences.hardTime = false;
    expect(solve(r)[0].count).toBe(2);
    r = request(os, ["B"]);
    expect(solve(r)[0].count).toBe(1);
  });
});
